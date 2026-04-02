import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取后台管理分析数据
 * GET /api/admin/analytics
 */
export async function getAnalytics(_req: Request, res: Response): Promise<void> {
  try {
    // 1. 获取基础统计数据
    const totalUsers = await prisma.user.count()

    // 总打卡次数（按天打卡，包括康复计划和健身计划）
    const totalCheckins = await prisma.dailyCheckin.count({
      where: { status: 'COMPLETED' }
    })

    // 总康复计划数（所有状态）
    const totalRehabPlansAll = await prisma.userRehabPlan.count()
    // 总健身计划数（所有状态）
    const totalFitnessPlansAll = await prisma.userFitnessPlan.count()

    const totalSurgeries = await prisma.surgery.count()

    // 2. 计算活跃用户（近 7 天有打卡记录的用户）
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const activeUsersResult = await prisma.dailyCheckin.groupBy({
      by: ['userId'],
      where: {
        checkinDate: {
          gte: sevenDaysAgo,
        },
        status: 'COMPLETED',
      },
    })
    const activeUsers = activeUsersResult.length

    // 3. 计算完成率 - 按计划维度：(康复计划完成数 + 健身计划完成数) / (康复计划总数 + 健身计划总数)
    const completedRehabPlans = await prisma.userRehabPlan.count({
      where: { status: 'COMPLETED' }
    })

    const completedFitnessPlans = await prisma.userFitnessPlan.count({
      where: { status: 'COMPLETED' }
    })

    const totalPlans = totalRehabPlansAll + totalFitnessPlansAll
    const completedPlans = completedRehabPlans + completedFitnessPlans
    const completionRate = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0

    // 4. 获取近 7 天打卡趋势
    const checkinTrend: { date: string; count: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toISOString().split('T')[0]

      const nextDate = new Date(date)
      nextDate.setDate(nextDate.getDate() + 1)
      const nextDateStr = nextDate.toISOString().split('T')[0]

      const dayCheckins = await prisma.dailyCheckin.count({
        where: {
          checkinDate: {
            gte: date,
            lt: nextDate,
          },
          status: 'COMPLETED',
        },
      })

      checkinTrend.push({ date: dateStr, count: dayCheckins })
    }

    // 5. 获取热门动作 TOP 5（被打卡次数最多的动作）- 使用 UserCheckin
    const exerciseCheckins = await prisma.userCheckin.groupBy({
      by: ['exerciseId'],
      _count: true,
      where: {
        status: 'COMPLETED',
      },
      orderBy: {
        _count: {
          exerciseId: 'desc',
        },
      },
      take: 5,
    })

    const topExercises: { name: string; count: number }[] = []
    for (const ec of exerciseCheckins) {
      const exercise = await prisma.exercise.findUnique({
        where: { id: ec.exerciseId },
        select: { nameZh: true },
      })
      if (exercise) {
        topExercises.push({
          name: exercise.nameZh,
          count: ec._count,
        })
      }
    }

    // 6. 获取计划统计（康复计划 + 健身计划，按状态分组）
    const rehabPlanStatusCounts = await prisma.userRehabPlan.groupBy({
      by: ['status'],
      _count: true,
    })
    const fitnessPlanStatusCounts = await prisma.userFitnessPlan.groupBy({
      by: ['status'],
      _count: true,
    })

    const activePlans = (rehabPlanStatusCounts.find((p) => p.status === 'ACTIVE')?._count || 0) +
                        (fitnessPlanStatusCounts.find((p) => p.status === 'ACTIVE')?._count || 0)
    const completedPlansCount = (rehabPlanStatusCounts.find((p) => p.status === 'COMPLETED')?._count || 0) +
                                (fitnessPlanStatusCounts.find((p) => p.status === 'COMPLETED')?._count || 0)

    // 7. 获取用户角色分布
    const userRoleCounts = await prisma.user.groupBy({
      by: ['role'],
      _count: true,
    })

    const adminUsers = userRoleCounts.find((u) => u.role === 'ADMIN')?._count || 0
    const regularUsers = userRoleCounts.find((u) => u.role === 'USER')?._count || 0

    res.json({
      analytics: {
        totalUsers,
        totalCheckins,
        totalRehabPlans: totalRehabPlansAll, // 康复计划总数（所有状态）
        totalFitnessPlans: totalFitnessPlansAll, // 健身计划总数（所有状态）
        totalSurgeries,
        activeUsers,
        completionRate,
        checkinTrend,
        topExercises,
        planStats: {
          active: activePlans,
          completed: completedPlansCount,
        },
        userStats: {
          total: totalUsers,
          admins: adminUsers,
          regularUsers,
        },
      },
    })
  } catch (error) {
    console.error('获取分析数据失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取分析数据失败' })
  }
}
