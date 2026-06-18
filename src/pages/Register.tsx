import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Hourglass } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'

export default function Register() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [localError, setLocalError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { register, error: apiError, setError } = useAuthStore()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLocalError('')
    setError(null)

    if (!username || !email || !password || !confirmPassword) {
      setLocalError('请填写所有字段')
      return
    }
    if (password !== confirmPassword) {
      setLocalError('两次输入的密码不一致')
      return
    }

    setLoading(true)
    const success = await register(username, email, password)
    setLoading(false)
    if (success) {
      navigate('/')
    }
  }

  const displayError = localError || apiError

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-cream">
      <div className="flex-1 flex flex-col items-center justify-center bg-gradient-to-br from-amber-primary to-amber-dark p-8 md:rounded-r-[3rem] min-h-[220px] md:min-h-0">
        <Hourglass className="w-16 h-16 text-white animate-float mb-6" />
        <h1 className="text-4xl font-serif font-bold text-white mb-3">时间银行</h1>
        <p className="text-amber-100 text-lg text-center max-w-xs">用时间交换技能，让每一刻都有价值</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="glass-card p-8 w-full max-w-md animate-fade-in">
          <h2 className="text-2xl font-serif font-bold text-charcoal mb-6 text-center">创建账号</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <input
                type="text"
                placeholder="用户名"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setLocalError(''); setError(null) }}
                className="input-field"
                required
              />
            </div>
            <div>
              <input
                type="email"
                placeholder="邮箱"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setLocalError(''); setError(null) }}
                className="input-field"
                required
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="密码"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setLocalError(''); setError(null) }}
                className="input-field"
                required
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="确认密码"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setLocalError(''); setError(null) }}
                className="input-field"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? '注册中...' : '注册'}
            </button>
            {displayError && <p className="text-red-500 text-sm text-center">{displayError}</p>}
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            已有账号？<Link to="/login" className="text-amber-primary hover:underline">立即登录</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
