import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'
import type { Order, OrderStatus, Review } from '../../shared/types.js'

const router = Router()

interface AuthRequest extends Request {
  userId?: number
  token?: string
}

const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ['in_progress', 'cancelled'],
  in_progress: ['completed_pending'],
  completed_pending: ['completed'],
  completed: [],
  cancelled: [],
}

function buildOrderDetail(order: Order) {
  const requester = db.getUserById(order.requesterId)
  const provider = db.getUserById(order.providerId)
  const skill = order.skillId ? db.getSkillById(order.skillId) : undefined
  const task = order.taskId ? db.getTaskById(order.taskId) : undefined
  const reviews = db.listReviews({ orderId: order.id })

  return {
    ...order,
    requester: requester
      ? {
          id: requester.id,
          username: requester.username,
          avatar: requester.avatar,
        }
      : null,
    provider: provider
      ? {
          id: provider.id,
          username: provider.username,
          avatar: provider.avatar,
        }
      : null,
    skill: skill || null,
    task: task || null,
    reviews,
  }
}

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const { status, type, page = '1', pageSize = '10' } = req.query

    const options: {
      userId?: number
      status?: OrderStatus
      type?: Order['type']
      page?: number
      pageSize?: number
    } = {
      userId: currentUserId,
      page: parseInt(String(page), 10),
      pageSize: parseInt(String(pageSize), 10),
    }

    if (status) options.status = String(status) as OrderStatus
    if (type) options.type = String(type) as Order['type']

    const { list, total } = db.listOrders(options)

    const detailedList = list.map((order) => buildOrderDetail(order))
    const totalPages = Math.ceil(total / options.pageSize)

    res.json({
      success: true,
      data: detailedList,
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
      error: '获取订单列表失败',
    })
  }
})

router.get('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的订单ID',
      })
      return
    }

    const order = db.getOrderById(id)
    if (!order) {
      res.status(404).json({
        success: false,
        error: '订单不存在',
      })
      return
    }

    if (order.requesterId !== currentUserId && order.providerId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: '无权限查看该订单',
      })
      return
    }

    res.json({
      success: true,
      data: buildOrderDetail(order),
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取订单详情失败',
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

    const { type, skillId, taskId, hours = 1, note = '' } = req.body

    if (!type) {
      res.status(400).json({
        success: false,
        error: '请指定订单类型',
      })
      return
    }

    let providerId: number | undefined
    let requesterId: number = currentUserId
    let amount: number = 0
    let relatedSkillId: number | undefined
    let relatedTaskId: number | undefined

    if (type === 'skill_purchase') {
      if (!skillId) {
        res.status(400).json({
          success: false,
          error: '购买技能需要指定 skillId',
        })
        return
      }
      const skill = db.getSkillById(parseInt(String(skillId), 10))
      if (!skill) {
        res.status(404).json({
          success: false,
          error: '技能不存在',
        })
        return
      }
      if (skill.providerId === currentUserId) {
        res.status(400).json({
          success: false,
          error: '不能购买自己发布的技能',
        })
        return
      }
      providerId = skill.providerId
      amount = skill.hourlyRate * parseInt(String(hours), 10)
      relatedSkillId = skill.id
    } else if (type === 'task_accept') {
      if (!taskId) {
        res.status(400).json({
          success: false,
          error: '接单需要指定 taskId',
        })
        return
      }
      const task = db.getTaskById(parseInt(String(taskId), 10))
      if (!task) {
        res.status(404).json({
          success: false,
          error: '任务不存在',
        })
        return
      }
      if (task.requesterId === currentUserId) {
        res.status(400).json({
          success: false,
          error: '不能接自己发布的任务',
        })
        return
      }
      if (task.status !== 'open') {
        res.status(400).json({
          success: false,
          error: '该任务已被接单或已完成',
        })
        return
      }
      requesterId = task.requesterId
      providerId = currentUserId
      amount = task.budget
      relatedTaskId = task.id
    } else {
      res.status(400).json({
        success: false,
        error: '无效的订单类型',
      })
      return
    }

    const requester = db.getUserById(requesterId)
    if (!requester) {
      res.status(404).json({
        success: false,
        error: '需求方用户不存在',
      })
      return
    }

    if (requester.timeBalance < amount) {
      res.status(400).json({
        success: false,
        error: '需求方时间币余额不足',
      })
      return
    }

    db.updateUser(requesterId, { timeBalance: requester.timeBalance - amount })
    db.createTransaction({
      userId: requesterId,
      type: 'frozen',
      amount,
      balanceAfter: requester.timeBalance - amount,
      description: `订单冻结 - ${type === 'skill_purchase' ? '购买技能' : '发布任务'}`,
    })

    if (relatedTaskId) {
      db.updateTask(relatedTaskId, { status: 'in_progress' })
    }

    const order = db.createOrder({
      type,
      skillId: relatedSkillId,
      taskId: relatedTaskId,
      requesterId,
      providerId,
      amount,
      totalAmount: amount,
      note,
      status: 'pending',
    })

    res.status(201).json({
      success: true,
      data: buildOrderDetail(order),
      message: '订单创建成功，时间币已冻结',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '创建订单失败',
    })
  }
})

