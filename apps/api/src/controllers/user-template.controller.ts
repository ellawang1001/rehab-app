import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取所有活跃的模板列表（用户端 - 统一接口，支持筛选）
 * GET /api/rehab-plans/templates
 */
export async function getUserTemplates(req: Request, res: Response): Promise<void> {
  try {
    const { type } = req.query as { type?: 'all' | 'REHAB' | 'FITNESS' }

    // 构建 where 条件
    const where: any = { isActive: true }
    if (type && type !== 'all') {
      where.rehabType = type
    }

    // 优化查询：只返回前端实际需要的字段
    const templates = await prisma.rehabTemplate.findMany({
      where,
      select: {
        id: true,
        nameZh: true,
        nameEn: true,
        descriptionZh: true,
        rehabType: true,
        bodyPart: true,
        totalWeeks: true,
        // createdAt 用于排序（不返回给前端）
      },
      orderBy: [
        // 锻炼计划优先（FITNESS > REHAB 字母顺序，降序）
        { rehabType: 'desc' },
        // 同类型内，创建时间新的在前
        { createdAt: 'desc' },
      ],
    })

    res.json({ templates })
  } catch (error) {
    console.error('获取模板列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取模板列表失败' })
  }
}

/**
 * 获取所有活跃的康复计划模板（用户端）
 * GET /api/user/rehab-templates
 * @deprecated 使用 getUserTemplates 替代
 */
export async function getUserRehabTemplates(req: Request, res: Response): Promise<void> {
  try {
    const templates = await prisma.rehabTemplate.findMany({
      where: {
        isActive: true,
        rehabType: 'REHAB',
      },
      include: {
        exercises: {
          include: {
            exercise: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    res.json({ templates })
  } catch (error) {
    console.error('获取训练模板列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练模板列表失败' })
  }
}

/**
 * 获取所有活跃的健身锻炼模板（用户端）
 * GET /api/user/fitness-templates
 */
export async function getUserFitnessTemplates(req: Request, res: Response): Promise<void> {
  try {
    const templates = await prisma.rehabTemplate.findMany({
      where: {
        isActive: true,
        rehabType: 'FITNESS',
      },
      include: {
        exercises: {
          include: {
            exercise: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    res.json({ templates })
  } catch (error) {
    console.error('获取健身模板列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取健身模板列表失败' })
  }
}

/**
 * 获取单个康复/健身模板详情（用户端）
 * GET /api/user/templates/:id
 */
export async function getUserTemplateDetail(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    const template = await prisma.rehabTemplate.findUnique({
      where: { id },
      include: {
        exercises: {
          include: {
            exercise: true,
          },
          orderBy: [{ startWeek: 'asc' }, { sortOrder: 'asc' }],
        },
        phases: {
          orderBy: { sortOrder: 'asc' },
        },
        contraindications: {
          orderBy: { sortOrder: 'asc' },
        },
        descriptions: {
          orderBy: { sortOrder: 'asc' },
        },
        creator: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    if (!template) {
      res.status(404).json({ error: '模板不存在' })
      return
    }

    res.json({ template })
  } catch (error) {
    console.error('获取模板详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取模板详情失败' })
  }
}

/**
 * 获取可用的康复计划模板列表
 * GET /api/user/rehab-plans/available
 */
export async function getAvailableRehabPlans(req: Request, res: Response): Promise<void> {
  try {
    // 直接返回所有活跃的康复计划模板
    const templates = await prisma.rehabTemplate.findMany({
      where: { isActive: true },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    res.json({ templates })
  } catch (error) {
    console.error('获取训练计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练计划模板失败' })
  }
}

