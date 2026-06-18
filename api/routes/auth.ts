import { Router, type Request, type Response } from 'express'
import { db, hashPassword, comparePassword } from '../db.js'
import type { User } from '../../shared/types.js'

const router = Router()

interface AuthRequest extends Request {
  userId?: number
  token?: string
}

function omitPassword(user: User): Omit<User, 'passwordHash'> {
  const { passwordHash: _passwordHash, ...rest } = user
  return rest
}

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password } = req.body

    if (!username || !email || !password) {
      res.status(400).json({
        success: false,
        error: '请填写用户名、邮箱和密码',
      })
      return
    }

    if (db.getUserByEmail(email)) {
      res.status(400).json({
        success: false,
        error: '该邮箱已被注册',
      })
      return
    }

    if (db.getUserByUsername(username)) {
      res.status(400).json({
        success: false,
        error: '该用户名已被使用',
      })
      return
    }

    const user = db.createUser({
      username,
      email,
      passwordHash: hashPassword(password),
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      bio: '',
      location: '',
      tags: [],
      skills: [],
      isVerified: false,
      reputationScore: 75,
      timeBalance: 10,
      completedOrders: 0,
      rating: 0,
      latitude: 0,
      longitude: 0,
    })

    const token = db.createSession(user.id)

    res.status(201).json({
      success: true,
      data: {
        token,
        user: omitPassword(user),
      },
      message: '注册成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '注册失败，请稍后重试',
    })
  }
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      res.status(400).json({
        success: false,
        error: '请填写邮箱和密码',
      })
      return
    }

    const user = db.getUserByEmail(email)
    if (!user) {
      res.status(401).json({
        success: false,
        error: '邮箱或密码错误',
      })
      return
    }

    if (!comparePassword(password, user.passwordHash)) {
      res.status(401).json({
        success: false,
        error: '邮箱或密码错误',
      })
      return
    }

    const token = db.createSession(user.id)

    res.json({
      success: true,
      data: {
        token,
        user: omitPassword(user),
      },
      message: '登录成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '登录失败，请稍后重试',
    })
  }
})

router.get('/me', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId
    if (!userId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const user = db.getUserById(userId)
    if (!user) {
      res.status(404).json({
        success: false,
        error: '用户不存在',
      })
      return
    }

    res.json({
      success: true,
      data: omitPassword(user),
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取用户信息失败',
    })
  }
})

router.post('/logout', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const token = req.token
    if (token) {
      db.deleteSession(token)
    }
    res.json({
      success: true,
      message: '已退出登录',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '退出登录失败',
    })
  }
})

export default router
