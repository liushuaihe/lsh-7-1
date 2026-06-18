import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'
import type { User, Skill, Task, Order, Review } from '../../shared/types.js'

const router = Router()

interface AuthRequest extends Request {
  userId?: number
  token?: string
}

function omitPassword(user: User): Omit<User, 'passwordHash'> {
  const { passwordHash: _passwordHash, ...rest } = user
  return rest
}

router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的用户ID',
      })
      return
    }

    const user = db.getUserById(id)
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

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的用户ID',
      })
      return
    }

    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    if (currentUserId !== id) {
      res.status(403).json({
        success: false,
        error: '无权限修改其他用户资料',
      })
      return
    }

    const { username, avatar, bio, location, skills, tags, latitude, longitude } = req.body

    const updateData: Partial<User> = {}
    if (username !== undefined) updateData.username = username
    if (avatar !== undefined) updateData.avatar = avatar
    if (bio !== undefined) updateData.bio = bio
    if (location !== undefined) updateData.location = location
    if (skills !== undefined) updateData.skills = skills
    if (tags !== undefined) updateData.tags = tags
    if (latitude !== undefined) updateData.latitude = Number(latitude)
    if (longitude !== undefined) updateData.longitude = Number(longitude)

    if (username) {
      const existingUser = db.getUserByUsername(username)
      if (existingUser && existingUser.id !== id) {
        res.status(400).json({
          success: false,
          error: '该用户名已被使用',
        })
        return
      }
    }

    const updatedUser = db.updateUser(id, updateData)
    if (!updatedUser) {
      res.status(404).json({
        success: false,
        error: '用户不存在',
      })
      return
    }

    res.json({
      success: true,
      data: omitPassword(updatedUser),
      message: '用户资料更新成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '更新用户资料失败',
    })
  }
})

router.get('/:id/skills', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: '无效的用户ID' })
      return
    }

    const user = db.getUserById(id)
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' })
      return
    }

    const { list } = db.listSkills({ providerId: id, pageSize: 100 })

    res.json({ success: true, data: list })
  } catch (error) {
    res.status(500).json({ success: false, error: '获取用户技能失败' })
  }
})

router.get('/:id/tasks', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: '无效的用户ID' })
      return
    }

    const user = db.getUserById(id)
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' })
      return
    }

    const { list } = db.listTasks({ requesterId: id, pageSize: 100 })

    res.json({ success: true, data: list })
  } catch (error) {
    res.status(500).json({ success: false, error: '获取用户任务失败' })
  }
})

router.get('/:id/orders', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: '无效的用户ID' })
      return
    }

    const currentUserId = req.userId
    if (!currentUserId || currentUserId !== id) {
      res.status(403).json({ success: false, error: '无权限查看他人订单' })
      return
    }

    const { list } = db.listOrders({ userId: id, pageSize: 100 })

    res.json({ success: true, data: list })
  } catch (error) {
    res.status(500).json({ success: false, error: '获取用户订单失败' })
  }
})

router.get('/:id/reviews', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: '无效的用户ID' })
      return
    }

    const user = db.getUserById(id)
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' })
      return
    }

    const reviews = db.listReviews({ revieweeId: id })

    res.json({ success: true, data: reviews })
  } catch (error) {
    res.status(500).json({ success: false, error: '获取用户评价失败' })
  }
})

export default router
