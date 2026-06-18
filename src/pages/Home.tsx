import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Clock,
  Zap,
  Bell,
  Wrench,
  Target,
  Hourglass,
  Star,
  MapPin,
  ArrowRight,
  Heart,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Skill, Task, MatchRecommendation, Order } from '../../shared/types'

function SkeletonCard() {
  return <div className="glass-card p-5 animate-pulse"><div className="h-4 bg-gray-200 rounded w-3/4 mb-3" /><div className="h-3 bg-gray-200 rounded w-1/2 mb-2" /><div className="h-3 bg-gray-200 rounded w-2/3" /></div>
}

function SkeletonRow() {
  return <div className="glass-card p-4 animate-pulse flex gap-3"><div className="w-10 h-10 bg-gray-200 rounded-full" /><div className="flex-1"><div className="h-4 bg-gray-200 rounded w-1/2 mb-2" /><div className="h-3 bg-gray-200 rounded w-3/4" /></div></div>
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (value === 0) return
    let start = 0
    const duration = 800
    const step = Math.ceil(value / (duration / 16))
    const timer = setInterval(() => {
      start += step
      if (start >= value) {
        setDisplay(value)
        clearInterval(timer)
      } else {
        setDisplay(start)
      }
    }, 16)
    return () => clearInterval(timer)
  }, [value])

  return <>{display.toLocaleString()}</>
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3 h-3 ${i <= Math.round(rating) ? 'text-amber-primary fill-amber-primary' : 'text-gray-300'}`}
        />
      ))}
    </div>
  )
}

function UrgencyBadge({ urgency }: { urgency: Task['urgency'] }) {
  const styles = {
    high: 'bg-red-100 text-red-700',
    medium: 'bg-amber-100 text-amber-dark',
    low: 'bg-emerald-100 text-emerald-primary',
  }
  const labels = { high: '紧急', medium: '中等', low: '普通' }
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[urgency]}`}>{labels[urgency]}</span>
}

function StatusBadge({ status }: { status: Task['status'] }) {
  const styles = {
    open: 'bg-emerald-100 text-emerald-primary',
    taken: 'bg-amber-100 text-amber-dark',
    completed: 'bg-gray-100 text-gray-600',
  }
  const labels = { open: '开放', taken: '已接', completed: '已完成' }
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>{labels[status]}</span>
}

