import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Heart,
  Wrench,
  Target,
  MapPin,
  Hourglass,
  Star,
  Sparkles,
  Users,
  ChevronLeft,
  ChevronRight,
  Filter,
  AlertTriangle,
  Zap,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { MatchRecommendation, Skill, Task } from '../../shared/types'

type TabType = 'all' | 'skill_for_task' | 'task_for_skill' | 'nearby'

const TABS: { key: TabType; label: string; icon: typeof Heart }[] = [
  { key: 'all', label: '全部推荐', icon: Sparkles },
  { key: 'skill_for_task', label: '为我的任务找技能', icon: Wrench },
  { key: 'task_for_skill', label: '为我的技能找任务', icon: Target },
  { key: 'nearby', label: '附近用户', icon: Users },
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

function SkeletonCard() {
  return (
    <div className="glass-card p-5 animate-pulse">
      <div className="flex items-center justify-between mb-3">
        <div className="h-4 w-20 bg-gray-200 rounded-full" />
        <div className="h-6 w-12 bg-gray-200 rounded-full" />
      </div>
      <div className="h-5 w-3/4 bg-gray-200 rounded mb-2" />
      <div className="h-4 w-full bg-gray-100 rounded mb-3" />
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-16 bg-gray-100 rounded-full" />
        <div className="h-5 w-16 bg-gray-100 rounded-full" />
      </div>
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gray-200 rounded-full" />
          <div className="h-4 w-16 bg-gray-100 rounded" />
        </div>
        <div className="h-4 w-12 bg-gray-100 rounded" />
      </div>
    </div>
  )
}

interface NearbyItem {
  type: 'skill' | 'task'
  data: Skill | Task
  distance: number
}

export default function SmartMatch() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const [activeTab, setActiveTab] = useState<TabType>('all')
  const [matches, setMatches] = useState<MatchRecommendation[]>([])
  const [nearbyItems, setNearbyItems] = useState<NearbyItem[]>([])
  const [loading, setLoading] = useState(true)
  const [minMatchScore, setMinMatchScore] = useState(0)
  const [maxDistance, setMaxDistance] = useState(1000)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      if (activeTab === 'nearby') {
        const res = await api.get<NearbyItem[]>('/match/nearby')
        if (res.success && res.data) {
          setNearbyItems(Array.isArray(res.data) ? res.data : [])
        }
      } else {
        const res = await api.get<MatchRecommendation[]>('/match/recommend')
        if (res.success && res.data) {
          setMatches(Array.isArray(res.data) ? res.data : [])
        }
      }
    } finally {
      setLoading(false)
    }
  }, [activeTab])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredMatches = matches.filter((m) => {
    if (activeTab === 'skill_for_task' && m.type !== 'skill_for_task') return false
    if (activeTab === 'task_for_skill' && m.type !== 'task_for_skill') return false
    if (m.matchScore * 100 < minMatchScore) return false
    if (m.distanceKm > maxDistance) return false
    return true
  })

  const filteredNearby = nearbyItems.filter((n) => n.distance <= maxDistance)

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl font-bold text-charcoal flex items-center gap-2">
              <Sparkles className="w-7 h-7 text-amber-primary" />
              智能匹配
            </h1>
            <p className="text-gray-500 mt-1">基于你的技能标签和地理位置，为你推荐最合适的合作机会</p>
          </div>
        </div>

        <div className="glass-card p-4 mb-6">
          <div className="flex flex-wrap items-center gap-3">
            {TABS.map((tab) => {
              const TabIcon = tab.icon
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    activeTab === tab.key
                      ? 'bg-amber-primary text-white shadow-md'
                      : 'bg-white/70 text-gray-600 hover:bg-white'
                  }`}
                >
                  <TabIcon size={16} />
                  {tab.label}
                </button>
              )
            })}

            <div className="flex-1" />

            <div className="flex items-center gap-2">
              <Filter size={16} className="text-gray-400" />
              <span className="text-sm text-gray-500">匹配度 ≥</span>
              <select
                value={minMatchScore}
                onChange={(e) => setMinMatchScore(Number(e.target.value))}
                className="input-field w-auto py-1.5 px-3 text-sm min-w-[80px]"
              >
                <option value={0}>0%</option>
                <option value={30}>30%</option>
                <option value={50}>50%</option>
                <option value={70}>70%</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-gray-400" />
              <span className="text-sm text-gray-500">距离 ≤</span>
              <select
                value={maxDistance}
                onChange={(e) => setMaxDistance(Number(e.target.value))}
                className="input-field w-auto py-1.5 px-3 text-sm min-w-[100px]"
              >
                <option value={5}>5 km</option>
                <option value={20}>20 km</option>
                <option value={100}>100 km</option>
                <option value={500}>500 km</option>
                <option value={1000}>不限</option>
              </select>
            </div>
          </div>
        </div>

        {activeTab !== 'nearby' && (
          <div className="glass-card p-4 mb-6 bg-gradient-to-r from-amber-50 to-emerald-50 border-amber-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm text-gray-600">
                <p className="font-medium text-charcoal mb-1">匹配算法说明</p>
                <p>
                  匹配度 = 标签相似度 × 50% + 地理位置距离 × 30% + 用户信誉分 × 20%。
                  完善你的技能标签和地理位置可以获得更精准的推荐。
                </p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <SkeletonCard key={n} />
            ))}
          </div>
        ) : activeTab === 'nearby' ? (
          filteredNearby.length === 0 ? (
            <div className="glass-card p-16 text-center">
              <MapPin className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-400 text-lg">附近暂无匹配的技能或任务</p>
              <p className="text-gray-400 text-sm mt-1">尝试扩大搜索距离范围</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredNearby.map((item, idx) => {
                const isSkill = item.type === 'skill'
                const data = item.data as Skill & Task
                return (
                  <Link
                    key={`${item.type}-${data.id}`}
                    to={isSkill ? `/skills/${data.id}` : `/tasks/${data.id}`}
                    className={`glass-card p-5 hover:-translate-y-1 hover:shadow-xl transition-all duration-200 animate-slide-up stagger-${
                      (idx % 5) + 1
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isSkill ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-dark">
                            <Wrench size={12} /> 技能
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-dark">
                            <Target size={12} /> 任务
                          </span>
                        )}
                        <span className="tag text-xs px-2 py-0.5">{data.category}</span>
                      </div>
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <MapPin size={12} className="text-emerald-primary" />
                        {item.distance < 1
                          ? `${(item.distance * 1000).toFixed(0)} m`
                          : `${item.distance.toFixed(1)} km`}
                      </span>
                    </div>

                    <h3 className="font-semibold text-charcoal mb-2 line-clamp-1">{data.title}</h3>
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{data.description}</p>

                    {data.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {data.tags.slice(0, 3).map((tag: string) => (
                          <span key={tag} className="tag-emerald text-xs px-2 py-0.5">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <span className="flex items-center gap-1.5">
                        <Hourglass
                          size={16}
                          className={isSkill ? 'text-amber-primary' : 'text-emerald-primary'}
                        />
                        <span
                          className={`font-semibold ${
                            isSkill ? 'text-amber-primary' : 'text-emerald-primary'
                          }`}
                        >
                          {isSkill ? `${(data as Skill).hourlyRate}/时` : `${data.budget}`}
                        </span>
                        <span className="text-gray-400 text-xs">时间币</span>
                      </span>
                      {isSkill && (
                        <div className="flex items-center gap-1">
                          <StarRating rating={(data as Skill).rating || 0} />
                          <span className="text-xs text-gray-400">
                            ({(data as Skill).reviewCount || 0})
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          )
        ) : filteredMatches.length === 0 ? (
          <div className="glass-card p-16 text-center">
            <Sparkles className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-400 text-lg">暂无匹配推荐</p>
            <p className="text-gray-400 text-sm mt-1">
              发布技能或任务，完善个人资料以获得更多推荐
            </p>
            <div className="flex gap-3 justify-center mt-6">
              <Link to="/skills/new" className="btn-primary text-sm">
                发布技能
              </Link>
              <Link to="/tasks/new" className="btn-secondary text-sm">
                发布任务
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMatches.map((match, idx) => {
              const item = match.skill || match.task
              if (!item) return null
              const isSkillMatch = match.type === 'skill_for_task'

              return (
                <Link
                  key={match.id}
                  to={isSkillMatch ? `/skills/${item.id}` : `/tasks/${item.id}`}
                  className={`glass-card p-5 hover:-translate-y-1 hover:shadow-xl transition-all duration-200 animate-slide-up stagger-${
                    (idx % 5) + 1
                  } relative overflow-hidden`}
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-amber-primary/10 to-transparent" />

                  <div className="relative flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {isSkillMatch ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-dark">
                          <Wrench size={12} /> 技能匹配
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-dark">
                          <Target size={12} /> 任务匹配
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="relative inline-flex items-center justify-center px-3 py-1 rounded-full bg-gradient-to-r from-amber-primary to-amber-light text-white text-sm font-bold shadow-md">
                        {Math.round(match.matchScore * 100)}%
                      </span>
                      <span className="absolute inset-0 rounded-full bg-amber-primary animate-ping opacity-20" />
                    </div>
                  </div>

                  <div className="relative">
                    <h3 className="font-semibold text-charcoal mb-2 line-clamp-1">{item.title}</h3>
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{item.description}</p>
                  </div>

                  {match.matchReasons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {match.matchReasons.slice(0, 3).map((reason) => (
                        <span
                          key={reason}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-50 text-emerald-dark"
                        >
                          <Zap size={10} />
                          {reason}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-3">
                    <MapPin size={12} />
                    <span>
                      {match.distanceKm < 1
                        ? `${(match.distanceKm * 1000).toFixed(0)} m`
                        : `${match.distanceKm.toFixed(1)} km`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <span className="flex items-center gap-1.5">
                      <Hourglass
                        size={16}
                        className={isSkillMatch ? 'text-amber-primary' : 'text-emerald-primary'}
                      />
                      <span
                        className={`font-semibold ${
                          isSkillMatch ? 'text-amber-primary' : 'text-emerald-primary'
                        }`}
                      >
                        {isSkillMatch
                          ? `${(match.skill as Skill).hourlyRate}/时`
                          : `${(match.task as Task).budget}`}
                      </span>
                      <span className="text-gray-400 text-xs">时间币</span>
                    </span>
                    {isSkillMatch && match.skill && (
                      <div className="flex items-center gap-1">
                        <StarRating rating={match.skill.rating || 0} />
                        <span className="text-xs text-gray-400">
                          ({match.skill.reviewCount || 0})
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
