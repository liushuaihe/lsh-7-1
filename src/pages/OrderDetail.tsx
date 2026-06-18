import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Hourglass,
  Star,
  CheckCircle,
  Clock,
  Wrench,
  Target,
  Play,
  XCircle,
  MessageSquare,
  Send,
  X,
  Plus,
  MapPin,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Order, OrderStatus, Review, Skill, Task, SafeUser } from '../../shared/types'

interface OrderDetailData extends Order {
  requester?: SafeUser
  provider?: SafeUser
  skill?: Skill
  task?: Task
  reviews: Review[]
}

const STEPS: { key: OrderStatus; label: string; desc: string }[] = [
  { key: 'pending', label: '等待确认', desc: '服务方确认接单' },
  { key: 'in_progress', label: '服务进行中', desc: '双方正在进行服务' },
  { key: 'completed_pending', label: '待验收', desc: '需求方确认完成' },
  { key: 'completed', label: '已完成', desc: '交易完成，可互评' },
]

const STATUS_CONFIG: Record<OrderStatus, { label: string; classes: string }> = {
  pending: { label: '待确认', classes: 'bg-amber-50 text-amber-600' },
  in_progress: { label: '进行中', classes: 'bg-blue-50 text-blue-600' },
  completed_pending: { label: '待验收', classes: 'bg-purple-50 text-purple-600' },
  completed: { label: '已完成', classes: 'bg-emerald-50 text-emerald-600' },
  cancelled: { label: '已取消', classes: 'bg-gray-100 text-gray-500' },
}

function getStepIndex(status: OrderStatus): number {
  if (status === 'cancelled') return -1
  return STEPS.findIndex((s) => s.key === status)
}

function StarRating({
  rating,
  onChange,
  readonly = false,
  size = 18,
}: {
  rating: number
  onChange?: (r: number) => void
  readonly?: boolean
  size?: number
}) {
  const [hover, setHover] = useState(0)
  const display = readonly ? rating : hover || rating

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={readonly}
          className={!readonly ? 'cursor-pointer transition-transform hover:scale-110' : ''}
          onMouseEnter={() => !readonly && onChange && setHover(i)}
          onMouseLeave={() => !readonly && onChange && setHover(0)}
          onClick={() => !readonly && onChange && onChange(i)}
        >
          <Star
            size={size}
            className={i <= display ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
          />
        </button>
      ))}
    </div>
  )
}

