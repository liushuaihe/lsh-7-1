import { Router, type Request, type Response } from 'express'
import { db } from '../db.js'

const router = Router()

interface AuthRequest extends Request {
  userId?: number
  token?: string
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

    const user = db.getUserById(currentUserId)
    if (!user) {
      res.status(404).json({
        success: false,
        error: '用户不存在',
      })
      return
    }

    const transactions = db.getTransactionsByUserId(currentUserId)
    const frozenBalance = db.getFrozenBalance(currentUserId)

    res.json({
      success: true,
      data: {
        balance: user.timeBalance,
        frozenBalance,
        transactions,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取钱包信息失败',
    })
  }
})

router.get('/balance', async (req: AuthRequest, res: Response): Promise<void> => {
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

    res.json({
      success: true,
      data: {
        timeBalance: user.timeBalance,
        balance: user.timeBalance,
        frozenBalance: db.getFrozenBalance(currentUserId),
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取余额失败',
    })
  }
})

router.get('/transactions', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const currentUserId = req.userId
    if (!currentUserId) {
      res.status(401).json({
        success: false,
        error: '未登录',
      })
      return
    }

    const { page = '1', pageSize = '10' } = req.query

    const allTransactions = db.getTransactionsByUserId(currentUserId)
    const total = allTransactions.length
    const p = parseInt(String(page), 10)
    const ps = parseInt(String(pageSize), 10)
    const start = (p - 1) * ps
    const list = allTransactions.slice(start, start + ps)
    const totalPages = Math.ceil(total / ps)

    res.json({
      success: true,
      data: list,
      pagination: {
        page: p,
        pageSize: ps,
        total,
        totalPages,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取交易记录失败',
    })
  }
})

export default router
