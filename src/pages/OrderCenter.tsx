import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Hourglass, Wrench, Target, CheckCircle, Play, Eye } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Order, OrderStatus, ApiResponse } from '../../shared/types'

type TabKey = 'all' | OrderStatus

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待确认' },
  { key: 'in_progress', label: '进行中' },
  { key: 'completed_pending', label: '待评价' },
  { key: 'completed', label: '已完成' },
]

const STATUS_CONFIG: Record<OrderStatus, { label: string; classes: string }> = {
  pending: { label: '待确认', classes: 'bg-amber-50 text-amber-600' },
  in_progress: { label: '进行中', classes: 'bg-blue-50 text-blue-600' },
  completed_pending: { label: '待评价', classes: 'bg-emerald-50 text-emerald-600' },
  completed: { label: '已完成', classes: 'bg-green-50 text-green-700' },
  cancelled: { label: '已取消', classes: 'bg-gray-100 text-gray-500' },
}

const TYPE_CONFIG = {
  skill_purchase: { label: '技能购买', icon: Wrench, classes: 'bg-amber-50 text-amber-primary' },
  task_accept: { label: '任务接单', icon: Target, classes: 'bg-emerald-50 text-emerald-primary' },
}

interface OrderWithUsers extends Order {
  requester?: { id: number; username: string; avatar: string }
  provider?: { id: number; username: string; avatar: string }
  skillTitle?: string
  taskTitle?: string
}

export default function OrderCenter() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const [activeTab, setActiveTab] = useState<TabKey>('all')
  const [orders, setOrders] = useState<OrderWithUsers[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<number | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    const statusParam = activeTab === 'all' ? '' : `&status=${activeTab}`
    const res = await api.get<OrderWithUsers[]>(`/orders?pageSize=50${statusParam}`)
    if (res.success && res.data) {
      setOrders(Array.isArray(res.data) ? res.data : [])
    }
    setLoading(false)
  }, [activeTab])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const handleStatusUpdate = async (orderId: number, newStatus: OrderStatus) => {
    setUpdating(orderId)
    try {
      const res = await api.put(`/orders/${orderId}/status`, { status: newStatus })
      if (res.success) {
        fetchOrders()
      }
    } finally {
      setUpdating(null)
    }
  }

  const getAction = (order: OrderWithUsers) => {
    const isProvider = user?.id === order.providerId
    const isRequester = user?.id === order.requesterId

    if (order.status === 'pending' && isProvider) {
      return (
        <button
          onClick={(e) => { e.stopPropagation(); handleStatusUpdate(order.id, 'in_progress') }}
          disabled={updating === order.id}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-amber-primary text-white hover:bg-amber-dark transition disabled:opacity-50"
        >
          <Play size={14} />
          确认开始
        </button>
      )
    }
    if (order.status === 'in_progress' && isProvider) {
      return (
        <button
          onClick={(e) => { e.stopPropagation(); handleStatusUpdate(order.id, 'completed_pending') }}
          disabled={updating === order.id}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-blue-500 text-white hover:bg-blue-600 transition disabled:opacity-50"
        >
          <CheckCircle size={14} />
          提交完成
        </button>
      )
    }
    if (order.status === 'completed_pending' && isRequester) {
      return (
        <button
          onClick={(e) => { e.stopPropagation(); handleStatusUpdate(order.id, 'completed') }}
          disabled={updating === order.id}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-emerald-primary text-white hover:bg-emerald-dark transition disabled:opacity-50"
        >
          <CheckCircle size={14} />
          确认完成
        </button>
      )
    }
    if (order.status === 'completed') {
      return (
        <button
          onClick={(e) => { e.stopPropagation(); navigate(`/orders/${order.id}`) }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
        >
          <Eye size={14} />
          查看详情
        </button>
      )
    }
    return null
  }

  const getCounterParty = (order: OrderWithUsers) => {
    const isProvider = user?.id === order.providerId
    return isProvider ? order.requester : order.provider
  }

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="font-serif text-2xl font-bold text-charcoal mb-6">订单中心</h1>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.key
                  ? 'bg-amber-primary text-white shadow-md'
                  : 'bg-white/70 text-gray-600 hover:bg-white/90'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-card p-5 animate-pulse">
                <div className="flex justify-between mb-3">
                  <div className="h-5 w-20 bg-gray-200 rounded" />
                  <div className="h-5 w-16 bg-gray-200 rounded" />
                </div>
                <div className="h-4 w-1/3 bg-gray-100 rounded mb-2" />
                <div className="h-4 w-1/4 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <Hourglass className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-gray-400">暂无订单</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const typeConfig = TYPE_CONFIG[order.type]
              const statusConfig = STATUS_CONFIG[order.status]
              const TypeIcon = typeConfig.icon
              const counterParty = getCounterParty(order)

              return (
                <div
                  key={order.id}
                  onClick={() => navigate(`/orders/${order.id}`)}
                  className="glass-card p-5 hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${typeConfig.classes}`}>
                        <TypeIcon size={12} />
                        {typeConfig.label}
                      </span>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.classes}`}>
                        {statusConfig.label}
                      </span>
                    </div>
                    {getAction(order)}
                  </div>

                  <h3 className="font-semibold text-charcoal mb-2">
                    {order.type === 'skill_purchase' ? '技能' : '任务'}: {order.skillTitle || order.taskTitle || `#${order.skillId || order.taskId}`}
                  </h3>

                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    {counterParty && (
                      <div className="flex items-center gap-2">
                        <img
                          src={counterParty.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${counterParty.id}`}
                          alt=""
                          className="w-6 h-6 rounded-full object-cover"
                        />
                        <span>{counterParty.username}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Hourglass size={14} className="text-amber-primary" />
                      <span className="text-amber-primary font-semibold">{order.amount}</span>
                    </div>
                    <span>{new Date(order.createdAt).toLocaleDateString('zh-CN')}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
