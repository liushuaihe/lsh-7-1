import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'

const router = Router()

interface AuthRequest extends Request {
  userId?: number
  token?: string
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      category,
      minBudget,
      maxBudget,
      urgency,
      status,
      search,
      requesterId,
      page = '1',
      pageSize = '10',
    } = req.query

    const options: {
      category?: string
      minBudget?: number
      maxBudget?: number
      urgency?: 'low' | 'medium' | 'high'
      status?: 'open' | 'in_progress' | 'completed' | 'closed'
      search?: string
      requesterId?: number
      page?: number
      pageSize?: number
    } = {}

    if (category) options.category = String(category)
    if (minBudget) options.minBudget = parseFloat(String(minBudget))
    if (maxBudget) options.maxBudget = parseFloat(String(maxBudget))
    if (urgency) options.urgency = String(urgency) as 'low' | 'medium' | 'high'
    if (status) options.status = String(status) as 'open' | 'in_progress' | 'completed' | 'closed'
    if (search) options.search = String(search)
    if (requesterId) options.requesterId = parseInt(String(requesterId), 10)
    options.page = parseInt(String(page), 10)
    options.pageSize = parseInt(String(pageSize), 10)

    const { list, total } = db.listTasks(options)

    const totalPages = Math.ceil(total / options.pageSize)

    res.json({
      success: true,
      data: list,
      pagination: {
        page: options.page,
        pageSize: options.pageSize,
        total,
        totalPages,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取任务列表失败',
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的任务ID',
      })
      return
    }

    const task = db.getTaskById(id)
    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在',
      })
      return
    }

    const requester = db.getUserById(task.requesterId)

    res.json({
      success: true,
      data: {
        ...task,
        requester: requester
          ? {
              id: requester.id,
              username: requester.username,
              avatar: requester.avatar,
              bio: requester.bio,
              reputationScore: requester.reputationScore,
              completedOrders: requester.completedOrders,
              rating: requester.rating,
              location: requester.location,
              latitude: requester.latitude,
              longitude: requester.longitude,
              tags: requester.tags,
              isVerified: requester.isVerified,
            }
          : null,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取任务详情失败',
    })
  }
})

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const {
      title,
      description,
      category,
      tags,
      budget,
      deadline,
      urgency,
    } = req.body

    if (!title || !description || !category || !budget) {
      res.status(400).json({
        success: false,
        error: '请填写必填字段：标题、描述、分类、预算',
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

    if (user.timeBalance < parseFloat(String(budget))) {
      res.status(400).json({
        success: false,
        error: '时间币余额不足，请先充值或调整预算',
      })
      return
    }

    const task = db.createTask({
      title,
      description,
      category,
      tags: tags || [],
      budget: parseFloat(String(budget)),
      deadline: deadline || '',
      urgency: urgency || 'medium',
      requesterId: currentUserId,
      status: 'open',
    })

    res.status(201).json({
      success: true,
      data: task,
      message: '任务发布成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '发布任务失败',
    })
  }
})

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的任务ID',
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

    const task = db.getTaskById(id)
    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在',
      })
      return
    }

    if (task.requesterId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: '无权限修改他人任务',
      })
      return
    }

    if (task.status !== 'open') {
      res.status(400).json({
        success: false,
        error: '只能修改待接单状态的任务',
      })
      return
    }

    const {
      title,
      description,
      category,
      tags,
      budget,
      deadline,
      urgency,
    } = req.body

    const updateData: Record<string, unknown> = {}
    if (title !== undefined) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (category !== undefined) updateData.category = category
    if (tags !== undefined) updateData.tags = tags
    if (budget !== undefined) updateData.budget = parseFloat(String(budget))
    if (deadline !== undefined) updateData.deadline = deadline
    if (urgency !== undefined) updateData.urgency = urgency

    const updatedTask = db.updateTask(id, updateData)

    res.json({
      success: true,
      data: updatedTask,
      message: '任务更新成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '更新任务失败',
    })
  }
})

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的任务ID',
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

    const task = db.getTaskById(id)
    if (!task) {
      res.status(404).json({
        success: false,
        error: '任务不存在',
      })
      return
    }

    if (task.requesterId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: '无权限删除他人任务',
      })
      return
    }

    if (task.status !== 'open') {
      res.status(400).json({
        success: false,
        error: '只能删除待接单状态的任务',
      })
      return
    }

    const deleted = db.deleteTask(id)
    if (!deleted) {
      res.status(404).json({
        success: false,
        error: '任务不存在',
      })
      return
    }

    res.json({
      success: true,
      message: '任务删除成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '删除任务失败',
    })
  }
})

export default router
