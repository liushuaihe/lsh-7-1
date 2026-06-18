import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'
import { getRecommendations, haversineDistance } from '../services/matchService.js'

const router = Router()

interface AuthRequest extends Request {
  userId?: number
  token?: string
}

router.get('/recommend', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const recommendations = getRecommendations(currentUserId)

    res.json({
      success: true,
      data: recommendations,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取推荐失败',
    })
  }
})

router.get('/nearby', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const user = db.getUserById(currentUserId)
    if (!user) {
      res.status(404).json({
        success: false,
        error: '用户不存在',
      })
      return
    }

    const allSkills = db.getAllSkills()
    const allTasks = db.getAllTasks()

    const nearbyItems: {
      type: 'skill' | 'task'
      data: (typeof allSkills)[number] | (typeof allTasks)[number]
      distance: number
    }[] = []

    for (const skill of allSkills) {
      const provider = db.getUserById(skill.providerId)
      if (!provider || provider.id === currentUserId) continue
      const distance = haversineDistance(
        user.latitude,
        user.longitude,
        provider.latitude,
        provider.longitude,
      )
      nearbyItems.push({ type: 'skill', data: skill, distance })
    }

    for (const task of allTasks) {
      const requester = db.getUserById(task.requesterId)
      if (!requester || requester.id === currentUserId) continue
      const distance = haversineDistance(
        user.latitude,
        user.longitude,
        requester.latitude,
        requester.longitude,
      )
      nearbyItems.push({ type: 'task', data: task, distance })
    }

    nearbyItems.sort((a, b) => a.distance - b.distance)

    res.json({
      success: true,
      data: nearbyItems,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取附近服务失败',
    })
  }
})

export default router
