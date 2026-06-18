/**
 * This is a API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import skillsRoutes from './routes/skills.js'
import tasksRoutes from './routes/tasks.js'
import ordersRoutes from './routes/orders.js'
import usersRoutes from './routes/users.js'
import matchRoutes from './routes/match.js'
import walletRoutes from './routes/wallet.js'
import { db } from './db.js'

// for esm mode
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// load env
dotenv.config()

// init database
db.load()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

interface AuthRequest extends Request {
  userId?: number
  token?: string
}

const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: '未登录',
    })
    return
  }

  const token = authHeader.slice(7)
  const userId = db.getUserIdBySession(token)
  if (!userId) {
    res.status(401).json({
      success: false,
      error: '登录已过期',
    })
    return
  }

  req.userId = userId
  req.token = token
  next()
}

/**
 * Auth routes (no middleware)
 */
app.use('/api/auth', authRoutes)

/**
 * Protected API routes
 */
app.use('/api/skills', authMiddleware, skillsRoutes)
app.use('/api/tasks', authMiddleware, tasksRoutes)
app.use('/api/orders', authMiddleware, ordersRoutes)
app.use('/api/users', authMiddleware, usersRoutes)
app.use('/api/match', authMiddleware, matchRoutes)
app.use('/api/wallet', authMiddleware, walletRoutes)

/**
 * health
 */
app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
