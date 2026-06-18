import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Hourglass,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Award,
  TrendingUp,
  Shield,
  ArrowLeft,
  HelpCircle,
  Lock,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Transaction } from '../../shared/types'

type FilterType = 'all' | 'income' | 'expense' | 'frozen'

function formatDate(date: Date | string) {
  if (typeof date === 'string') date = new Date(date)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getTypeInfo(type: string) {
  switch (type) {
    case 'income':
      return { label: '收入', icon: ArrowDownLeft, color: 'text-emerald-600', bg: 'bg-emerald-50' }
    case 'expense':
      return { label: '支出', icon: ArrowUpRight, color: 'text-amber-primary', bg: 'bg-amber-50' }
    case 'frozen':
      return { label: '冻结', icon: Lock, color: 'text-gray-500', bg: 'bg-gray-100' }
    case 'refund':
      return { label: '退款', icon: ArrowDownLeft, color: 'text-blue-600', bg: 'bg-blue-50' }
    default:
      return { label: type, icon: Clock, color: 'text-gray-600', bg: 'bg-gray-50' }
  }
}

export default function Wallet() {
  const user = useAuthStore((s) => s.user)
  const [filter, setFilter] = useState<FilterType>('all')
  const [loading, setLoading] = useState(true)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [balance, setBalance] = useState(0)
  const [frozenBalance, setFrozenBalance] = useState(0)

  const fetchWallet = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ balance: number; frozenBalance: number; transactions: Transaction[] }>(
        '/wallet',
      )
      if (res.success && res.data) {
        setBalance(res.data.balance ?? 0)
        setFrozenBalance(res.data.frozenBalance ?? 0)
        setTransactions(Array.isArray(res.data.transactions) ? res.data.transactions : [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchWallet()
  }, [fetchWallet])

  const filteredTxns = transactions.filter((t) => {
    if (filter === 'all') return true
    return t.type === filter
  })

  const totalIncome = transactions
    .filter((t) => t.type === 'income' || t.type === 'refund')
    .reduce((sum, t) => sum + t.amount, 0)
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)

  return (
    <div className="min-h-screen bg-cream py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/profile"
            className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-gray-600 hover:bg-white transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-serif text-2xl font-bold text-charcoal">我的钱包</h1>
        </div>

        <div className="glass-card p-6 sm:p-8 mb-6 bg-gradient-to-br from-amber-primary via-amber-primary to-amber-dark text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

          <div className="relative">
            <div className="flex items-center justify-between mb-1">
              <span className="text-amber-100 text-sm">可用时间币余额</span>
              <Shield className="w-5 h-5 text-amber-100" />
            </div>
            <div className="flex items-baseline gap-2 mb-4">
              <Hourglass className="w-10 h-10" />
              <span className="font-serif text-5xl font-bold">{balance}</span>
              <span className="text-amber-100">TIME</span>
            </div>

            {frozenBalance > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-sm mb-4">
                <Lock size={14} />
                <span>冻结中: {frozenBalance} TIME</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/20">
              <div>
                <div className="flex items-center gap-1.5 text-amber-100 text-xs mb-1">
                  <ArrowDownLeft size={12} />
                  累计收入
                </div>
                <div className="text-2xl font-bold">+{totalIncome}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-amber-100 text-xs mb-1">
                  <ArrowUpRight size={12} />
                  累计支出
                </div>
                <div className="text-2xl font-bold">-{totalExpense}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Award className="w-6 h-6 text-emerald-primary" />
            </div>
            <div>
              <div className="text-sm text-gray-500">信誉分</div>
              <div className="text-xl font-bold text-charcoal">{user?.reputationScore?.toFixed(0) ?? 0}</div>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-sm text-gray-500">完成订单</div>
              <div className="text-xl font-bold text-charcoal">{user?.completedOrders ?? 0}</div>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <div className="text-sm text-gray-500">累计交易</div>
              <div className="text-xl font-bold text-charcoal">{transactions.length}</div>
            </div>
          </div>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between gap-3 flex-wrap">
            <h2 className="font-semibold text-charcoal">交易记录</h2>
            <div className="flex gap-1.5">
              {(['all', 'income', 'expense', 'frozen'] as FilterType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    filter === f
                      ? 'bg-amber-primary text-white'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {f === 'all' ? '全部' : f === 'income' ? '收入' : f === 'expense' ? '支出' : '冻结'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="flex items-center gap-3 animate-pulse">
                  <div className="w-11 h-11 rounded-xl bg-gray-200" />
                  <div className="flex-1">
                    <div className="h-4 w-32 bg-gray-200 rounded mb-1" />
                    <div className="h-3 w-24 bg-gray-100 rounded" />
                  </div>
                  <div className="h-5 w-16 bg-gray-200 rounded" />
                </div>
              ))}
            </div>
          ) : filteredTxns.length === 0 ? (
            <div className="p-16 text-center">
              <Clock className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-400">暂无交易记录</p>
              <p className="text-gray-400 text-sm mt-1">完成第一笔交易后，记录会显示在这里</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredTxns.map((txn, idx) => {
                const typeInfo = getTypeInfo(txn.type)
                const TypeIcon = typeInfo.icon
                const isPositive = txn.type === 'income' || txn.type === 'refund'
                return (
                  <div
                    key={txn.id}
                    className={`p-4 sm:p-5 flex items-center gap-4 hover:bg-gray-50/50 transition-colors animate-slide-up stagger-${
                      (idx % 5) + 1
                    }`}
                  >
                    <div className={`w-11 h-11 rounded-xl ${typeInfo.bg} flex items-center justify-center flex-shrink-0`}>
                      <TypeIcon className={`w-5 h-5 ${typeInfo.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-charcoal">{txn.description}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${typeInfo.bg} ${typeInfo.color}`}>
                          {typeInfo.label}
                        </span>
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span>{formatDate(txn.createdAt)}</span>
                        {txn.orderId && <span>订单 #{txn.orderId}</span>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className={`font-bold text-lg ${isPositive ? 'text-emerald-600' : txn.type === 'frozen' ? 'text-gray-500' : 'text-amber-primary'}`}>
                        {isPositive ? '+' : '-'}
                        {txn.amount}
                      </div>
                      <div className="text-xs text-gray-400">TIME</div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="glass-card p-5 mt-6 bg-gradient-to-r from-emerald-50 to-amber-50">
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-amber-primary flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-600">
              <p className="font-medium text-charcoal mb-1">关于时间币</p>
              <p>
                时间币是平台的唯一结算媒介。每完成 1 小时的技能服务可获得相应的时间币收入，发布任务则需支付时间币。
                交易完成前，金额会被冻结以保障双方权益。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
