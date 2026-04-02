import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取康复效果概览数据（用于 Dashboard 模块和详情页）
 * GET /api/user/recovery-levels/overview
 */
export async function getRecoveryLevelOverview(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 检查用户是否有康复计划
    const totalPlans = await prisma.userRehabPlan.count({
      where: { userId },
    })

    if (totalPlans === 0) {
      res.json({
        status: 'NO_PLANS',
        activePlans: [],
        pendingPlans: [],
        completedWithRecovery: [],
        stats: {
          totalRecorded: 0,
          avgDifference: 0,
        },
      })
      return
    }

    // 获取进行中的计划
    const activePlans = await prisma.userRehabPlan.findMany({
      where: {
        userId,
        status: 'ACTIVE',
      },
      include: {
        template: true,
      },
      orderBy: { currentWeek: 'asc' },
    })

    // 获取已完成但未输入恢复程度的计划
    const pendingPlans = await prisma.userRehabPlan.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      include: {
        template: true,
        recoveryLevels: {
          take: 1,
        },
      },
      orderBy: { completedAt: 'desc' },
    }).then(plans => plans.filter(plan => plan.recoveryLevels.length === 0))

    // 获取已输入恢复程度的计划（用于对比列表）
    const completedWithRecovery = await prisma.userRehabPlan.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      include: {
        template: true,
        recoveryLevels: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { completedAt: 'desc' },
    }).then(plans => plans.filter(plan => plan.recoveryLevels.length > 0))

    // 构建对比数据
    const recoveryData = completedWithRecovery.map((plan) => {
      const userRecovery = plan.recoveryLevels[0]?.recoveryLevel || null
      const templateRecovery = plan.template.recoveryLevel || 0
      const diff = userRecovery !== null ? userRecovery - templateRecovery : null

      // 计算恢复等级
      let recoveryGrade = '需关注'
      let gradeIcon = '🌟'
      if (userRecovery !== null) {
        if (userRecovery >= 90) { recoveryGrade = '优秀'; gradeIcon = '🌟🌟🌟🌟🌟' }
        else if (userRecovery >= 75) { recoveryGrade = '良好'; gradeIcon = '🌟🌟🌟🌟' }
        else if (userRecovery >= 60) { recoveryGrade = '一般'; gradeIcon = '🌟🌟🌟' }
        else if (userRecovery >= 40) { recoveryGrade = '需努力'; gradeIcon = '🌟🌟' }
      }

      return {
        planId: plan.id,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
        completedAt: plan.completedAt,
        totalWeeks: plan.template.totalWeeks,
        templateRecoveryLevel: templateRecovery,
        userRecoveryLevel: userRecovery,
        difference: diff,
        recoveryGrade,
        gradeIcon,
      }
    })

    // 计算统计信息
    const avgDifference = recoveryData.length > 0
      ? recoveryData.reduce((sum, item) => sum + (item.difference || 0), 0) / recoveryData.length
      : 0

    // 动态计算当前周数（基于 surgeryDate）
    const now = new Date()
    res.json({
      status: totalPlans === 0 ? 'NO_PLANS' : pendingPlans.length > 0 ? 'HAS_PENDING' : activePlans.length > 0 ? 'HAS_ACTIVE' : 'ALL_COMPLETED',
      activePlans: activePlans.map(plan => {
        const startDate = new Date(plan.surgeryDate || plan.startDate)
        const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
        const calculatedCurrentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)
        return {
          planId: plan.id,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
          currentWeek: calculatedCurrentWeek,
          totalWeeks: plan.template.totalWeeks,
          expectedEndDate: plan.expectedEndDate,
        }
      }),
      pendingPlans: pendingPlans.map(plan => ({
        planId: plan.id,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
        completedAt: plan.completedAt,
        templateRecoveryLevel: plan.template.recoveryLevel || 0,
      })),
      completedWithRecovery: recoveryData,
      stats: {
        totalRecorded: recoveryData.length,
        avgDifference: parseFloat(avgDifference.toFixed(1)),
      },
    })
  } catch (error) {
    console.error('获取康复效果概览失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复效果概览失败' })
  }
}

/**
 * 获取用户恢复程度记录列表
 * GET /api/user/recovery-levels
 */