const REVIEW_TAG_OPTIONS = [
  '专业',
  '准时',
  '耐心',
  '沟通顺畅',
  '效果好',
  '物超所值',
  '态度友好',
  '响应快',
]

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)

  const [order, setOrder] = useState<OrderDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewContent, setReviewContent] = useState('')
  const [reviewTags, setReviewTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [error, setError] = useState('')

  const fetchOrder = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError('')
    try {
      const res = await api.get<OrderDetailData>(`/orders/${id}`)
      if (res.success && res.data) {
        setOrder(res.data)
      }
    } catch {
      setError('加载订单详情失败')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchOrder()
  }, [fetchOrder])

  const handleStatusUpdate = async (newStatus: OrderStatus) => {
    if (!order) return
    setUpdating(true)
    setError('')
    try {
      const res = await api.put(`/orders/${order.id}/status`, { status: newStatus })
      if (res.success) {
        fetchOrder()
        if (newStatus === 'completed' && user) {
          api.get<SafeUser>('/auth/me').then((r) => {
            if (r.success && r.data) updateUser(r.data)
          })
        }
      } else {
        setError(res.error || res.message || '操作失败')
      }
    } catch {
      setError('操作失败，请稍后重试')
    } finally {
      setUpdating(false)
    }
  }

  const addReviewTag = () => {
    const trimmed = tagInput.trim()
    if (!trimmed || reviewTags.length >= 5 || reviewTags.includes(trimmed)) return
    setReviewTags([...reviewTags, trimmed])
    setTagInput('')
  }

  const toggleReviewTag = (tag: string) => {
    if (reviewTags.includes(tag)) {
      setReviewTags(reviewTags.filter((t) => t !== tag))
    } else if (reviewTags.length < 5) {
      setReviewTags([...reviewTags, tag])
    }
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!order) return
    setSubmittingReview(true)
    setError('')
    try {
      const res = await api.post(`/orders/${order.id}/review`, {
        rating: reviewRating,
        content: reviewContent.trim(),
        tags: reviewTags,
      })
      if (res.success) {
        setShowReviewForm(false)
        setReviewRating(5)
        setReviewContent('')
        setReviewTags([])
        fetchOrder()
      } else {
        setError(res.error || res.message || '提交评价失败')
      }
    } catch {
      setError('提交评价失败，请稍后重试')
    } finally {
      setSubmittingReview(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-24 bg-gray-200 rounded" />
            <div className="h-48 bg-gray-100 rounded-2xl" />
            <div className="h-64 bg-gray-100 rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center py-20">
        <p className="text-gray-400 text-lg mb-4">订单不存在</p>
        <button onClick={() => navigate('/orders')} className="btn-outline">
          返回订单中心
        </button>
      </div>
    )
  }

  const isProvider = user?.id === order.providerId
  const isRequester = user?.id === order.requesterId
  const counterParty = isProvider ? order.requester : order.provider
  const currentStepIdx = getStepIndex(order.status)
  const myReview = order.reviews?.find((r) => r.reviewerId === user?.id)
  const otherReviews = order.reviews?.filter((r) => r.reviewerId !== user?.id) || []

  const itemTitle = order.skill?.title || order.task?.title || `#${order.skillId || order.taskId}`
  const isSkillOrder = order.type === 'skill_purchase'

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-500 hover:text-charcoal mb-6 transition"
        >
          <ArrowLeft size={20} />
          <span>返回</span>
        </button>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-600 text-sm animate-fade-in">
            {error}
          </div>
        )}

        <div className="glass-card p-6 mb-6 animate-fade-in">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isSkillOrder ? 'bg-amber-50 text-amber-primary' : 'bg-emerald-50 text-emerald-primary'
                }`}
              >
                {isSkillOrder ? <Wrench size={20} /> : <Target size={20} />}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="font-serif text-xl font-bold text-charcoal">{itemTitle}</h1>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CONFIG[order.status].classes}`}
                  >
                    {STATUS_CONFIG[order.status].label}
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  {isSkillOrder ? '技能购买订单' : '任务接单订单'} · 订单号 #{order.id}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Hourglass className="w-5 h-5 text-amber-primary" />
              <span className="text-2xl font-bold text-amber-primary">{order.amount}</span>
              <span className="text-gray-500">时间币</span>
            </div>
          </div>

          {order.note && (
            <div className="p-4 bg-cream rounded-xl mb-6">
              <div className="flex items-start gap-2">
                <MessageSquare size={16} className="text-gray-400 mt-0.5" />
                <p className="text-sm text-gray-600">{order.note}</p>
              </div>
            </div>
          )}

          {order.status !== 'cancelled' && (
            <div className="relative">
              <div className="flex justify-between mb-2">
                {STEPS.map((step, idx) => {
                  const isActive = idx <= currentStepIdx
                  const isCurrent = idx === currentStepIdx
                  return (
                    <div
                      key={step.key}
                      className={`flex flex-col items-center text-center flex-1 z-10 ${
                        idx === 0 ? 'items-start' : idx === STEPS.length - 1 ? 'items-end' : ''
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 transition-all ${
                          isActive
                            ? 'bg-amber-primary text-white shadow-md'
                            : 'bg-gray-100 text-gray-400'
                        } ${isCurrent ? 'animate-pulse-soft ring-4 ring-amber-primary/20' : ''}`}
                      >
                        {isActive && idx < currentStepIdx ? (
                          <CheckCircle size={18} />
                        ) : (
                          <span className="text-sm font-medium">{idx + 1}</span>
                        )}
                      </div>
                      <span
                        className={`text-sm font-medium ${isActive ? 'text-charcoal' : 'text-gray-400'}`}
                      >
                        {step.label}
                      </span>
                      <span className="text-xs text-gray-400 mt-0.5 hidden sm:block">{step.desc}</span>
                    </div>
                  )
                })}
              </div>
              <div className="absolute top-5 left-0 right-0 h-0.5 mx-10 -z-0">
                <div
                  className="h-full bg-gradient-to-r from-amber-primary to-amber-primary transition-all duration-500"
                  style={{
                    width:
                      currentStepIdx >= 0
                        ? `${(currentStepIdx / (STEPS.length - 1)) * 100}%`
                        : '0%',
                  }}
                />
                <div className="absolute inset-0 bg-gray-200 -z-10" />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="glass-card p-6 animate-slide-up stagger-1">
            <h3 className="font-semibold text-charcoal mb-4">
              {isProvider ? '需求方信息' : '服务方信息'}
            </h3>
            {counterParty && (
              <div className="flex items-center gap-4">
                <img
                  src={counterParty.avatar}
                  alt={counterParty.username}
                  className="w-14 h-14 rounded-full object-cover"
                />
                <div className="flex-1">
                  <p className="font-medium text-charcoal">{counterParty.username}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <StarRating rating={counterParty.rating || 0} readonly size={14} />
                    <span className="text-xs text-gray-400">
                      {counterParty.completedOrders} 单 · {counterParty.reputationScore} 信誉
                    </span>
                  </div>
                  {counterParty.location && (
                    <div className="flex items-center gap-1 mt-1 text-xs text-gray-400">
                      <MapPin size={12} />
                      {counterParty.location}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="glass-card p-6 animate-slide-up stagger-2">
            <h3 className="font-semibold text-charcoal mb-4">交易信息</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">订单金额</span>
                <span className="flex items-center gap-1 text-amber-primary font-semibold">
                  <Hourglass size={14} />
                  {order.amount} 时间币
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">创建时间</span>
                <span className="text-charcoal">
                  {new Date(order.createdAt).toLocaleString('zh-CN')}
                </span>
              </div>
              {order.updatedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-500">更新时间</span>
                  <span className="text-charcoal">
                    {new Date(order.updatedAt).toLocaleString('zh-CN')}
                  </span>
                </div>
              )}
              {isSkillOrder && order.skill && (
                <div className="flex justify-between">
                  <span className="text-gray-500">服务方式</span>
                  <span className="text-charcoal">
                    {order.skill.serviceMode === 'online'
                      ? '线上'
                      : order.skill.serviceMode === 'offline'
                      ? '线下'
                      : '线上+线下'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {order.status !== 'cancelled' && order.status !== 'completed' && (
          <div className="glass-card p-6 mb-6 animate-slide-up stagger-3">
            <h3 className="font-semibold text-charcoal mb-4">操作</h3>
            <div className="flex flex-wrap gap-3">
              {order.status === 'pending' && isProvider && (
                <>
                  <button
                    onClick={() => handleStatusUpdate('cancelled')}
                    disabled={updating}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
                  >
                    <XCircle size={16} />
                    拒绝接单
                  </button>
                  <button
                    onClick={() => handleStatusUpdate('in_progress')}
                    disabled={updating}
                    className="btn-primary flex items-center gap-2 disabled:opacity-50"
                  >
                    <Play size={16} />
                    确认开始服务
                  </button>
                </>
              )}
              {order.status === 'pending' && isRequester && (
                <button
                  onClick={() => handleStatusUpdate('cancelled')}
                  disabled={updating}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
                >
                  <XCircle size={16} />
                  取消订单
                </button>
              )}
              {order.status === 'in_progress' && isProvider && (
                <button
                  onClick={() => handleStatusUpdate('completed_pending')}
                  disabled={updating}
                  className="btn-secondary flex items-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle size={16} />
                  提交完成，等待验收
                </button>
              )}
              {order.status === 'completed_pending' && isRequester && (
                <button
                  onClick={() => handleStatusUpdate('completed')}
                  disabled={updating}
                  className="btn-primary flex items-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle size={16} />
                  确认完成，支付时间币
                </button>
              )}
            </div>
          </div>
        )}

        {order.status === 'completed' && (
          <div className="glass-card p-6 mb-6 animate-slide-up stagger-3">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-charcoal">评价</h3>
              {!myReview && !showReviewForm && (
                <button
                  onClick={() => setShowReviewForm(true)}
                  className="btn-outline text-sm px-4 py-1.5"
                >
                  发表评价
                </button>
              )}
            </div>

            {showReviewForm && (
              <form onSubmit={handleSubmitReview} className="p-4 bg-cream rounded-xl mb-4 animate-fade-in">
                <div className="mb-4">
                  <label className="block text-sm font-medium text-charcoal mb-2">评分</label>
                  <StarRating rating={reviewRating} onChange={setReviewRating} size={28} />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-charcoal mb-2">标签评价</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {REVIEW_TAG_OPTIONS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleReviewTag(tag)}
                        className={`px-3 py-1 rounded-full text-sm transition ${
                          reviewTags.includes(tag)
                            ? 'bg-amber-primary text-white'
                            : 'bg-white text-gray-600 hover:bg-amber-50 border border-gray-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="input-field flex-1 text-sm py-2"
                      placeholder="自定义标签"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          addReviewTag()
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={addReviewTag}
                      disabled={reviewTags.length >= 5}
                      className="px-3 py-2 rounded-xl bg-amber-50 text-amber-primary hover:bg-amber-100 transition disabled:opacity-40 flex items-center gap-1 text-sm"
                    >
                      <Plus size={16} />
                      添加
                    </button>
                  </div>
                  {reviewTags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {reviewTags.map((tag) => (
                        <span
                          key={tag}
                          className="tag flex items-center gap-1.5 text-sm"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => setReviewTags(reviewTags.filter((t) => t !== tag))}
                            className="hover:text-red-500 transition"
                          >
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-charcoal mb-2">评价内容</label>
                  <textarea
                    className="input-field resize-none"
                    rows={3}
                    placeholder="分享你的体验..."
                    value={reviewContent}
                    onChange={(e) => setReviewContent(e.target.value)}
                  />
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="px-5 py-2 rounded-full border border-gray-200 text-gray-600 hover:bg-gray-50 transition text-sm"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50"
                  >
                    <Send size={14} />
                    {submittingReview ? '提交中...' : '提交评价'}
                  </button>
                </div>
              </form>
            )}

            {myReview && (
              <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-dark">
                      我的评价
                    </span>
                    <StarRating rating={myReview.rating} readonly size={14} />
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(myReview.createdAt).toLocaleString('zh-CN')}
                  </span>
                </div>
                {myReview.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {myReview.tags.map((tag) => (
                      <span key={tag} className="tag text-xs px-2 py-0.5">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {myReview.content && <p className="text-sm text-gray-600">{myReview.content}</p>}
              </div>
            )}

            {otherReviews.length > 0 && (
              <div className="space-y-3">
                {otherReviews.map((review) => {
                  const reviewer =
                    review.reviewerId === order.requesterId ? order.requester : order.provider
                  return (
                    <div key={review.id} className="p-4 bg-gray-50/50 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <img
                            src={reviewer?.avatar}
                            alt=""
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="text-sm font-medium text-charcoal">
                            {reviewer?.username || '用户'}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            {review.reviewerId === order.requesterId ? '需求方' : '服务方'}
                          </span>
                          <StarRating rating={review.rating} readonly size={12} />
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(review.createdAt).toLocaleString('zh-CN')}
                        </span>
                      </div>
                      {review.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {review.tags.map((tag) => (
                            <span key={tag} className="tag-emerald text-xs px-2 py-0.5">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {review.content && <p className="text-sm text-gray-600">{review.content}</p>}
                    </div>
                  )
                })}
              </div>
            )}

            {!myReview && otherReviews.length === 0 && !showReviewForm && (
              <p className="text-sm text-gray-400 text-center py-4">暂无评价</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
