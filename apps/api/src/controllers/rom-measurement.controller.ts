import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取用户 ROM 测量数据的周数列表
 * GET /api/user/rom-measurements/weeks
 */
export async function getRomWeeks(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { userPlanId } = req.query

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    // 获取指定计划或该用户所有计划的周数
    const where: any = { userId }
    if (userPlanId) {
      where.userPlanId = userPlanId as string
    }

    const measurements = await prisma.userRomMeasurement.findMany({
      where,
      select: {
        week: true,
        bodyPart: true,
        userPlanId: true,
      },
      distinct: ['week', 'bodyPart'],
      orderBy: { week: 'asc' },
    })

    res.json({
      success: true,
      data: measurements,
    })
  } catch (error) {
    console.error('获取 ROM 周数列表失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 获取用户 ROM 测量数据
 * GET /api/user/rom-measurements
 */
export async function getRomMeasurements(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { userPlanId, week, bodyPart } = req.query

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    const where: any = { userId }
    if (userPlanId) {
      where.userPlanId = userPlanId as string
    }
    if (week) {
      where.week = parseInt(week as string)
    }
    if (bodyPart) {
      where.bodyPart = bodyPart as string
    }

    const measurements = await prisma.userRomMeasurement.findMany({
      where,
      orderBy: [{ week: 'asc' }, { bodyPart: 'asc' }, { item: 'asc' }],
    })

    res.json({
      success: true,
      data: measurements,
    })
  } catch (error) {
    console.error('获取 ROM 数据失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 批量创建/更新 ROM 测量数据
 * POST /api/user/rom-measurements/batch
 */
export async function batchUpsertRomMeasurements(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { userPlanId, week, bodyPart, measurements } = req.body

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    if (!userPlanId || !week || !bodyPart || !measurements) {
      return res.status(400).json({ error: '缺少必要参数' })
    }

    // 验证用户是否有该计划
    const userPlan = await prisma.userPlan.findFirst({
      where: { id: userPlanId, userId },
    })

    if (!userPlan) {
      return res.status(404).json({ error: '计划不存在' })
    }

    const results = []

    // 批量处理每个测量项
    for (const m of measurements) {
      const { item, value, notes } = m

      if (!item || value === undefined || value === null) {
        continue
      }

      // 使用 upsert 创建或更新
      const result = await prisma.userRomMeasurement.upsert({
        where: {
          userPlanId_week_bodyPart_item: {
            userPlanId,
            week,
            bodyPart,
            item,
          },
        },
        create: {
          userId,
          userPlanId,
          week,
          bodyPart,
          item,
          value: parseFloat(value),
          notes,
        },
        update: {
          value: parseFloat(value),
          notes,
        },
      })

      results.push(result)
    }

    res.json({
      success: true,
      data: results,
    })
  } catch (error) {
    console.error('批量保存 ROM 数据失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
      code: (error as any)?.code,
      cause: (error as any)?.cause,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 删除 ROM 测量数据
 * DELETE /api/user/rom-measurements/:id
 */
export async function deleteRomMeasurement(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { id } = req.params

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    // 验证该记录属于当前用户
    const measurement = await prisma.userRomMeasurement.findFirst({
      where: { id, userId },
    })

    if (!measurement) {
      return res.status(404).json({ error: '记录不存在' })
    }

    await prisma.userRomMeasurement.delete({
      where: { id },
    })

    res.json({
      success: true,
      message: '删除成功',
    })
  } catch (error) {
    console.error('删除 ROM 数据失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 获取 ROM 对比数据（所有周的数据）
 * GET /api/user/rom-measurements/compare
 */
export async function getRomCompareData(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { userPlanId } = req.query

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    if (!userPlanId) {
      return res.status(400).json({ error: '缺少 userPlanId 参数' })
    }

    // 获取用户计划及模板信息和用户语言偏好
    const userPlan = await prisma.userPlan.findFirst({
      where: { id: userPlanId as string, userId },
      include: {
        template: {
          select: {
            standardImageZh: true,
            standardImageEn: true,
          },
        },
        user: {
          select: {
            languagePreference: true,
          },
        },
      },
    })

    if (!userPlan) {
      return res.status(404).json({ error: '计划不存在' })
    }

    // An explicit display language takes priority over a legacy account preference.
    // Older clients without this parameter retain their existing behavior.
    const language = req.query.language === 'en' ? 'EN'
      : req.query.language === 'zh' ? 'ZH' : userPlan.user.languagePreference
    const standardImage = language === 'ZH'
      ? userPlan.template.standardImageZh
      : userPlan.template.standardImageEn

    // 获取该计划的所有 ROM 数据
    const measurements = await prisma.userRomMeasurement.findMany({
      where: { userPlanId: userPlanId as string, userId },
      orderBy: [{ week: 'asc' }, { bodyPart: 'asc' }, { item: 'asc' }],
    })

    // 按周和部位组织数据
    const organizedData: any = {}
    for (const m of measurements) {
      const key = `${m.week}-${m.bodyPart}`
      if (!organizedData[key]) {
        organizedData[key] = {
          week: m.week,
          bodyPart: m.bodyPart,
          items: {},
        }
      }
      organizedData[key].items[m.item] = {
        value: m.value,
        notes: m.notes,
      }
    }

    res.json({
      success: true,
      data: {
        measurements,
        organizedData: Object.values(organizedData),
        standardImage,
      },
    })
  } catch (error) {
    console.error('获取 ROM 对比数据失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}
