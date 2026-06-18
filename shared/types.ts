export interface User {
  id: number
  username: string
  email: string
  passwordHash: string
  avatar: string
  bio: string
  location: string
  latitude: number
  longitude: number
  tags: string[]
  skills: string[]
  isVerified: boolean
  reputationScore: number
  timeBalance: number
  completedOrders: number
  rating: number
  createdAt: string
}

export type SafeUser = Omit<User, 'passwordHash'>

export interface Skill {
  id: number
  title: string
  description: string
  category: string
  tags: string[]
  hourlyRate: number
  serviceMode: 'online' | 'offline' | 'both'
  availableTime: string
  providerId: number
  provider?: SafeUser
  rating: number
  reviewCount: number
  createdAt: string
}

export interface Task {
  id: number
  title: string
  description: string
  category: string
  tags: string[]
  budget: number
  deadline: string
  urgency: 'low' | 'medium' | 'high'
  requesterId: number
  requester?: SafeUser
  status: 'open' | 'in_progress' | 'completed' | 'closed'
  createdAt: string
}

export type OrderType = 'skill_purchase' | 'task_accept'
export type OrderStatus =
  | 'pending'
  | 'in_progress'
  | 'completed_pending'
  | 'completed'
  | 'cancelled'

export interface Order {
  id: number
  type: OrderType
  skillId?: number
  taskId?: number
  requesterId: number
  providerId: number
  totalAmount: number
  amount: number
  status: OrderStatus
  statusHistory: { status: OrderStatus; timestamp: string }[]
  note: string
  skill?: Skill
  task?: Task
  createdAt: string
  updatedAt: string
}

export interface Review {
  id: number
  orderId: number
  reviewerId: number
  revieweeId: number
  rating: number
  comment: string
  content: string
  tags: string[]
  reviewer?: SafeUser
  reviewee?: SafeUser
  createdAt: string
}

export interface MatchRecommendation {
  id: string
  type: 'skill_for_task' | 'task_for_skill'
  matchScore: number
  matchReasons: string[]
  distanceKm: number
  skill?: Skill
  task?: Task
}

export type TransactionType = 'income' | 'expense' | 'frozen' | 'refund'

export interface Transaction {
  id: number
  userId: number
  type: TransactionType
  amount: number
  balanceAfter: number
  description: string
  orderId?: number
  createdAt: string
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  message?: string
  pagination?: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}
