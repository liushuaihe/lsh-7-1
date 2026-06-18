import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Wifi, MapPin, X, Plus } from 'lucide-react'
import { api } from '@/lib/api'
import type { Skill } from '../../shared/types'

const CATEGORIES = ['编程开发', '语言学习', '运动健身', '艺术创作', '音乐教学', '心理咨询', '美食烹饪', '设计创意']

export default function PublishSkill() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [hourlyRate, setHourlyRate] = useState('')
  const [serviceMode, setServiceMode] = useState<'online' | 'offline' | 'both'>('online')
  const [availableTime, setAvailableTime] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const addTag = () => {
    const trimmed = tagInput.trim()
    if (!trimmed || tags.length >= 5 || tags.includes(trimmed)) return
    setTags([...tags, trimmed])
    setTagInput('')
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!title.trim()) { setError('请输入技能标题'); return }
    if (!description.trim()) { setError('请输入技能描述'); return }
    if (!category) { setError('请选择技能分类'); return }
    if (!hourlyRate || Number(hourlyRate) <= 0) { setError('请输入有效的时薪'); return }

    setSubmitting(true)
    try {
      const res = await api.post<Skill>('/skills', {
        title: title.trim(),
        description: description.trim(),
        category,
        tags,
        hourlyRate: Number(hourlyRate),
        serviceMode,
        availableTime: availableTime.trim(),
      })
      if (res.success && res.data) {
        navigate(`/skills/${res.data.id}`)
      } else {
        setError(res.error || res.message || '发布失败')
      }
    } catch {
      setError('网络错误，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-500 hover:text-charcoal transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="font-serif text-2xl font-bold text-charcoal">发布技能</h1>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-8 animate-fade-in">
          {error && (
            <div className="mb-6 p-3 rounded-xl bg-red-50 text-red-600 text-sm">{error}</div>
          )}

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">技能标题 <span className="text-red-500">*</span></label>
              <input
                type="text"
                className="input-field"
                placeholder="例如：Python入门教学"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">技能描述 <span className="text-red-500">*</span></label>
              <textarea
                className="input-field resize-none"
                rows={4}
                placeholder="详细描述你的技能内容和教学方式..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">技能分类 <span className="text-red-500">*</span></label>
              <select
                className="input-field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">请选择分类</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">技能标签</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="input-field flex-1"
                  placeholder="输入标签后点击添加"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
                />
                <button
                  type="button"
                  onClick={addTag}
                  disabled={tags.length >= 5}
                  className="px-4 py-2.5 rounded-xl bg-amber-50 text-amber-primary hover:bg-amber-100 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <Plus size={16} />
                  添加
                </button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {tags.map((tag) => (
                    <span key={tag} className="tag flex items-center gap-1.5">
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-500 transition-colors">
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-gray-400 mt-1">最多5个标签</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">时薪 <span className="text-red-500">*</span></label>
              <div className="relative">
                <input
                  type="number"
                  className="input-field pr-24"
                  placeholder="0"
                  min="1"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">时间币/小时</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">服务方式 <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-3 gap-3">
                {([
                  { value: 'online' as const, label: '线上', icon: Wifi },
                  { value: 'offline' as const, label: '线下', icon: MapPin },
                  { value: 'both' as const, label: '线上+线下', icon: Wifi },
                ]).map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setServiceMode(mode.value)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                      serviceMode === mode.value
                        ? 'border-amber-primary bg-amber-50 text-amber-primary'
                        : 'border-gray-200 bg-white/50 text-gray-500 hover:border-amber-primary/30'
                    }`}
                  >
                    <mode.icon size={20} />
                    <span className="text-sm font-medium">{mode.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">可用时间</label>
              <input
                type="text"
                className="input-field"
                placeholder="例如：工作日 19:00-22:00"
                value={availableTime}
                onChange={(e) => setAvailableTime(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? '发布中...' : '发布'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
