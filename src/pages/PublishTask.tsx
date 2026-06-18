import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Hourglass, X, Plus, AlertTriangle, CircleDot, Zap } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Task } from '../../shared/types'

const CATEGORIES = ['编程开发', '语言学习', '运动健身', '艺术创作', '音乐教学', '心理咨询', '美食烹饪', '设计创意']

const URGENCY_OPTIONS = [
  { value: 'low' as const, label: '一般', color: 'bg-emerald-50 text-emerald-primary border-emerald-200', dot: 'bg-emerald-primary', icon: CircleDot },
  { value: 'medium' as const, label: '中等', color: 'bg-amber-50 text-amber-dark border-amber-200', dot: 'bg-amber-primary', icon: AlertTriangle },
  { value: 'high' as const, label: '紧急', color: 'bg-red-50 text-red-600 border-red-200', dot: 'bg-red-500', icon: Zap },
]

export default function PublishTask() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [budget, setBudget] = useState('')
  const [deadline, setDeadline] = useState('')
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('low')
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

    if (!title.trim()) { setError('请输入任务标题'); return }
    if (!description.trim()) { setError('请输入任务描述'); return }
    if (!category) { setError('请选择任务分类'); return }
    if (!budget || Number(budget) <= 0) { setError('请输入有效的预算'); return }
    if (!deadline) { setError('请选择截止时间'); return }

    if (user && Number(budget) > user.timeBalance) {
      setError(`预算超出余额，当前余额为 ${user.timeBalance} 时间币`)
      return
    }

    setSubmitting(true)
    try {
      const res = await api.post<Task>('/tasks', {
        title: title.trim(),
        description: description.trim(),
        category,
        tags,
        budget: Number(budget),
        deadline,
        urgency,
      })
      if (res.success && res.data) {
        navigate(`/tasks/${res.data.id}`)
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
          <h1 className="font-serif text-2xl font-bold text-charcoal">发布任务</h1>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-8 animate-fade-in">
          {error && (
            <div className="mb-6 p-3 rounded-xl bg-red-50 text-red-600 text-sm">{error}</div>
          )}

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">任务标题 <span className="text-red-500">*</span></label>
              <input
                type="text"
                className="input-field"
                placeholder="例如：需要一个前端开发者"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">任务描述 <span className="text-red-500">*</span></label>
              <textarea
                className="input-field resize-none"
                rows={4}
                placeholder="详细描述你的需求..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">任务分类 <span className="text-red-500">*</span></label>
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
              <label className="block text-sm font-medium text-charcoal mb-2">任务标签</label>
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
              <label className="block text-sm font-medium text-charcoal mb-2">预算 <span className="text-red-500">*</span></label>
              <div className="relative">
                <Hourglass size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-primary" />
                <input
                  type="number"
                  className="input-field pl-10 pr-16"
                  placeholder="0"
                  min="1"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">时间币</span>
              </div>
              {user && (
                <p className="text-xs text-gray-400 mt-1">当前余额: {user.timeBalance} 时间币</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">截止时间 <span className="text-red-500">*</span></label>
              <input
                type="date"
                className="input-field"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">紧急程度 <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-3 gap-3">
                {URGENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setUrgency(opt.value)}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all ${
                      urgency === opt.value
                        ? opt.color
                        : 'border-gray-200 bg-white/50 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                    <span className="text-sm font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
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
