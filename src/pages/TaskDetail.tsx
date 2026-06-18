import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Hourglass, Calendar, MapPin, Star, CheckCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Task, User, Order, ApiResponse } from '../../shared/types'

const urgencyConfig: Record<string, { label: string; classes: string }> = {
  high: { label: '紧急', classes: 'bg-red-50 text-red-600' },
  medium: { label: '一般', classes: 'bg-amber-50 text-amber-600' },
  low: { label: '不急', classes: 'bg-emerald-50 text-emerald-600' },
}

const statusConfig: Record<string, { label: string; classes: string }> = {
  open: { label: '待接单', classes: 'bg-green-50 text-green-600' },
  in_progress: { label: '已接单', classes: 'bg-blue-50 text-blue-600' },
  completed: { label: '已完成', classes: 'bg-gray-100 text-gray-500' },
  closed: { label: '已关闭', classes: 'bg-gray-100 text-gray-500' },
}

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const [task, setTask] = useState<Task | null>(null)
  const [requester, setRequester] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    api.get<Task>(`/tasks/${id}`)
      .then((res: ApiResponse<Task>) => {
        if (res.success && res.data) {
          setTask(res.data)
          return api.get<User>(`/users/${res.data.requesterId}`)
        }
      })
      .then((res) => {
        if (res && res.success && res.data) {
          setRequester(res.data)
        }
      })
      .finally(() => setLoading(false))
  }, [id])

  const handleAccept = async () => {
    if (!task || !id) return
    setAccepting(true)
    try {
      const res = await api.post<Order>('/orders', {
        type: 'task_accept',
        taskId: Number(id),
      })
      if (res.success) {
        navigate('/orders')
      }
    } finally {
      setAccepting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-amber-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!task) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center justify-center py-20">
        <p className="text-gray-400 text-lg mb-4">任务不存在</p>
        <button onClick={() => navigate('/tasks')} className="btn-outline">返回任务大厅</button>
      </div>
    )
  }

  const isRequester = user?.id === task.requesterId

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-500 hover:text-charcoal mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div className="glass-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${urgencyConfig[task.urgency].classes}`}>
                  {urgencyConfig[task.urgency].label}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig[task.status].classes}`}>
                  {statusConfig[task.status].label}
                </span>
              </div>

              <h1 className="font-serif text-2xl font-bold text-charcoal mb-4">{task.title}</h1>

              {task.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {task.tags.map((tag) => (
                    <span key={tag} className="tag">{tag}</span>
                  ))}
                </div>
              )}

              <div className="prose prose-sm max-w-none text-gray-600 mb-8 whitespace-pre-wrap">
                {task.description}
              </div>

              <div className="flex flex-wrap gap-6 pt-6 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <Hourglass className="w-5 h-5 text-amber-primary" />
                  <span className="text-charcoal font-semibold">{task.budget}</span>
                  <span className="text-gray-500">时间币</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-primary" />
                  <span className="text-gray-600">{task.deadline}</span>
                </div>
                <span className="tag-emerald">{task.category}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-8 lg:self-start">
            {requester && (
              <div className="glass-card p-6">
                <div className="flex items-center gap-4 mb-4">
                  <img
                    src={requester.avatar}
                    alt={requester.username}
                    className="w-16 h-16 rounded-full object-cover bg-amber-50"
                  />
                  <div>
                    <h3 className="font-semibold text-charcoal">{requester.username}</h3>
                    {requester.bio && (
                      <p className="text-sm text-gray-500 line-clamp-2 mt-1">{requester.bio}</p>
                    )}
                  </div>
                </div>
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">信誉评分</span>
                    <span className="flex items-center gap-1 text-amber-primary font-medium">
                      <Star className="w-4 h-4 fill-amber-primary" />
                      {requester.reputationScore}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">已完成订单</span>
                    <span className="flex items-center gap-1 text-emerald-primary font-medium">
                      <CheckCircle className="w-4 h-4" />
                      {requester.completedOrders}
                    </span>
                  </div>
                  {requester.location && (
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <MapPin className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">{requester.location}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="glass-card p-6">
              {isRequester ? (
                <div className="text-center py-4">
                  <p className="text-gray-500 mb-2">这是你发布的任务</p>
                </div>
              ) : task.status === 'open' ? (
                <button
                  onClick={handleAccept}
                  disabled={accepting}
                  className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {accepting ? '接单中...' : '接单'}
                </button>
              ) : task.status === 'in_progress' ? (
                <button disabled className="w-full bg-blue-100 text-blue-500 font-medium py-2.5 rounded-full cursor-not-allowed">
                  已有人接单
                </button>
              ) : (
                <button disabled className="w-full bg-gray-100 text-gray-500 font-medium py-2.5 rounded-full cursor-not-allowed">
                  任务已完成
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
