import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Hourglass, Star, Wifi, MapPin, Clock, MapPinned, Minus, Plus } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Skill, User, Review } from '../../shared/types'

const SERVICE_MODE_MAP: Record<string, { label: string; icon: typeof Wifi }> = {
  online: { label: '线上', icon: Wifi },
  offline: { label: '线下', icon: MapPin },
  both: { label: '线上+线下', icon: Wifi },
}

interface SkillDetail {
  skill: Skill
  provider: User
  reviews: Review[]
  reviewers: Record<number, { username: string; avatar: string }>
}

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
        />
      ))}
    </span>
  )
}

export default function SkillDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuthStore()
  const [detail, setDetail] = useState<SkillDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [hours, setHours] = useState(1)
  const [note, setNote] = useState('')
  const [ordering, setOrdering] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    api.get<SkillDetail>(`/skills/${id}`)
      .then((res) => {
        if (res.success && res.data) {
          setDetail(res.data)
        }
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleOrder = async () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!detail) return
    setOrdering(true)
    try {
      const res = await api.post('/orders', {
        type: 'skill_purchase',
        skillId: detail.skill.id,
        hours,
        note,
      })
      if (res.success) {
        navigate('/orders')
      }
    } finally {
      setOrdering(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-24 bg-gray-200 rounded" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-4">
                <div className="h-8 w-1/3 bg-gray-200 rounded" />
                <div className="h-4 w-full bg-gray-100 rounded" />
                <div className="h-4 w-2/3 bg-gray-100 rounded" />
              </div>
              <div className="lg:col-span-4 space-y-4">
                <div className="h-48 bg-gray-200 rounded-2xl" />
                <div className="h-64 bg-gray-100 rounded-2xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <p className="text-gray-400">技能不存在</p>
      </div>
    )
  }

  const { skill, provider, reviews, reviewers } = detail
  const modeInfo = SERVICE_MODE_MAP[skill.serviceMode] || SERVICE_MODE_MAP.online
  const ModeIcon = skill.serviceMode === 'both' ? Wifi : modeInfo.icon
  const totalAmount = skill.hourlyRate * hours

  return (
    <div className="min-h-screen bg-cream">
      <div className="container mx-auto px-4 py-8">
        <button
          className="flex items-center gap-2 text-gray-500 hover:text-charcoal transition mb-6"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={20} />
          <span>返回</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center gap-2">
              <span className="tag">{skill.category}</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-50 text-emerald-dark">
                <ModeIcon size={14} />
                {modeInfo.label}
              </span>
            </div>

            <h1 className="font-serif text-2xl font-bold text-charcoal">{skill.title}</h1>

            {skill.tags && skill.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skill.tags.map((tag) => (
                  <span key={tag} className="tag text-sm">{tag}</span>
                ))}
              </div>
            )}

            <div className="glass-card p-6">
              <h3 className="font-semibold text-charcoal mb-3">技能描述</h3>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">{skill.description}</p>
            </div>

            {skill.availableTime && (
              <div className="glass-card p-6">
                <h3 className="font-semibold text-charcoal mb-3">可用时间</h3>
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock size={18} className="text-amber-primary" />
                  <span>{skill.availableTime}</span>
                </div>
              </div>
            )}

            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-6">
                <StarRating rating={skill.rating} size={24} />
                <span className="text-lg font-semibold text-charcoal">{skill.rating.toFixed(1)}</span>
                <span className="text-gray-400">({skill.reviewCount} 条评价)</span>
              </div>

              {reviews && reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review) => {
                    const reviewer = reviewers[review.reviewerId]
                    return (
                      <div key={review.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                        <div className="flex items-center gap-3 mb-2">
                          <img
                            src={reviewer?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${review.reviewerId}`}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <span className="text-sm font-medium text-charcoal">
                            {reviewer?.username || '用户'}
                          </span>
                          <StarRating rating={review.rating} size={12} />
                          <span className="ml-auto text-xs text-gray-400">
                            {new Date(review.createdAt).toLocaleDateString('zh-CN')}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm pl-11">{review.content}</p>
                        {review.tags && review.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2 pl-11">
                            {review.tags.map((tag) => (
                              <span key={tag} className="tag text-xs px-2 py-0.5">{tag}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-gray-400 text-sm">暂无评价</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-8 lg:self-start">
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-4">
                <img
                  src={provider.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${provider.id}`}
                  alt=""
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div>
                  <h3 className="font-semibold text-charcoal">{provider.username}</h3>
                  {provider.bio && (
                    <p className="text-sm text-gray-500 line-clamp-2 mt-1">{provider.bio}</p>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">信用评分</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-medium bg-amber-50 text-amber-dark">
                    <Star size={14} className="fill-amber-400 text-amber-400" />
                    {provider.reputationScore}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">完成订单</span>
                  <span className="text-sm font-medium text-charcoal">{provider.completedOrders}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">平均评分</span>
                  <StarRating rating={provider.rating} size={14} />
                </div>
                {provider.location && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">位置</span>
                    <span className="flex items-center gap-1 text-sm text-charcoal">
                      <MapPinned size={14} className="text-gray-400" />
                      {provider.location}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="glass-card p-6">
              <div className="flex items-center gap-2 mb-6">
                <Hourglass size={24} className="text-amber-primary" />
                <span className="text-3xl font-bold text-charcoal">{skill.hourlyRate}</span>
                <span className="text-gray-400 text-sm">时间币/小时</span>
              </div>

              <div className="flex items-center justify-between mb-6">
                <span className="text-sm text-gray-500">服务时长</span>
                <div className="flex items-center gap-3">
                  <button
                    className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition disabled:opacity-30"
                    disabled={hours <= 1}
                    onClick={() => setHours((h) => h - 1)}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-8 text-center font-semibold text-charcoal">{hours}</span>
                  <button
                    className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition disabled:opacity-30"
                    disabled={hours >= 10}
                    onClick={() => setHours((h) => h + 1)}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center mb-6 py-3 border-t border-gray-100">
                <span className="text-gray-500">合计</span>
                <span className="text-xl font-bold text-amber-primary">{totalAmount} 时间币</span>
              </div>

              <textarea
                className="input-field mb-4 resize-none"
                rows={3}
                placeholder="给服务者留言..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />

              <button
                className="btn-primary w-full"
                disabled={ordering}
                onClick={handleOrder}
              >
                {ordering ? '下单中...' : '立即下单'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
