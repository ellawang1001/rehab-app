import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { getDayInPlan, hasTaskToday } from '../lib/date.js'
import { checkAndSendPlanCompletion } from '../lib/scheduler.js'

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
    let checkin
    let duplicate = false
    try {
      checkin = await prisma.dailyCheckin.create({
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

    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002') throw error
      checkin = await prisma.dailyCheckin.findUnique({
        where: { userId_userPlanId_scheduledDate: { userId, userPlanId: planId, scheduledDate: new Date(scheduledDate) } },
      })
      if (!checkin) throw error
      if (checkin.status !== effectiveStatus) {
        res.status(409).json({ error: 'A different check-in already exists for this day. Refresh and update the existing record.' })
        return
      }
      duplicate = true
    }

    // 如果是完成打卡，检查是否是计划的最后一个打卡，如果是则自动完成计划
    if (effectiveStatus === 'COMPLETED') {
      await checkAndAutoCompletePlan(planId, new Date(scheduledDate), planType)
    }

    res.status(duplicate ? 200 : 201).json({ checkin, message: '打卡成功' })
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
export async function checkAndAutoCompletePlan(
  planId: string,
  checkinDate: Date,
  planType: 'REHAB' | 'FITNESS'
) {
  try {
    const plan = await prisma.userPlan.findUnique({
      where: { id: planId },
      include: { planExercises: { where: { isActive: true } } }
    })

    if (!plan || plan.status !== 'ACTIVE') return
    // Find the last actual training day across all exercises, including day zero.
    let lastDayInPlan = -1
    for (const exercise of plan.planExercises) {
      for (let day = exercise.endWeek * 7 - 1; day >= (exercise.startWeek - 1) * 7; day--) {
        if (hasTaskToday(day, exercise)) {
          lastDayInPlan = Math.max(lastDayInPlan, day)
          break
        }
      }
    }
    if (lastDayInPlan < 0) return
    const startDateStr = (plan.surgeryDate || plan.startDate).toISOString().split('T')[0]
    const day = getDayInPlan(startDateStr, plan.userTimezone || 'Asia/Shanghai', checkinDate.toISOString().split('T')[0])
    if (day >= lastDayInPlan) {
      const changed = await prisma.userPlan.updateMany({
        where: { id: planId, status: 'ACTIVE' },
        data: { status: 'COMPLETED', completedAt: new Date() },
      })
      if (changed.count > 0) await checkAndSendPlanCompletion(planId, plan.planType)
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

    if (status === 'COMPLETED' && existing.userPlanId) {
      await checkAndAutoCompletePlan(existing.userPlanId, existing.scheduledDate, existing.planType)
    }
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