router.put('/:id/status', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的订单ID',
      })
      return
    }

    const { status } = req.body
    if (!status) {
      res.status(400).json({
        success: false,
        error: '请指定目标状态',
      })
      return
    }

    const order = db.getOrderById(id)
    if (!order) {
      res.status(404).json({
        success: false,
        error: '订单不存在',
      })
      return
    }

    const allowedNext = STATUS_FLOW[order.status]
    if (!allowedNext.includes(status as OrderStatus)) {
      res.status(400).json({
        success: false,
        error: `订单状态无法从 ${order.status} 变更为 ${status}`,
      })
      return
    }

    const isRequester = order.requesterId === currentUserId
    const isProvider = order.providerId === currentUserId
    if (!isRequester && !isProvider) {
      res.status(403).json({
        success: false,
        error: '无权限操作该订单',
      })
      return
    }

    if (status === 'in_progress' && !isProvider) {
      res.status(403).json({
        success: false,
        error: '只有服务方可以确认开始服务',
      })
      return
    }

    if (status === 'completed_pending' && !isProvider) {
      res.status(403).json({
        success: false,
        error: '只有服务方可以提交完成待确认',
      })
      return
    }

    if (status === 'completed' && !isRequester) {
      res.status(403).json({
        success: false,
        error: '只有需求方可以确认完成',
      })
      return
    }

    if (status === 'cancelled' && order.status !== 'pending') {
      res.status(400).json({
        success: false,
        error: '只有待确认状态的订单可以取消',
      })
      return
    }

    if (status === 'cancelled') {
      const requester = db.getUserById(order.requesterId)
      if (requester) {
        db.updateUser(order.requesterId, {
          timeBalance: requester.timeBalance + order.amount,
        })
        db.createTransaction({
          userId: order.requesterId,
          type: 'refund',
          amount: order.amount,
          balanceAfter: requester.timeBalance + order.amount,
          description: '订单取消 - 解冻时间币',
          orderId: order.id,
        })
      }
      if (order.taskId) {
        db.updateTask(order.taskId, { status: 'open' })
      }
    }

    if (status === 'completed') {
      const provider = db.getUserById(order.providerId)
      const requester = db.getUserById(order.requesterId)
      if (provider) {
        db.updateUser(order.providerId, {
          timeBalance: provider.timeBalance + order.amount,
          completedOrders: provider.completedOrders + 1,
        })
        db.createTransaction({
          userId: order.providerId,
          type: 'income',
          amount: order.amount,
          balanceAfter: provider.timeBalance + order.amount,
          description: '订单完成 - 收到时间币',
          orderId: order.id,
        })
      }
      if (requester) {
        db.createTransaction({
          userId: order.requesterId,
          type: 'expense',
          amount: order.amount,
          balanceAfter: requester.timeBalance,
          description: '订单完成 - 支付时间币',
          orderId: order.id,
        })
      }
      if (order.taskId) {
        db.updateTask(order.taskId, { status: 'completed' })
      }
    }

    const updatedOrder = db.updateOrder(id, { status: status as OrderStatus })

    res.json({
      success: true,
      data: updatedOrder ? buildOrderDetail(updatedOrder) : null,
      message: '订单状态更新成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '更新订单状态失败',
    })
  }
})

router.post('/:id/review', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的订单ID',
      })
      return
    }

    const order = db.getOrderById(id)
    if (!order) {
      res.status(404).json({
        success: false,
        error: '订单不存在',
      })
      return
    }

    if (order.status !== 'completed') {
      res.status(400).json({
        success: false,
        error: '只能对已完成的订单进行评价',
      })
      return
    }

    if (order.requesterId !== currentUserId && order.providerId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: '无权限评价该订单',
      })
      return
    }

    const existingReviews = db.listReviews({ orderId: order.id })
    const alreadyReviewed = existingReviews.some(
      (r) => r.reviewerId === currentUserId,
    )
    if (alreadyReviewed) {
      res.status(400).json({
        success: false,
        error: '您已经评价过该订单',
      })
      return
    }

    const { rating, content, tags } = req.body

    if (!rating || rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        error: '评分必须在 1-5 之间',
      })
      return
    }

    const revieweeId =
      currentUserId === order.requesterId ? order.providerId : order.requesterId

    const review = db.createReview({
      orderId: order.id,
      reviewerId: currentUserId,
      revieweeId,
      rating,
      content: content || '',
      comment: content || '',
      tags: tags || [],
    })

    res.status(201).json({
      success: true,
      data: review,
      message: '评价提交成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '提交评价失败',
    })
  }
})

export default router