import type { ApiResponse } from '../../shared/types'

const BASE = '/api'

function getToken(): string | null {
  return localStorage.getItem('timebank_token')
}

async function request<T>(method: string, path: string, body?: unknown): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data: ApiResponse<T> = await res.json()

  if (res.status === 401) {
    localStorage.removeItem('timebank_token')
    localStorage.removeItem('timebank_user')
    window.location.href = '/login'
  }

  return data
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
}
