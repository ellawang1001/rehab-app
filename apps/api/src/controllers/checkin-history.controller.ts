import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { toUserTimezoneUtc, getTodayStr, getDayInPlan, hasTaskToday, getCurrentWeek } from '../lib/date.js'

/**
 * 获取用户的打卡列表（按天）
 * GET /api/user/checkins
 */
export async function getUserCheckins(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { planId, planType, startDate, endDate } = req.query

    const where: any = { userId }

    if (planId && planType) {
      where.userPlanId = planId
    }

    if (startDate || endDate) {
      where.scheduledDate = {}
      if (startDate) {
        where.scheduledDate.gte = new Date(startDate as string)
      }
      if (endDate) {
        where.scheduledDate.lte = new Date(endDate as string)
      }
    }

    const checkins = await prisma.dailyCheckin.findMany({
      where,
      orderBy: {
        scheduledDate: 'desc',
      },
      take: 100,
    })

    res.json({ checkins })
  } catch (error) {
    console.error('获取打卡列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取打卡列表失败' })
  }
}

/**
 * 创建按天打卡记录
 * POST /api/user/checkins
 */
export async function createCheckin(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const {
      planId,
      planType,
      scheduledDate,
      status,
      notes,
      rating,
      painLevel,
    } = req.body

    // 验证必填字段
    if (!planId || !planType || !scheduledDate) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    // 验证计划属于当前用户
    const plan = await prisma.userPlan.findFirst({
      where: { id: planId, userId, planType: planType as 'REHAB' | 'FITNESS' },
    })
    if (!plan) {
      res.status(404).json({ error: '计划不存在' })
      return
    }

    // Create checkin record with userTimezone
    const effectiveStatus = status || 'COMPLETED'
    const checkin = await prisma.dailyCheckin.create({
      data: {
        userId,
        userPlanId: planId,
        planType,
        scheduledDate: new Date(scheduledDate),
        status: effectiveStatus,
        notes: notes || null,
        rating: rating || null,
        painLevel: painLevel || null,
        checkinDate: effectiveStatus === 'COMPLETED' ? new Date() : null,
        userTimezone: plan.userTimezone || 'Asia/Shanghai',
      },
    })

    // 如果是完成打卡，检查是否是计划的最后一个打卡，如果是则自动完成计划
    if (effectiveStatus === 'COMPLETED') {
      await checkAndAutoCompletePlan(planId, new Date(scheduledDate), planType)
    }

    res.status(201).json({ checkin, message: '打卡成功' })
  } catch (error) {
    console.error('创建打卡记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建打卡记录失败' })
  }
}

/**
 * 检查并自动完成计划（当完成最后一个打卡时）
 */
async function checkAndAutoCompletePlan(
  planId: string,
  checkinDate: Date,
  planType: 'REHAB' | 'FITNESS'
) {
  try {
    const plan = await prisma.userPlan.findUnique({
      where: { id: planId },
      include: { planExercises: { where: { isActive: true } } }
    })

    if (!plan || plan.status === 'COMPLETED') return

    const timezone = plan.userTimezone || 'Asia/Shanghai'
    const maxEndWeek = Math.max(...plan.planExercises.map(pe => pe.endWeek))

    // Calculate last dayInPlan based on interval mode or weekly mode
    let lastDayInPlan = 0

    for (const pe of plan.planExercises) {
      if (pe.endWeek === maxEndWeek) {
        if (pe.intervalDays && pe.intervalDays > 0) {
          // Interval mode: find the last training day <= end of maxEndWeek
          const endDay = maxEndWeek * 7 - 1
          const lastTrainingDay = Math.floor(endDay / pe.intervalDays) * pe.intervalDays
          if (lastTrainingDay > lastDayInPlan) {
            lastDayInPlan = lastTrainingDay
          }
        } else {
          // Weekly mode fallback
          let days: number[] = []
          if (Array.isArray(pe.scheduledDays)) {
            days = pe.scheduledDays as number[]
          } else {
            try {
              const parsed = JSON.parse((pe.scheduledDays as any) || '[]')
              days = Array.isArray(parsed) ? parsed : []
            } catch {
              days = []
            }
          }
          if (days.length > 0) {
            const maxDayOfWeek = Math.max(...days)
            const dayInPlan = (maxEndWeek - 1) * 7 + maxDayOfWeek
            if (dayInPlan > lastDayInPlan) {
              lastDayInPlan = dayInPlan
            }
          }
        }
      }
    }

    if (lastDayInPlan === 0) return

    // Calculate last checkin date in user's timezone
    const startDateStr = plan.startDate.toISOString().split('T')[0]
    const startDate = toUserTimezoneUtc(startDateStr, timezone)
    const lastCheckinDate = new Date(startDate.getTime() + lastDayInPlan * 24 * 60 * 60 * 1000)
    lastCheckinDate.setHours(0, 0, 0, 0)

    const today = new Date(checkinDate)
    today.setHours(0, 0, 0, 0)

    // Check if completed the last打卡
    if (today >= lastCheckinDate) {
      await prisma.userPlan.update({
        where: { id: planId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date()
        }
      })
    }
  } catch (error) {
    console.error('检查自动完成计划失败:', error)
  }
}

/**
 * 更新打卡记录
 * PUT /api/user/checkins/:id
 */
export async function updateCheckin(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const { notes, rating, painLevel, status } = req.body

    // 验证打卡记录属于当前用户
    const existing = await prisma.dailyCheckin.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '打卡记录不存在' })
      return
    }

    const checkin = await prisma.dailyCheckin.update({
      where: { id },
      data: {
        ...(notes !== undefined && { notes }),
        ...(rating !== undefined && { rating }),
        ...(painLevel !== undefined && { painLevel }),
        ...(status !== undefined && {
          status,
          checkinDate: status === 'COMPLETED' && !existing.checkinDate ? new Date() : existing.checkinDate,
        }),
      },
    })

    res.json({ checkin, message: '打卡记录更新成功' })
  } catch (error) {
    console.error('更新打卡记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新打卡记录失败' })
  }
}

/**
 * 删除打卡记录
 * DELETE /api/user/checkins/:id
 */
export async function deleteCheckin(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    // 验证打卡记录属于当前用户
    const existing = await prisma.dailyCheckin.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '打卡记录不存在' })
      return
    }

    await prisma.dailyCheckin.delete({
      where: { id },
    })

    res.json({ message: '打卡记录删除成功' })
  } catch (error) {
    console.error('删除打卡记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除打卡记录失败' })
  }
}

/**
 * 获取某个计划的打卡状态（按日期）
 * GET /api/user/checkins/plan/:planId
 */
export async function getPlanCheckins(req: Request, res: Response): Promise<void> {
  try {
    const { planId } = req.params
    const userId = (req as any).user?.userId

    // 验证计划属于当前用户
    const plan = await prisma.userPlan.findFirst({
      where: { id: planId, userId },
    })

    if (!plan) {
      res.status(404).json({ error: '计划不存在' })
      return
    }

    // 获取该计划下的所有打卡记录
    const checkins = await prisma.dailyCheckin.findMany({
      where: {
        userId,
        userPlanId: planId,
      },
      select: {
        scheduledDate: true,
        status: true,
      },
    })

    // 按日期组织打卡状态
    const checkinStatus = checkins.reduce((acc, checkin) => {
      const dateStr = new Date(checkin.scheduledDate).toISOString().split('T')[0]
      acc[dateStr] = checkin.status
      return acc
    }, {} as Record<string, string>)

    res.json({ checkins: checkinStatus })
  } catch (error) {
    console.error('获取计划打卡状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取计划打卡状态失败' })
  }
}

