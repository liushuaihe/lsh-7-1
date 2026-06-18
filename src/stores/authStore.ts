import { create } from 'zustand'
import { api } from '@/lib/api'
import type { User } from '../../shared/types'

type SafeUser = Omit<User, 'passwordHash'>

interface AuthState {
  user: SafeUser | null
  token: string | null
  isAuthenticated: boolean
  error: string | null
  setError: (error: string | null) => void
  login: (email: string, password: string) => Promise<boolean>
  register: (username: string, email: string, password: string) => Promise<boolean>
  logout: () => void
  fetchMe: () => Promise<void>
  updateUser: (data: Partial<SafeUser>) => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: JSON.parse(localStorage.getItem('timebank_user') || 'null'),
  token: localStorage.getItem('timebank_token'),
  isAuthenticated: !!localStorage.getItem('timebank_token'),
  error: null,
  setError: (error) => set({ error }),

  login: async (email, password) => {
    const res = await api.post<{ token: string; user: SafeUser }>('/auth/login', { email, password })
    if (res.success && res.data) {
      localStorage.setItem('timebank_token', res.data.token)
      localStorage.setItem('timebank_user', JSON.stringify(res.data.user))
      set({ token: res.data.token, user: res.data.user, isAuthenticated: true, error: null })
      return true
    }
    set({ error: res.error || res.message || '登录失败' })
    return false
  },

  register: async (username, email, password) => {
    const res = await api.post<{ token: string; user: SafeUser }>('/auth/register', { username, email, password })
    if (res.success && res.data) {
      localStorage.setItem('timebank_token', res.data.token)
      localStorage.setItem('timebank_user', JSON.stringify(res.data.user))
      set({ token: res.data.token, user: res.data.user, isAuthenticated: true, error: null })
      return true
    }
    set({ error: res.error || res.message || '注册失败' })
    return false
  },

  logout: () => {
    api.post('/auth/logout')
    localStorage.removeItem('timebank_token')
    localStorage.removeItem('timebank_user')
    set({ token: null, user: null, isAuthenticated: false })
  },

  fetchMe: async () => {
    const res = await api.get<SafeUser>('/auth/me')
    if (res.success && res.data) {
      localStorage.setItem('timebank_user', JSON.stringify(res.data))
      set({ user: res.data })
    }
  },

  updateUser: (data) => {
    const current = get().user
    if (current) {
      const updated = { ...current, ...data }
      localStorage.setItem('timebank_user', JSON.stringify(updated))
      set({ user: updated })
    }
  },
}))
