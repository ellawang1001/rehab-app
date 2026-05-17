import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取训练效果概览数据（用于 Dashboard 模块和详情页）
 * GET /api/user/recovery-levels/overview
 */
export async function getRecoveryLevelOverview(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 优化：分两次查询，避免嵌套 N+1 问题
    // 1. 先获取所有计划（不包含 recoveryLevels）
    const allPlans = await prisma.userPlan.findMany({
      where: { userId, planType: 'REHAB' },
      select: {
        id: true,
        status: true,
        expectedEndDate: true,
        completedAt: true,
        template: {
          select: {
            nameZh: true,
            nameEn: true,
            recoveryLevel: true,
          },
        },
      },
      orderBy: { completedAt: 'desc' },
    })

    // 2. 一次性获取所有 recoveryLevels（批量查询）
    const planIds = allPlans.map(p => p.id)
    const recoveryLevels = await prisma.userRecoveryLevel.findMany({
      where: {
        userId,
        userPlanId: { in: planIds },
      },
      select: {
        userPlanId: true,
        recoveryLevel: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // 3. 在内存中构建 map，每个 planId 只取最新的 recoveryLevel
    const recoveryMap = new Map<string, number>()
    for (const level of recoveryLevels) {
      if (!recoveryMap.has(level.userPlanId)) {
        recoveryMap.set(level.userPlanId, level.recoveryLevel)
      }
    }

    // 检查用户是否有训练计划
    if (allPlans.length === 0) {
      res.json({
        status: 'NO_PLANS',
        activePlans: [],
        pendingPlans: [],
        completedWithRecovery: [],
        stats: {
          totalRecorded: 0,
        },
      })
      return
    }

    // 应用层过滤不同状态的计划
    const activePlans = allPlans.filter(p => p.status === 'ACTIVE')
    const pendingPlans = allPlans.filter(p => p.status === 'COMPLETED' && !recoveryMap.has(p.id))
    const completedWithRecovery = allPlans.filter(p => p.status === 'COMPLETED' && recoveryMap.has(p.id))

    // 构建对比数据
    const recoveryData = completedWithRecovery.map((plan) => {
      const userRecovery = recoveryMap.get(plan.id) || null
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
        templateRecoveryLevel: templateRecovery,
        userRecoveryLevel: userRecovery,
        difference: diff,
        recoveryGrade,
        gradeIcon,
      }
    })

    // 构建待完成计划列表
    const pendingPlansData = pendingPlans.map(plan => ({
      planId: plan.id,
      nameZh: plan.template.nameZh,
      nameEn: plan.template.nameEn,
      completedAt: plan.completedAt,
      templateRecoveryLevel: plan.template.recoveryLevel || 0,
      type: 'pending' as const,
    }))

    // 构建已完成计划列表
    const completedWithRecoveryData = recoveryData.map(plan => ({
      ...plan,
      type: 'completed' as const,
    }))

    // 合并所有计划（后端已排序，前端直接使用）
    const allPlansMerged = [
      ...pendingPlansData,
      ...completedWithRecoveryData,
    ].sort((a, b) => {
      const aT = a.completedAt ? new Date(a.completedAt).getTime() : 0
      const bT = b.completedAt ? new Date(b.completedAt).getTime() : 0
      return bT - aT
    })

    res.json({
      status: allPlans.length === 0 ? 'NO_PLANS' : pendingPlans.length > 0 ? 'HAS_PENDING' : activePlans.length > 0 ? 'HAS_ACTIVE' : 'ALL_COMPLETED',
      activePlans: activePlans
        .map(plan => ({
          planId: plan.id,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
          expectedEndDate: plan.expectedEndDate,
        })),
      pendingPlans: pendingPlansData,
      completedWithRecovery: completedWithRecoveryData,
      allPlans: allPlansMerged, // 新增：合并排序后的列表，前端直接使用
      stats: {
        totalRecorded: completedWithRecoveryData.length,
      },
    })
  } catch (error) {
    console.error('获取训练效果概览失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练效果概览失败' })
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
        userPlan: {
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
 * 获取用户已完成训练计划及恢复程度对比
 * GET /api/user/recovery-levels/compare
 */
export async function getRecoveryLevelCompare(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 优化：分两次查询，避免嵌套 N+1 问题
    // 1. 先获取所有已完成计划（不包含 recoveryLevels）
    const completedPlans = await prisma.userPlan.findMany({
      where: {
        userId,
        planType: 'REHAB',
        status: 'COMPLETED',
      },
      include: {
        template: true,
      },
      orderBy: { completedAt: 'desc' },
    })

    // 2. 一次性获取所有 recoveryLevels（批量查询）
    const planIds = completedPlans.map(p => p.id)
    const recoveryLevels = await prisma.userRecoveryLevel.findMany({
      where: {
        userId,
        userPlanId: { in: planIds },
      },
      select: {
        userPlanId: true,
        recoveryLevel: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // 3. 在内存中构建 map，每个 planId 只取最新的 recoveryLevel
    const recoveryMap = new Map<string, number>()
    for (const level of recoveryLevels) {
      if (!recoveryMap.has(level.userPlanId)) {
        recoveryMap.set(level.userPlanId, level.recoveryLevel)
      }
    }

    // 构建对比数据
    const compareData = completedPlans.map((plan) => {
      const userRecovery = recoveryMap.get(plan.id) || null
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
    const { userPlanId, recoveryLevel, notes } = req.body

    if (!userPlanId || recoveryLevel === undefined) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    // 验证训练计划属于当前用户且已完成
    const plan = await prisma.userPlan.findFirst({
      where: { id: userPlanId, userId, planType: 'REHAB' },
    })

    if (!plan) {
      res.status(404).json({ error: '训练计划不存在' })
      return
    }

    if (plan.status !== 'COMPLETED') {
      res.status(400).json({ error: '只能为已完成的训练计划输入恢复程度' })
      return
    }

    // 检查是否已存在记录，存在则更新，不存在则创建
    const existing = await prisma.userRecoveryLevel.findFirst({
      where: { userPlanId },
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
          userPlanId,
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
    const plan = await prisma.userPlan.findFirst({
      where: { id: planId, userId, planType: 'REHAB' },
    })

    if (!plan) {
      res.status(404).json({ error: '训练计划不存在' })
      return
    }

    // 获取该计划的所有恢复程度记录（历史）
    const recoveryLevels = await prisma.userRecoveryLevel.findMany({
      where: { userPlanId: planId },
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
