import { useState, useEffect, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Hourglass, Calendar, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import type { Task, ApiResponse } from '../../shared/types'

const CATEGORIES = ['全部', '技术', '设计', '教育', '生活', '其他']
const URGENCY_OPTIONS = [
  { label: '全部', value: '' },
  { label: '紧急', value: 'high' },
  { label: '一般', value: 'medium' },
  { label: '不急', value: 'low' },
]
const STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '待接单', value: 'open' },
  { label: '已接单', value: 'taken' },
  { label: '已完成', value: 'completed' },
]

const urgencyConfig: Record<string, { label: string; classes: string }> = {
  high: { label: '紧急', classes: 'bg-red-50 text-red-600' },
  medium: { label: '一般', classes: 'bg-amber-50 text-amber-600' },
  low: { label: '不急', classes: 'bg-emerald-50 text-emerald-600' },
}

const statusConfig: Record<string, { label: string; classes: string }> = {
  open: { label: '待接单', classes: 'bg-green-50 text-green-600' },
  taken: { label: '已接单', classes: 'bg-blue-50 text-blue-600' },
  completed: { label: '已完成', classes: 'bg-gray-100 text-gray-500' },
}

export default function TaskHall() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(1)

  const category = searchParams.get('category') || '全部'
  const urgency = searchParams.get('urgency') || ''
  const status = searchParams.get('status') || ''
  const search = searchParams.get('search') || ''
  const page = Number(searchParams.get('page')) || 1

  const updateFilter = useCallback((key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value) {
        next.set(key, value)
      } else {
        next.delete(key)
      }
      if (key !== 'page') next.delete('page')
      return next
    })
  }, [setSearchParams])

  useEffect(() => {
    const params = new URLSearchParams()
    if (category && category !== '全部') params.set('category', category)
    if (urgency) params.set('urgency', urgency)
    if (status) params.set('status', status)
    if (search) params.set('search', search)
    params.set('page', String(page))
    params.set('pageSize', '12')

    setLoading(true)
    api.get<Task[]>(`/tasks?${params.toString()}`)
      .then((res: ApiResponse<Task[]>) => {
        if (res.success && res.data) {
          setTasks(res.data)
          if (res.pagination) setTotalPages(res.pagination.totalPages)
        }
      })
      .finally(() => setLoading(false))
  }, [category, urgency, status, search, page])

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-serif text-3xl font-bold text-charcoal">任务大厅</h1>
          <Link to="/tasks/new" className="btn-secondary">发布任务</Link>
        </div>

        <div className="glass-card p-4 mb-8">
          <div className="flex flex-wrap gap-4 items-center">
            <select
              value={category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="input-field w-auto min-w-[120px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c === '全部' ? '全部分类' : c}</option>
              ))}
            </select>

            <div className="flex gap-2">
              {URGENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => updateFilter('urgency', opt.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    urgency === opt.value
                      ? 'bg-amber-primary text-white'
                      : 'bg-white/60 text-gray-600 hover:bg-white/80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => updateFilter('status', opt.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    status === opt.value
                      ? 'bg-amber-primary text-white'
                      : 'bg-white/60 text-gray-600 hover:bg-white/80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索任务..."
                value={search}
                onChange={(e) => updateFilter('search', e.target.value)}
                className="input-field pl-10"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-amber-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tasks.length === 0 ? (
          <div className="glass-card p-16 text-center">
            <Hourglass className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-400 text-lg">暂无任务</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  to={`/tasks/${task.id}`}
                  className="glass-card p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${urgencyConfig[task.urgency].classes}`}>
                      {urgencyConfig[task.urgency].label}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig[task.status].classes}`}>
                      {statusConfig[task.status].label}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-charcoal mb-2">{task.title}</h3>

                  <p className="text-gray-500 text-sm line-clamp-2 mb-3">{task.description}</p>

                  {task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {task.tags.map((tag) => (
                        <span key={tag} className="tag text-xs">{tag}</span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                    <span className="flex items-center gap-1">
                      <Hourglass className="w-3.5 h-3.5" />
                      {task.budget} 时间币
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {task.deadline}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                    <div className="w-7 h-7 rounded-full bg-amber-100 flex items-center justify-center text-amber-dark text-xs font-medium">
                      {task.requesterId}
                    </div>
                    <span className="text-sm text-gray-500">用户 {task.requesterId}</span>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-10">
                <button
                  onClick={() => updateFilter('page', String(page - 1))}
                  disabled={page <= 1}
                  className="p-2 rounded-full hover:bg-white/60 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => updateFilter('page', String(p))}
                    className={`w-9 h-9 rounded-full text-sm font-medium transition-colors ${
                      p === page
                        ? 'bg-amber-primary text-white'
                        : 'hover:bg-white/60 text-gray-600'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => updateFilter('page', String(page + 1))}
                  disabled={page >= totalPages}
                  className="p-2 rounded-full hover:bg-white/60 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