export default function Home() {
  const { isAuthenticated } = useAuthStore()

  const [skills, setSkills] = useState<Skill[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [matches, setMatches] = useState<MatchRecommendation[]>([])
  const [completedHours, setCompletedHours] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      const [skillsRes, tasksRes, ordersRes] = await Promise.all([
        api.get<Skill[]>('/skills?pageSize=6'),
        api.get<Task[]>('/tasks?pageSize=4'),
        api.get<Order[]>('/orders?status=completed'),
      ])

      if (skillsRes.data) setSkills(Array.isArray(skillsRes.data) ? skillsRes.data : [])
      if (tasksRes.data) setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : [])
      if (ordersRes.data && Array.isArray(ordersRes.data)) {
        const total = ordersRes.data.reduce((sum, o) => sum + o.amount, 0)
        setCompletedHours(total)
      }

      setLoading(false)
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return
    api.get<MatchRecommendation[]>('/match/recommend').then((res) => {
      if (res.data) setMatches(Array.isArray(res.data) ? res.data : [])
    })
  }, [isAuthenticated])

  const stats = [
    { icon: Users, label: '平台用户', value: skills.length * 2 + 128, color: 'text-amber-primary' },
    { icon: Clock, label: '累计交易时长', value: completedHours, suffix: 'h', color: 'text-emerald-primary' },
    { icon: Zap, label: '活跃技能', value: skills.length, color: 'text-amber-primary' },
    { icon: Bell, label: '今日新任务', value: tasks.length, color: 'text-emerald-primary' },
  ]

  return (
    <div className="min-h-screen bg-cream">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-primary via-amber-light to-emerald-primary opacity-90" />
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-80 h-80 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 text-center animate-fade-in">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-white mb-4 leading-tight">
            用时间交换技能，让价值公平流转
          </h1>
          <p className="text-lg sm:text-xl text-white/85 mb-10 max-w-2xl mx-auto font-light">
            时间银行 — 以时间为度量，以信任为纽带
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/skills" className="btn-primary bg-white text-amber-primary hover:bg-white/90 text-lg px-8 py-3 flex items-center gap-2">
              浏览技能 <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/skills/new" className="btn-secondary bg-white/15 border border-white/30 text-white hover:bg-white/25 text-lg px-8 py-3 flex items-center gap-2">
              发布服务 <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={stat.label} className={`glass-card p-5 text-center animate-slide-up stagger-${i + 1}`}>
              <stat.icon className={`w-7 h-7 mx-auto mb-2 ${stat.color}`} />
              <div className="text-2xl sm:text-3xl font-bold text-charcoal">
                {loading ? (
                  <span className="inline-block w-16 h-8 bg-gray-200 rounded animate-pulse" />
                ) : (
                  <>
                    <AnimatedNumber value={stat.value} />
                    {stat.suffix && <span className="text-base font-normal text-gray-500 ml-0.5">{stat.suffix}</span>}
                  </>
                )}
              </div>
              <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {isAuthenticated && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-amber-primary" />
              <h2 className="text-xl font-serif font-bold text-charcoal">智能推荐</h2>
            </div>
            <Link to="/match" className="text-sm text-amber-primary hover:underline flex items-center gap-1">
              查看全部 <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <div className="flex gap-4 overflow-hidden">
              {[1, 2, 3].map((n) => <SkeletonCard key={n} />)}
            </div>
          ) : matches.length === 0 ? (
            <div className="glass-card p-8 text-center text-gray-400">
              <Heart className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>暂无匹配推荐，完善个人技能后即可获得智能推荐</p>
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory">
              {matches.map((match, i) => {
                const item = match.skill || match.task
                if (!item) return null
                return (
                  <Link
                    key={match.id}
                    to={match.type === 'skill_for_task' ? `/skills/${item.id}` : `/tasks/${item.id}`}
                    className={`glass-card p-5 min-w-[280px] max-w-[300px] snap-start shrink-0 hover:-translate-y-1 transition-all duration-200 animate-slide-up stagger-${(i % 5) + 1}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {match.type === 'skill_for_task' ? (
                          <Wrench className="w-4 h-4 text-amber-primary" />
                        ) : (
                          <Target className="w-4 h-4 text-emerald-primary" />
                        )}
                        <span className="text-xs text-gray-500">
                          {match.type === 'skill_for_task' ? '技能匹配' : '任务匹配'}
                        </span>
                      </div>
                      <span className="relative flex items-center justify-center px-2.5 py-1 rounded-full bg-amber-primary text-white text-sm font-bold">
                        {Math.round(match.matchScore * 100)}%
                        <span className="absolute inset-0 rounded-full bg-amber-primary animate-ping opacity-30" />
                      </span>
                    </div>
                    <h3 className="font-semibold text-charcoal mb-2 line-clamp-1">{item.title}</h3>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {match.matchReasons.slice(0, 3).map((reason) => (
                        <span key={reason} className="tag text-xs">{reason}</span>
                      ))}
                    </div>
                    {match.distanceKm > 0 && (
                      <div className="flex items-center gap-1 text-xs text-gray-400">
                        <MapPin className="w-3 h-3" />
                        {match.distanceKm.toFixed(1)} km
                      </div>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-primary" />
            <h2 className="text-xl font-serif font-bold text-charcoal">热门技能</h2>
          </div>
          <Link to="/skills" className="text-sm text-amber-primary hover:underline flex items-center gap-1">
            查看全部 <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => <SkeletonCard key={n} />)}
          </div>
        ) : skills.length === 0 ? (
          <div className="glass-card p-8 text-center text-gray-400">
            <Zap className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p>暂无技能，快来发布第一个技能吧</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {skills.map((skill, i) => (
              <Link
                key={skill.id}
                to={`/skills/${skill.id}`}
                className={`glass-card p-5 hover:-translate-y-1 hover:shadow-xl transition-all duration-200 animate-slide-up stagger-${(i % 5) + 1}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="tag text-xs">{skill.category}</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                    skill.serviceMode === 'online'
                      ? 'bg-blue-50 text-blue-600'
                      : skill.serviceMode === 'offline'
                        ? 'bg-orange-50 text-orange-600'
                        : 'bg-purple-50 text-purple-600'
                  }`}>
                    {skill.serviceMode === 'online' ? '线上' : skill.serviceMode === 'offline' ? '线下' : '线上+线下'}
                  </span>
                </div>
                <h3 className="font-semibold text-charcoal mb-2 line-clamp-1">{skill.title}</h3>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {skill.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="tag-emerald text-xs">{tag}</span>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 mb-3">
                  <Hourglass className="w-4 h-4 text-amber-primary" />
                  <span className="text-amber-primary font-bold">{skill.hourlyRate}</span>
                  <span className="text-gray-400 text-sm">时间币/小时</span>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                  <div className="w-7 h-7 rounded-full bg-amber-primary/10 flex items-center justify-center text-xs font-medium text-amber-primary">
                    {skill.providerId}
                  </div>
                  <span className="text-sm text-gray-600 flex-1">提供者 #{skill.providerId}</span>
                  <RatingStars rating={skill.rating} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 pb-20">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-primary" />
            <h2 className="text-xl font-serif font-bold text-charcoal">最新任务</h2>
          </div>
          <Link to="/tasks" className="text-sm text-emerald-primary hover:underline flex items-center gap-1">
            查看全部 <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((n) => <SkeletonRow key={n} />)}
          </div>
        ) : tasks.length === 0 ? (
          <div className="glass-card p-8 text-center text-gray-400">
            <Bell className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p>暂无任务，快来发布第一个任务吧</p>
          </div>
        ) : (
          <div className="space-y-4">
            {tasks.map((task, i) => (
              <Link
                key={task.id}
                to={`/tasks/${task.id}`}
                className={`glass-card p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 animate-slide-up stagger-${(i % 5) + 1}`}
              >
                <div className="flex items-center gap-2 shrink-0">
                  <UrgencyBadge urgency={task.urgency} />
                  <StatusBadge status={task.status} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-charcoal mb-1 line-clamp-1">{task.title}</h3>
                  <p className="text-sm text-gray-500 line-clamp-1">{task.description}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-sm">
                  <div className="flex items-center gap-1">
                    <Hourglass className="w-4 h-4 text-amber-primary" />
                    <span className="text-amber-primary font-semibold">{task.budget}</span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{task.deadline ? new Date(task.deadline).toLocaleDateString('zh-CN') : '无期限'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full bg-emerald-primary/10 flex items-center justify-center text-xs font-medium text-emerald-primary">
                      {task.requesterId}
                    </div>
                    <span className="text-gray-500">#{task.requesterId}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
