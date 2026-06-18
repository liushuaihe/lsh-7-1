import { useState, useEffect, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  MapPin,
  Calendar,
  Star,
  Hourglass,
  Award,
  Edit3,
  Wrench,
  Target,
  Shield,
  Clock,
  TrendingUp,
  User,
  MessageSquare,
  ChevronRight,
  Mail,
  CheckCircle,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { SafeUser, Skill, Task, Review, Order } from '../../shared/types'

type TabKey = 'about' | 'skills' | 'tasks' | 'orders' | 'reviews'

const TABS: { key: TabKey; label: string; icon: typeof Wrench }[] = [
  { key: 'about', label: '关于我', icon: User },
  { key: 'skills', label: '我的技能', icon: Wrench },
  { key: 'tasks', label: '我的任务', icon: Target },
  { key: 'orders', label: '交易记录', icon: Clock },
  { key: 'reviews', label: '评价', icon: MessageSquare },
]

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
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

function formatDate(date: Date | string) {
  if (typeof date === 'string') date = new Date(date)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function Profile() {
  const { userId } = useParams()
  const { user: currentUser } = useAuthStore()

  const [profileUser, setProfileUser] = useState<SafeUser | null>(null)
  const [tab, setTab] = useState<TabKey>('about')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [skills, setSkills] = useState<Skill[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [reviews, setReviews] = useState<Review[]>([])

  const isSelf = !userId || (currentUser && Number(userId) === currentUser.id)
  const targetUserId = userId ? Number(userId) : currentUser?.id

  const fetchProfile = useCallback(async () => {
    if (!targetUserId) return
    setLoading(true)
    setError(null)
    try {
      const [userRes, skillsRes, tasksRes, ordersRes, reviewsRes] = await Promise.all([
        api.get<SafeUser>(`/users/${targetUserId}`),
        api.get<Skill[]>(`/users/${targetUserId}/skills`),
        api.get<Task[]>(`/users/${targetUserId}/tasks`),
        api.get<Order[]>(`/users/${targetUserId}/orders`),
        api.get<Review[]>(`/users/${targetUserId}/reviews`),
      ])
      if (userRes.success && userRes.data) setProfileUser(userRes.data)
      if (skillsRes.success && skillsRes.data) setSkills(Array.isArray(skillsRes.data) ? skillsRes.data : [])
      if (tasksRes.success && tasksRes.data) setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : [])
      if (ordersRes.success && ordersRes.data) setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : [])
      if (reviewsRes.success && reviewsRes.data) setReviews(Array.isArray(reviewsRes.data) ? reviewsRes.data : [])
    } catch (e: any) {
      setError(e.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }, [targetUserId])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  if (loading) {
    return (
      <div className="min-h-screen bg-cream py-8">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="glass-card p-8 animate-pulse">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="w-32 h-32 bg-gray-200 rounded-2xl" />
              <div className="flex-1">
                <div className="h-8 w-48 bg-gray-200 rounded mb-3" />
                <div className="h-4 w-64 bg-gray-100 rounded mb-2" />
                <div className="h-4 w-40 bg-gray-100 rounded" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !profileUser) {
    return (
      <div className="min-h-screen bg-cream py-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-red-500">{error || '用户不存在'}</p>
        </div>
      </div>
    )
  }

  const stats = [
    { icon: Hourglass, label: '时间币余额', value: `${profileUser.timeBalance}`, unit: '', color: 'text-amber-primary', bg: 'bg-amber-50' },
    { icon: Award, label: '信誉分', value: profileUser.reputationScore.toFixed(0), unit: '/100', color: 'text-emerald-primary', bg: 'bg-emerald-50' },
    { icon: CheckCircle, label: '完成订单', value: `${profileUser.completedOrders}`, unit: '单', color: 'text-blue-600', bg: 'bg-blue-50' },
    { icon: Star, label: '综合评分', value: profileUser.rating.toFixed(1), unit: '/5', color: 'text-purple-600', bg: 'bg-purple-50' },
  ]

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="glass-card p-6 sm:p-8 mb-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-amber-primary/10 to-transparent rounded-full -translate-y-1/2 translate-x-1/2" />

          <div className="relative flex flex-col sm:flex-row gap-6 items-start">
            <div className="relative">
              {profileUser.avatar ? (
                <img
                  src={profileUser.avatar}
                  alt={profileUser.username}
                  className="w-32 h-32 rounded-2xl object-cover shadow-lg"
                />
              ) : (
                <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-amber-primary to-amber-light flex items-center justify-center shadow-lg">
                  <User className="w-16 h-16 text-white" />
                </div>
              )}
              {profileUser.isVerified && (
                <div className="absolute -bottom-1 -right-1 bg-emerald-primary rounded-full p-1.5 shadow-md">
                  <Shield className="w-4 h-4 text-white" />
                </div>
              )}
            </div>

            <div className="flex-1 flex-1 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal">
                      {profileUser.username}
                    </h1>
                    {profileUser.isVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-dark">
                        <Shield size={12} /> 已认证
                      </span>
                    )}
                  </div>
                  {profileUser.bio ? (
                    <p className="text-gray-600 mt-2 line-clamp-2">{profileUser.bio}</p>
                  ) : (
                    <p className="text-gray-400 mt-2 italic">这个人还没有写简介~</p>
                  )}
                </div>

                {isSelf && (
                  <Link to="/profile/edit" className="btn-secondary text-sm flex items-center gap-1.5">
                    <Edit3 size={14} />
                    编辑资料
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500">
                {profileUser.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={14} className="text-emerald-primary" />
                    {profileUser.location}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} className="text-amber-primary" />
                  加入于 {formatDate(profileUser.createdAt)}
                </span>
                {profileUser.email && isSelf && (
                  <span className="flex items-center gap-1.5">
                    <Mail size={14} className="text-blue-500" />
                    {profileUser.email}
                  </span>
                )}
              </div>

              {profileUser.tags && profileUser.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {profileUser.tags.map((tag) => (
                    <span key={tag} className="tag text-xs px-2 py-0.5">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-gray-100">
            {stats.map((stat, i) => {
              const StatIcon = stat.icon
              return (
                <div key={stat.label} className={`${stat.bg} rounded-xl p-3 sm:p-4 text-center`}>
                  <StatIcon className={`w-5 h-5 ${stat.color} mx-auto mb-1.5`} />
                  <div className={`text-xl sm:text-2xl font-bold ${stat.color}`}>
                    {stat.value}
                    <span className="text-sm font-normal text-gray-400">{stat.unit}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="flex border-b border-gray-100 overflow-x-auto">
            {TABS.map((t) => {
              const TabIcon = t.icon
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key)}
                  className={`flex items-center gap-2 px-5 py-4 text-sm font-medium whitespace-nowrap transition-all border-b-2 ${
                    tab === t.key
                      ? 'text-amber-primary border-amber-primary bg-amber-50/50'
                      : 'text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <TabIcon size={16} />
                  {t.label}
                  {t.key === 'skills' && skills.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-xs">
                      {skills.length}
                    </span>
                  )}
                  {t.key === 'tasks' && tasks.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-xs">
                      {tasks.length}
                    </span>
                  )}
                  {t.key === 'reviews' && reviews.length > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-xs">
                      {reviews.length}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="p-6">
            {tab === 'about' && (
              <div className="max-w-2xl animate-fade-in">
                <h3 className="font-semibold text-charcoal mb-3">个人简介</h3>
                <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                  {profileUser.bio || '这个人还没有填写简介~'}
                </p>

                {profileUser.skills?.length > 0 && (
                  <>
                    <h3 className="font-semibold text-charcoal mt-6 mb-3">擅长领域</h3>
                    <div className="flex flex-wrap gap-2">
                      {profileUser.skills.map((skill) => (
                        <span key={skill} className="tag-emerald text-sm px-3 py-1">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                {profileUser.tags?.length > 0 && (
                  <>
                    <h3 className="font-semibold text-charcoal mt-6 mb-3">个人标签</h3>
                    <div className="flex flex-wrap gap-2">
                      {profileUser.tags.map((tag) => (
                        <span key={tag} className="tag text-sm px-3 py-1">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === 'skills' && (
              <div>
                {isSelf && (
                  <div className="flex justify-end mb-4">
                    <Link to="/skills/new" className="btn-primary text-sm">
                      + 发布新技能
                    </Link>
                  </div>
                )}
                {skills.length === 0 ? (
                  <div className="py-16 text-center">
                    <Wrench className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-400">{isSelf ? '还没有发布技能，快来分享你的专业吧' : '暂无发布的技能'}</p>
                    {isSelf && (
                      <Link to="/skills/new" className="btn-primary text-sm mt-4 inline-block">
                        发布技能
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {skills.map((skill) => (
                      <Link
                        key={skill.id}
                        to={`/skills/${skill.id}`}
                        className="glass-card p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="tag text-xs px-2 py-0.5">{skill.category}</span>
                          <span className="flex items-center gap-1 text-sm font-semibold text-amber-primary">
                            <Hourglass size={14} />
                            {skill.hourlyRate}/时
                          </span>
                        </div>
                        <h4 className="font-semibold text-charcoal mb-1 line-clamp-1">{skill.title}</h4>
                        <p className="text-sm text-gray-500 line-clamp-2 mb-3">{skill.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                          <div className="flex items-center gap-1.5">
                            <StarRating rating={skill.rating || 0} />
                            <span className="text-xs text-gray-400">({skill.reviewCount || 0})</span>
                          </div>
                          <ChevronRight size={16} className="text-gray-400" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'tasks' && (
              <div>
                {isSelf && (
                  <div className="flex justify-end mb-4">
                    <Link to="/tasks/new" className="btn-primary text-sm">
                      + 发布新任务
                    </Link>
                  </div>
                )}
                {tasks.length === 0 ? (
                  <div className="py-16 text-center">
                    <Target className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-400">{isSelf ? '还没有发布任务，遇到什么困难了吗？' : '暂无发布的任务'}</p>
                    {isSelf && (
                      <Link to="/tasks/new" className="btn-primary text-sm mt-4 inline-block">
                        发布任务
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {tasks.map((task) => (
                      <Link
                        key={task.id}
                        to={`/tasks/${task.id}`}
                        className="glass-card p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="tag text-xs px-2 py-0.5">{task.category}</span>
                            {task.urgency === 'high' && (
                              <span className="px-2 py-0.5 rounded-full text-xs bg-red-50 text-red-600 font-medium">
                                紧急
                              </span>
                            )}
                          </div>
                          <span className="flex items-center gap-1 text-sm font-semibold text-emerald-primary">
                            <Hourglass size={14} />
                            {task.budget}
                          </span>
                        </div>
                        <h4 className="font-semibold text-charcoal mb-1 line-clamp-1">{task.title}</h4>
                        <p className="text-sm text-gray-500 line-clamp-2 mb-3">{task.description}</p>
                        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                          <span className="text-xs text-gray-400">{formatDate(task.createdAt)}</span>
                          <span className="text-xs capitalize px-2 py-0.5 rounded-full bg-gray-100">
                            {task.status === 'open' ? '招募中' : task.status === 'in_progress' ? '进行中' : task.status === 'completed' ? '已完成' : '已关闭'}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'orders' && (
              <div>
                {orders.length === 0 ? (
                  <div className="py-16 text-center">
                    <Clock className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-400">暂无交易记录</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((order) => (
                      <Link
                        key={order.id}
                        to={`/orders/${order.id}`}
                        className="glass-card p-4 hover:shadow-md transition-all flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-charcoal">
                              {order.skill?.title || order.task?.title || `订单 #${order.id}`}
                            </span>
                            <span className="text-xs capitalize px-2 py-0.5 rounded-full bg-gray-100">
                              {order.status === 'pending' ? '待确认' : order.status === 'in_progress' ? '进行中' : order.status === 'completed_pending' ? '待验收' : order.status === 'completed' ? '已完成' : '已取消'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">{formatDate(order.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="font-semibold text-amber-primary">{order.totalAmount}</span>
                          <span className="text-xs text-gray-400">时间币</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'reviews' && (
              <div>
                {reviews.length === 0 ? (
                  <div className="py-16 text-center">
                    <MessageSquare className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                    <p className="text-gray-400">暂无评价</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review) => (
                      <div key={review.id} className="glass-card p-4">
                        <div className="flex items-start gap-3">
                          {review.reviewer ? (
                            <Link to={`/users/${review.reviewer.id}`} className="flex-shrink-0">
                              {review.reviewer.avatar ? (
                                <img
                                  src={review.reviewer.avatar}
                                  alt={review.reviewer.username}
                                  className="w-10 h-10 rounded-xl object-cover"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-primary to-amber-light flex items-center justify-center">
                                  <User className="w-5 h-5 text-white" />
                                </div>
                              )}
                            </Link>
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-gray-200 flex-shrink-0" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-charcoal">
                                  {review.reviewer?.username || '匿名用户'}
                                </span>
                                <StarRating rating={review.rating} />
                              </div>
                              <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
                            </div>
                            {review.tags && review.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {review.tags.map((tag) => (
                                  <span key={tag} className="tag-emerald text-xs px-2 py-0.5">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                            {review.comment && (
                              <p className="text-sm text-gray-600 mt-2 leading-relaxed">{review.comment}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
