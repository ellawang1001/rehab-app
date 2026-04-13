import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * 获取用户的 Survey 状态
 * GET /api/user/surveys
 */
export async function getUserSurveys(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { userPlanId } = req.query

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    if (!userPlanId) {
      return res.status(400).json({ error: '缺少 userPlanId 参数' })
    }

    // 获取基线 Survey 和终期 Survey
    const [baselineSurvey, finalSurvey] = await Promise.all([
      prisma.userBaselineSurvey.findFirst({
        where: { userPlanId: userPlanId as string, userId },
      }),
      prisma.userFinalSurvey.findFirst({
        where: { userPlanId: userPlanId as string, userId },
      }),
    ])

    res.json({
      success: true,
      data: {
        baselineSurvey,
        finalSurvey,
        hasBaseline: !!baselineSurvey,
        hasFinal: !!finalSurvey,
      },
    })
  } catch (error) {
    console.error('获取 Survey 数据失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 创建/更新基线 Survey
 * POST /api/user/surveys/baseline
 */
export async function createBaselineSurvey(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const surveyData = req.body

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    const { userPlanId } = surveyData

    if (!userPlanId) {
      return res.status(400).json({ error: '缺少 userPlanId 参数' })
    }

    // 验证用户是否有该计划
    const userPlan = await prisma.userPlan.findFirst({
      where: { id: userPlanId, userId },
    })

    if (!userPlan) {
      return res.status(404).json({ error: '计划不存在' })
    }

    // 检查是否已存在基线 Survey
    const existing = await prisma.userBaselineSurvey.findFirst({
      where: { userPlanId },
    })

    if (existing) {
      return res.status(400).json({ error: '基线 Survey 已存在' })
    }

    // 创建基线 Survey
    const baselineSurvey = await prisma.userBaselineSurvey.create({
      data: {
        userId,
        userPlanId,
        age: parseInt(surveyData.age) || 0,
        gender: surveyData.gender,
        surgeryType: surveyData.surgeryType,
        surgeryDate: new Date(surveyData.surgeryDate),
        weeksPostop: parseInt(surveyData.weeksPostop) || 0,
        city: surveyData.city,
        occupation: surveyData.occupation || '',
        contact: surveyData.contact || '',
        confidenceT0: parseInt(surveyData.confidenceT0) || 0,
        worryT0: parseInt(surveyData.worryT0) || 0,
        difficultyT0: parseInt(surveyData.difficultyT0) || 0,
        maxBarrierMulti: surveyData.maxBarrierMulti || [],
        maxBarrierText: surveyData.maxBarrierText || '',
        weeklyVisits: parseInt(surveyData.weeklyVisits) || 0,
        costPerVisit: parseInt(surveyData.costPerVisit) || 0,
        insuranceRate: parseInt(surveyData.insuranceRate) || 0,
        travelTime: parseInt(surveyData.travelTime) || 0,
        transportCost: parseInt(surveyData.transportCost) || 0,
        needLeave: !!surveyData.needLeave,
      },
    })

    res.json({
      success: true,
      data: baselineSurvey,
    })
  } catch (error) {
    console.error('创建基线 Survey 失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      code: (error as any)?.code,
      meta: (error as any)?.meta,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 创建/更新终期 Survey
 * POST /api/user/surveys/final
 */
export async function createFinalSurvey(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const surveyData = req.body

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    const { userPlanId } = surveyData

    if (!userPlanId) {
      return res.status(400).json({ error: '缺少 userPlanId 参数' })
    }

    // 验证用户是否有该计划
    const userPlan = await prisma.userPlan.findFirst({
      where: { id: userPlanId, userId },
    })

    if (!userPlan) {
      return res.status(404).json({ error: '计划不存在' })
    }

    // 检查是否已存在终期 Survey
    const existing = await prisma.userFinalSurvey.findFirst({
      where: { userPlanId },
    })

    if (existing) {
      return res.status(400).json({ error: '终期 Survey 已存在' })
    }

    // 计算 SUS 总分
    // SUS 计分规则：
    // 奇数题 (1,3,5,7,9): 得分 = 回答 - 1
    // 偶数题 (2,4,6,8,10): 得分 = 5 - 回答
    // 总分 = 所有题目得分之和 * 2.5
    const susQ1 = surveyData.susQ1 || 0
    const susQ2 = surveyData.susQ2 || 0
    const susQ3 = surveyData.susQ3 || 0
    const susQ4 = surveyData.susQ4 || 0
    const susQ5 = surveyData.susQ5 || 0
    const susQ6 = surveyData.susQ6 || 0
    const susQ7 = surveyData.susQ7 || 0
    const susQ8 = surveyData.susQ8 || 0
    const susQ9 = surveyData.susQ9 || 0
    const susQ10 = surveyData.susQ10 || 0

    const susScore =
      (susQ1 - 1 + // 奇数题
        (5 - susQ2) + // 偶数题
        susQ3 - 1 +
        (5 - susQ4) +
        susQ5 - 1 +
        (5 - susQ6) +
        susQ7 - 1 +
        (5 - susQ8) +
        susQ9 - 1 +
        (5 - susQ10)) *
      2.5

    // 创建终期 Survey
    const finalSurvey = await prisma.userFinalSurvey.create({
      data: {
        userId,
        userPlanId,
        vasPainT1: surveyData.vasPainT1 || 0,
        improvementLevel: surveyData.improvementLevel,
        confidenceT1: surveyData.confidenceT1 || 0,
        worryT1: surveyData.worryT1 || 0,
        difficultyT1: surveyData.difficultyT1 || 0,
        confidenceChange: surveyData.confidenceChange,
        worryChange: surveyData.worryChange,
        susQ1,
        susQ2,
        susQ3,
        susQ4,
        susQ5,
        susQ6,
        susQ7,
        susQ8,
        susQ9,
        susQ10,
        susTotal: susScore,
        savedVisits: surveyData.savedVisits || 0,
        savedTime: surveyData.savedTime || 0,
        savedMoney: surveyData.savedMoney || 0,
        withoutApp: surveyData.withoutApp,
        nps: surveyData.nps || 0,
        openBefore: surveyData.openBefore,
        openHelpful: surveyData.openHelpful,
        familyObservation: surveyData.familyObservation,
        openSuggestion: surveyData.openSuggestion,
        openContinue: surveyData.openContinue,
      },
    })

    res.json({
      success: true,
      data: finalSurvey,
    })
  } catch (error) {
    console.error('创建终期 Survey 失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 获取 Survey 对比数据（基线 vs 终期）
 * GET /api/user/surveys/compare
 */
export async function getSurveyCompareData(req: Request, res: Response) {
  try {
    const userId = req.user?.userId
    const { userPlanId } = req.query

    if (!userId) {
      return res.status(401).json({ error: '未授权' })
    }

    if (!userPlanId) {
      return res.status(400).json({ error: '缺少 userPlanId 参数' })
    }

    // 获取基线和终期 Survey
    const [baselineSurvey, finalSurvey] = await Promise.all([
      prisma.userBaselineSurvey.findFirst({
        where: { userPlanId: userPlanId as string, userId },
      }),
      prisma.userFinalSurvey.findFirst({
        where: { userPlanId: userPlanId as string, userId },
      }),
    ])

    // 计算心理指标变化
    let psychologicalChanges = null
    if (baselineSurvey && finalSurvey) {
      psychologicalChanges = {
        confidenceChange: finalSurvey.confidenceT1 - baselineSurvey.confidenceT0,
        worryChange: finalSurvey.worryT1 - baselineSurvey.worryT0,
        difficultyChange: finalSurvey.difficultyT1 - baselineSurvey.difficultyT0,
      }
    }

    res.json({
      success: true,
      data: {
        baselineSurvey,
        finalSurvey,
        psychologicalChanges,
      },
    })
  } catch (error) {
    console.error('获取 Survey 对比数据失败:', error)
    res.status(500).json({ error: '服务器错误' })
  }
}
