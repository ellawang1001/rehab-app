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
    const completedPlans = await prisma.userPlan.count({
      where: { status: 'COMPLETED' }
    })

    const totalPlans = await prisma.userPlan.count()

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

    // 5. 获取热门动作 TOP 5
    // 语义：每个 COMPLETED 的 DailyCheckin 关联一个计划，该计划下所有 active 动作都算一次出现
    // → 按 exerciseId 计数排序 = 出现在最多已打卡会话里的动作
    // 用 raw SQL 做 JOIN + GROUP BY（Prisma groupBy 不支持跨表聚合）
    const exerciseCheckins = await prisma.$queryRaw<{ exerciseId: string; count: number }[]>`
      SELECT upe."exerciseId", COUNT(*)::int as count
      FROM "DailyCheckin" dc
      INNER JOIN "UserPlanExercise" upe
        ON upe."userPlanId" = dc."userPlanId"
        AND upe."isActive" = true
      WHERE dc.status = 'COMPLETED'
      GROUP BY upe."exerciseId"
      ORDER BY count DESC
      LIMIT 5
    `

    // 一次性批量查询所有 exercise，避免 N+1
    const exerciseIds = exerciseCheckins.map((ec) => ec.exerciseId)
    const exercises = exerciseIds.length > 0
      ? await prisma.exercise.findMany({
          where: { id: { in: exerciseIds } },
          select: { id: true, nameZh: true },
        })
      : []
    const exerciseMap = new Map(exercises.map((e) => [e.id, e.nameZh]))

    const topExercises = exerciseCheckins
      .map((ec) => {
        const name = exerciseMap.get(ec.exerciseId)
        return name ? { name, count: Number(ec.count) } : null
      })
      .filter((x): x is { name: string; count: number } => x !== null)

    // 6. 获取计划统计（康复计划 + 健身计划，按状态分组）
    const planStatusCounts = await prisma.userPlan.groupBy({
      by: ['status'],
      _count: true,
    })

    const activePlans = planStatusCounts.find((p) => p.status === 'ACTIVE')?._count || 0
    const completedPlansCount = planStatusCounts.find((p) => p.status === 'COMPLETED')?._count || 0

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
        totalRehabPlans: await prisma.userPlan.count({ where: { planType: 'REHAB' }}),
        totalFitnessPlans: await prisma.userPlan.count({ where: { planType: 'FITNESS' }}),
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