export async function getRecoveryLevels(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    const recoveryLevels = await prisma.userRecoveryLevel.findMany({
      where: { userId },
      include: {
        userRehabPlan: {
          include: {
            template: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ recoveryLevels })
  } catch (error) {
    console.error('获取恢复程度记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取恢复程度记录失败' })
  }
}

/**
 * 获取用户已完成康复计划及恢复程度对比
 * GET /api/user/recovery-levels/compare
 */
export async function getRecoveryLevelCompare(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取用户已完成的康复计划
    const completedPlans = await prisma.userRehabPlan.findMany({
      where: {
        userId,
        status: 'COMPLETED',
      },
      include: {
        template: true,
        recoveryLevels: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { completedAt: 'desc' },
    })

    // 构建对比数据
    const compareData = completedPlans.map((plan) => {
      const userRecovery = plan.recoveryLevels[0]?.recoveryLevel || null
      const templateRecovery = plan.template.recoveryLevel || 0
      const diff = userRecovery !== null ? userRecovery - templateRecovery : null

      return {
        planId: plan.id,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
        completedAt: plan.completedAt,
        templateRecoveryLevel: templateRecovery,
        userRecoveryLevel: userRecovery,
        difference: diff,
        hasUserInput: userRecovery !== null,
      }
    })

    res.json({ compareData })
  } catch (error) {
    console.error('获取恢复程度对比失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取恢复程度对比失败' })
  }
}

/**
 * 创建/更新恢复程度记录
 * POST /api/user/recovery-levels
 */
export async function createOrUpdateRecoveryLevel(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { userRehabPlanId, recoveryLevel, notes } = req.body

    if (!userRehabPlanId || recoveryLevel === undefined) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    // 验证康复计划属于当前用户且已完成
    const plan = await prisma.userRehabPlan.findFirst({
      where: { id: userRehabPlanId, userId },
    })

    if (!plan) {
      res.status(404).json({ error: '康复计划不存在' })
      return
    }

    if (plan.status !== 'COMPLETED') {
      res.status(400).json({ error: '只能为已完成的康复计划输入恢复程度' })
      return
    }

    // 检查是否已存在记录，存在则更新，不存在则创建
    const existing = await prisma.userRecoveryLevel.findFirst({
      where: { userRehabPlanId },
    })

    let recoveryLevelRecord
    if (existing) {
      // 更新现有记录
      recoveryLevelRecord = await prisma.userRecoveryLevel.update({
        where: { id: existing.id },
        data: {
          recoveryLevel: parseFloat(recoveryLevel),
          notes: notes || null,
        },
      })
    } else {
      // 创建新记录
      recoveryLevelRecord = await prisma.userRecoveryLevel.create({
        data: {
          userId,
          userRehabPlanId,
          recoveryLevel: parseFloat(recoveryLevel),
          notes: notes || null,
        },
      })
    }

    res.status(200).json({
      recoveryLevel: recoveryLevelRecord,
      message: existing ? '恢复程度已更新' : '恢复程度记录已创建',
    })
  } catch (error) {
    console.error('创建/更新恢复程度失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建/更新恢复程度失败' })
  }
}

/**
 * 获取单个计划的恢复程度记录
 * GET /api/user/recovery-levels/:planId
 */
export async function getRecoveryLevelByPlan(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { planId } = req.params

    // 验证计划属于当前用户
    const plan = await prisma.userRehabPlan.findFirst({
      where: { id: planId, userId },
    })

    if (!plan) {
      res.status(404).json({ error: '康复计划不存在' })
      return
    }

    // 获取该计划的所有恢复程度记录（历史）
    const recoveryLevels = await prisma.userRecoveryLevel.findMany({
      where: { userRehabPlanId: planId },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ recoveryLevels })
  } catch (error) {
    console.error('获取恢复程度记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取恢复程度记录失败' })
  }
}

/**
 * 删除恢复程度记录
 * DELETE /api/user/recovery-levels/:id
 */
export async function deleteRecoveryLevel(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { id } = req.params

    // 验证记录属于当前用户
    const existing = await prisma.userRecoveryLevel.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '记录不存在' })
      return
    }

    await prisma.userRecoveryLevel.delete({ where: { id } })

    res.json({ message: '恢复程度记录已删除' })
  } catch (error) {
    console.error('删除恢复程度记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除恢复程度记录失败' })
  }
}
