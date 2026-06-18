import { useState, useEffect, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  User,
  MapPin,
  Mail,
  Pencil,
  Save,
  ArrowLeft,
  X,
  Plus,
  AlertCircle,
  Check,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { SafeUser } from '../../shared/types'

const PRESET_TAGS = [
  '认真负责',
  '准时守信',
  '沟通顺畅',
  '专业可靠',
  '耐心细致',
  '高效快捷',
  '创意十足',
  '乐于助人',
]

export default function EditProfile() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [location, setLocation] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [avatar, setAvatar] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [skills, setSkills] = useState<string[]>([])
  const [customTagInput, setCustomTagInput] = useState('')
  const [customSkillInput, setCustomSkillInput] = useState('')

  const fetchProfile = useCallback(async () => {
    if (!currentUser?.id) return
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<SafeUser>(`/users/${currentUser.id}`)
      if (res.success && res.data) {
        const u = res.data
        setUsername(u.username)
        setBio(u.bio || '')
        setLocation(u.location || '')
        setLatitude(u.latitude?.toString() || '')
        setLongitude(u.longitude?.toString() || '')
        setAvatar(u.avatar || '')
        setTags(u.tags || [])
        setSkills(u.skills || [])
      }
    } catch (e: any) {
      setError(e.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }, [currentUser?.id])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  const addTag = (tag: string) => {
    if (tag.trim() && !tags.includes(tag.trim()) && tags.length < 5) {
      setTags([...tags, tag.trim()])
    }
    setCustomTagInput('')
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const addSkill = (skill: string) => {
    if (skill.trim() && !skills.includes(skill.trim())) {
      setSkills([...skills, skill.trim()])
    }
    setCustomSkillInput('')
  }

  const removeSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      const payload = {
        username,
        bio,
        location,
        latitude: latitude ? Number(latitude) : undefined,
        longitude: longitude ? Number(longitude) : undefined,
        avatar,
        tags,
        skills,
      }
      const res = await api.put<SafeUser>(`/users/${currentUser?.id}`, payload)
      if (res.success && res.data) {
        updateUser(res.data)
        setSuccess(true)
        setTimeout(() => {
          navigate('/profile')
        }, 1000)
      } else {
        setError(res.message || '保存失败')
      }
    } catch (e: any) {
      setError(e.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream py-8">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="glass-card p-8 animate-pulse">
            <div className="h-6 w-32 bg-gray-200 rounded mb-6" />
            <div className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n}>
                  <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                  <div className="h-10 w-full bg-gray-100 rounded-lg" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/profile"
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-gray-600 hover:bg-white transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-serif text-2xl font-bold text-charcoal">编辑个人资料</h1>
        </div>

        {error && (
          <div className="glass-card p-4 mb-6 border border-red-100 bg-red-50/50">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="glass-card p-4 mb-6 border border-emerald-100 bg-emerald-50/50">
            <div className="flex items-start gap-2">
              <Check className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-emerald-600">资料已保存，正在返回个人中心...</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="glass-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-shrink-0">
              {avatar ? (
                <div className="relative">
                  <img src={avatar} alt="头像" className="w-24 h-24 rounded-2xl object-cover" />
                  <button
                    type="button"
                    onClick={() => setAvatar('')}
                    className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md hover:bg-red-600"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-amber-primary to-amber-light flex items-center justify-center">
                  <User className="w-12 h-12 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                <Pencil size={14} /> 头像 URL
              </label>
              <input
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">昵称 *</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={2}
                maxLength={20}
                className="input-field"
                placeholder="你的昵称"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5 flex items-center gap-1.5">
                <MapPin size={14} /> 所在城市
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="如：上海市"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">纬度</label>
              <input
                type="number"
                step="0.000001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="如：31.2304"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">经度</label>
              <input
                type="number"
                step="0.000001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="如：121.4737"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">个人简介</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              maxLength={300}
              placeholder="介绍一下你自己，让别人更好地了解你..."
              className="input-field resize-none"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{bio.length}/300</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              擅长领域 <span className="text-gray-400 font-normal">(点击添加，可自定义)</span>
            </label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {['设计', '编程', '翻译', '摄影', '音乐', '写作', '教学', '咨询', '手工', '运动'].map(
                (s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addSkill(s)}
                    disabled={skills.includes(s)}
                    className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                      skills.includes(s)
                        ? 'bg-emerald-primary text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {skills.includes(s) && <Check size={12} className="inline mr-1" />}
                    {s}
                  </button>
                ),
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addSkill(customSkillInput)
                  }
                }}
                placeholder="自定义擅长领域"
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={() => addSkill(customSkillInput)}
                className="btn-secondary flex items-center gap-1"
              >
                <Plus size={16} /> 添加
              </button>
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-dark text-sm"
                  >
                    {s}
                    <button type="button" onClick={() => removeSkill(s)} className="hover:text-emerald-primary">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              个人标签 <span className="text-gray-400 font-normal">(最多5个，让别人更了解你)</span>
            </label>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {PRESET_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addTag(tag)}
                  disabled={tags.includes(tag) || tags.length >= 5}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                    tags.includes(tag)
                      ? 'bg-amber-primary text-white'
                      : tags.length >= 5
                      ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tags.includes(tag) && <Check size={12} className="inline mr-1" />}
                  {tag}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addTag(customTagInput)
                  }
                }}
                placeholder="自定义标签"
                disabled={tags.length >= 5}
                className="input-field flex-1 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => addTag(customTagInput)}
                disabled={tags.length >= 5}
                className="btn-secondary flex items-center gap-1 disabled:opacity-50"
              >
                <Plus size={16} /> 添加
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-dark text-sm"
                  >
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-amber-primary">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <Link to="/profile" className="btn-secondary">
              取消
            </Link>
            <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 disabled:opacity-60">
              <Save size={16} />
              {saving ? '保存中...' : '保存修改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
