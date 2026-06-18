import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Hourglass } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { login, error, setError } = useAuthStore()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const success = await login(email, password)
    setLoading(false)
    if (success) {
      navigate('/')
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-cream">
      <div className="flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-amber-primary to-amber-dark p-8 md:rounded-r-[3rem] min-h-[220px] md:min-h-0">
        <Hourglass className="w-16 h-16 text-white animate-float mb-6" />
        <h1 className="text-4xl font-serif font-bold text-white mb-3">时间银行</h1>
        <p className="text-amber-100 text-lg text-center max-w-xs">用时间交换技能，让每一刻都有价值</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="glass-card p-8 w-full max-w-md animate-fade-in">
          <h2 className="text-2xl font-serif font-bold text-charcoal mb-6 text-center">欢迎回来</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="email"
                placeholder="邮箱"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null) }}
                className="input-field"
                required
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="密码"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
                className="input-field"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? '登录中...' : '登录'}
            </button>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            还没有账号？<Link to="/register" className="text-amber-primary hover:underline">立即注册</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
