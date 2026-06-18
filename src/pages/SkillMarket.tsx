import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Hourglass, Star, Wifi, MapPin, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import type { Skill, User, ApiResponse } from '../../shared/types'

const CATEGORIES = ['编程开发', '语言学习', '运动健身', '艺术创作', '音乐教学', '心理咨询', '美食烹饪', '设计创意']

const SERVICE_MODE_MAP: Record<string, { label: string; icon: typeof Wifi }> = {
  online: { label: '线上', icon: Wifi },
  offline: { label: '线下', icon: MapPin },
  both: { label: '线上+线下', icon: Wifi },
}

interface SkillWithProvider extends Skill {
  provider?: User
}

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={14}
          className={i <= Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}
        />
      ))}
    </span>
  )
}

function SkeletonCard() {
  return (
    <div className="glass-card rounded-2xl p-5 animate-pulse">
      <div className="h-5 w-16 bg-gray-200 rounded-full mb-3" />
      <div className="h-5 w-3/4 bg-gray-200 rounded mb-2" />
      <div className="h-4 w-full bg-gray-100 rounded mb-1" />
      <div className="h-4 w-2/3 bg-gray-100 rounded mb-3" />
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-12 bg-gray-100 rounded-full" />
        <div className="h-5 w-12 bg-gray-100 rounded-full" />
        <div className="h-5 w-12 bg-gray-100 rounded-full" />
      </div>
      <div className="flex justify-between items-center mb-3">
        <div className="h-4 w-24 bg-gray-100 rounded" />
        <div className="h-4 w-20 bg-gray-100 rounded" />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 bg-gray-200 rounded-full" />
        <div className="h-4 w-16 bg-gray-100 rounded" />
      </div>
    </div>
  )
}

export default function SkillMarket() {
  const navigate = useNavigate()
  const [skills, setSkills] = useState<SkillWithProvider[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('最新')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchSkills = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (category) params.set('category', category)
      if (search) params.set('search', search)
      params.set('page', String(page))
      params.set('pageSize', '12')
      if (sort === '价格') params.set('sort', 'price')
      else if (sort === '评分') params.set('sort', 'rating')

      const res = await api.get<SkillWithProvider[]>(`/skills?${params.toString()}`)
      if (res.success && res.data) {
        setSkills(res.data)
      } else {
        setSkills([])
      }
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages)
      }
    } catch {
      setSkills([])
    } finally {
      setLoading(false)
    }
  }, [category, search, sort, page])

  useEffect(() => {
    fetchSkills()
  }, [fetchSkills])

  useEffect(() => {
    setPage(1)
  }, [category, search, sort])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchSkills()
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <div className="min-h-screen bg-cream">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-serif text-3xl font-bold text-charcoal">技能市场</h1>
          <button className="btn-secondary" onClick={() => navigate('/skills/new')}>
            发布技能
          </button>
        </div>

        <div className="glass-card p-4 mb-8 flex flex-wrap items-center gap-4">
          <select
            className="input-field w-auto min-w-[140px]"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">全部分类</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <form onSubmit={handleSearch} className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                className="input-field pl-10"
                placeholder="搜索技能..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </form>

          <select
            className="input-field w-auto min-w-[120px]"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option>最新</option>
            <option>价格</option>
            <option>评分</option>
          </select>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : skills.length === 0 ? (
          <div className="text-center py-20">
            <Search size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-400 text-lg">暂无技能</p>
            <p className="text-gray-400 text-sm mt-1">换个关键词试试吧</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {skills.map((skill) => {
              const modeInfo = SERVICE_MODE_MAP[skill.serviceMode] || SERVICE_MODE_MAP.online
              const ModeIcon = skill.serviceMode === 'both' ? Wifi : modeInfo.icon
              return (
                <div
                  key={skill.id}
                  className="glass-card rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:border-amber-primary/30 relative"
                  onClick={() => navigate(`/skills/${skill.id}`)}
                >
                  <span className="absolute top-3 left-3 tag text-xs">{skill.category}</span>
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-dark">
                    <ModeIcon size={12} />
                    {modeInfo.label}
                  </span>

                  <div className="mt-10">
                    <h3 className="font-serif text-lg font-semibold text-charcoal mb-2">{skill.title}</h3>
                    <p className="text-gray-500 text-sm line-clamp-2 mb-3">{skill.description}</p>
                  </div>

                  {skill.tags && skill.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {skill.tags.map((tag) => (
                        <span key={tag} className="tag text-xs px-2 py-0.5">{tag}</span>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-between items-center mb-3">
                    <span className="flex items-center gap-1 text-amber-primary font-semibold">
                      <Hourglass size={16} />
                      {skill.hourlyRate}
                      <span className="text-xs text-gray-400 font-normal">时间币/小时</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <StarRating rating={skill.rating} />
                      <span className="text-xs text-gray-400 ml-1">({skill.reviewCount})</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                    <img
                      src={skill.provider?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${skill.providerId}`}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <span className="text-sm text-charcoal">{skill.provider?.username || '服务者'}</span>
                    {skill.provider && (
                      <span className="ml-auto tag-emerald text-xs px-2 py-0.5">
                        {skill.provider.reputationScore} 信用
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-2 mt-10">
            <button
              className="p-2 rounded-lg hover:bg-white/60 transition disabled:opacity-30"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={20} />
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                className={`w-9 h-9 rounded-lg text-sm font-medium transition ${
                  n === page ? 'bg-amber-primary text-white' : 'hover:bg-white/60 text-gray-600'
                }`}
                onClick={() => setPage(n)}
              >
                {n}
              </button>
            ))}
            <button
              className="p-2 rounded-lg hover:bg-white/60 transition disabled:opacity-30"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
