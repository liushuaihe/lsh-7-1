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
      minRate,
      maxRate,
      search,
      providerId,
      page = '1',
      pageSize = '10',
    } = req.query

    const options: {
      category?: string
      minRate?: number
      maxRate?: number
      search?: string
      providerId?: number
      page?: number
      pageSize?: number
    } = {}

    if (category) options.category = String(category)
    if (minRate) options.minRate = parseFloat(String(minRate))
    if (maxRate) options.maxRate = parseFloat(String(maxRate))
    if (search) options.search = String(search)
    if (providerId) options.providerId = parseInt(String(providerId), 10)
    options.page = parseInt(String(page), 10)
    options.pageSize = parseInt(String(pageSize), 10)

    const { list, total } = db.listSkills(options)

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
      error: '获取技能列表失败',
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的技能ID',
      })
      return
    }

    const skill = db.getSkillById(id)
    if (!skill) {
      res.status(404).json({
        success: false,
        error: '技能不存在',
      })
      return
    }

    const provider = db.getUserById(skill.providerId)

    res.json({
      success: true,
      data: {
        ...skill,
        provider: provider
          ? {
              id: provider.id,
              username: provider.username,
              avatar: provider.avatar,
              bio: provider.bio,
              reputationScore: provider.reputationScore,
              completedOrders: provider.completedOrders,
              rating: provider.rating,
              location: provider.location,
              latitude: provider.latitude,
              longitude: provider.longitude,
              tags: provider.tags,
              isVerified: provider.isVerified,
            }
          : null,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '获取技能详情失败',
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
      hourlyRate,
      serviceMode,
      availableTime,
    } = req.body

    if (!title || !description || !category || !hourlyRate) {
      res.status(400).json({
        success: false,
        error: '请填写必填字段：标题、描述、分类、时价',
      })
      return
    }

    const skill = db.createSkill({
      title,
      description,
      category,
      tags: tags || [],
      hourlyRate: parseFloat(String(hourlyRate)),
      serviceMode: serviceMode || 'both',
      availableTime: availableTime || '',
      providerId: currentUserId,
      rating: 0,
      reviewCount: 0,
    })

    res.status(201).json({
      success: true,
      data: skill,
      message: '技能发布成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '发布技能失败',
    })
  }
})

router.put('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的技能ID',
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

    const skill = db.getSkillById(id)
    if (!skill) {
      res.status(404).json({
        success: false,
        error: '技能不存在',
      })
      return
    }

    if (skill.providerId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: '无权限修改他人技能',
      })
      return
    }

    const {
      title,
      description,
      category,
      tags,
      hourlyRate,
      serviceMode,
      availableTime,
    } = req.body

    const updateData: Record<string, unknown> = {}
    if (title !== undefined) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (category !== undefined) updateData.category = category
    if (tags !== undefined) updateData.tags = tags
    if (hourlyRate !== undefined) updateData.hourlyRate = parseFloat(String(hourlyRate))
    if (serviceMode !== undefined) updateData.serviceMode = serviceMode
    if (availableTime !== undefined) updateData.availableTime = availableTime

    const updatedSkill = db.updateSkill(id, updateData)

    res.json({
      success: true,
      data: updatedSkill,
      message: '技能更新成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '更新技能失败',
    })
  }
})

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10)
    if (isNaN(id)) {
      res.status(400).json({
        success: false,
        error: '无效的技能ID',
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

    const skill = db.getSkillById(id)
    if (!skill) {
      res.status(404).json({
        success: false,
        error: '技能不存在',
      })
      return
    }

    if (skill.providerId !== currentUserId) {
      res.status(403).json({
        success: false,
        error: '无权限删除他人技能',
      })
      return
    }

    const deleted = db.deleteSkill(id)
    if (!deleted) {
      res.status(404).json({
        success: false,
        error: '技能不存在',
      })
      return
    }

    res.json({
      success: true,
      message: '技能删除成功',
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: '删除技能失败',
    })
  }
})

export default router
