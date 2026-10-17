import { createHash } from 'node:crypto'
import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取 AI 教练可用的动作列表
 * GET /api/ai-coach/exercises?bodyPart=SHOULDER
 */
export async function getAvailableExercises(req: Request, res: Response) {
  try {
    const { bodyPart } = req.query

    // 只列「被动作真正引用」的配置（Exercise.aiCoachConfigId 为唯一真相）：
    // 裁剪到严格集后，未被引用的孤儿配置 / HIP 配置不再出现在 AI 教练页，
    // 与计划详情页的 AI 能力保持一致。
    const where: Record<string, unknown> = { isActive: true, Exercise: { some: {} } }
    if (bodyPart && typeof bodyPart === 'string') {
      where.bodyPart = bodyPart
    }

    const configs = await (prisma as any).aiCoachExerciseConfig.findMany({
      where,
      orderBy: [{ bodyPart: 'asc' }, { exerciseNameZh: 'asc' }],
      select: {
        id: true,
        exerciseNameZh: true,
        exerciseNameEn: true,
        bodyPart: true,
      },
    })

    // 按 bodyPart 分组
    const grouped: Record<string, typeof configs> = {}
    for (const config of configs) {
      const key = config.bodyPart
      if (!grouped[key]) grouped[key] = []
      grouped[key].push(config)
    }

    res.json({ exercises: grouped })
  } catch (error) {
    console.error('获取 AI 教练动作列表失败:', error)
    res.status(500).json({ error: '获取动作列表失败' })
  }
}

/**
 * 获取某个动作的完整 AI 配置（含该周的标准）
 * GET /api/ai-coach/config?configId=xxx&weekNumber=4&templateId=yyy
 */
export async function getExerciseConfig(req: Request, res: Response) {
  try {
    const { configId, weekNumber, templateId } = req.query

    if (!configId) {
      res.status(400).json({ error: '缺少 configId 参数' })
      return
    }

    const config = await (prisma as any).aiCoachExerciseConfig.findUnique({
      where: { id: configId as string },
      include: {
        standards: true,
      },
    })

    if (!config) {
      res.status(404).json({ error: 'AI 配置不存在' })
      return
    }

    // 查找该周的标准
    const weekNum = weekNumber ? parseInt(weekNumber as string, 10) : 1
    const tmplId = templateId as string | undefined

    // 优先匹配 templateId + weekNumber，其次匹配通用标准（templateId=null）
    let phaseStandard = config.standards.find(
      (s: any) => s.weekNumber === weekNum && s.templateId === tmplId
    )
    if (!phaseStandard) {
      phaseStandard = config.standards.find(
        (s: any) => s.weekNumber === weekNum && s.templateId === null
      )
    }
    // 如果还没有，找最接近的周数
    if (!phaseStandard && config.standards.length > 0) {
      const sorted = [...config.standards].sort(
        (a: any, b: any) => Math.abs(a.weekNumber - weekNum) - Math.abs(b.weekNumber - weekNum)
      )
      phaseStandard = sorted[0]
    }

    res.json({
      configId: config.id,
      exerciseNameZh: config.exerciseNameZh,
      exerciseNameEn: config.exerciseNameEn,
      bodyPart: config.bodyPart,
      targetJoints: config.aiTargetJoints,
      angleConfig: config.aiAngleConfig,
      repDetectionConfig: config.aiRepDetectionConfig,
      compensationConfig: config.aiCompensationConfig,
      standardAngle: phaseStandard?.aiStandardAngle || null,
      tempoConfig: phaseStandard?.aiTempoConfig || null,
      weekNumber: phaseStandard?.weekNumber ?? weekNum,
    })
  } catch (error) {
    console.error('获取 AI 配置失败:', error)
    res.status(500).json({ error: '获取配置失败' })
  }
}

/**
 * 保存训练会话
 * POST /api/ai-coach/sessions
 */
export async function createSession(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.userId
    if (!userId) {
      res.status(401).json({ error: '未授权' })
      return
    }

    const {
      configId,
      userPlanId,
      templateId,
      weekNumber,
      startTime,
      endTime,
      durationSeconds,
      totalReps,
      totalSets,
      avgScore,
      maxRomAngle,
      targetRomAngle,
      romAchievement,
      voiceCorrectionCount,
      voiceEnabled,
      compensationEvents,
      notes,
    } = req.body

    if (!configId || !startTime || !endTime || durationSeconds === undefined) {
      res.status(400).json({ error: '缺少必要参数' })
      return
    }

    const startedAt = new Date(startTime)
    const endedAt = new Date(endTime)
    if (!Number.isFinite(startedAt.getTime()) || !Number.isFinite(endedAt.getTime())) {
      res.status(400).json({ error: 'Invalid session date.' })
      return
    }
    // The training start instant is stable across retries, unlike the HTTP request.
    const id = 'session-' + createHash('sha256').update(JSON.stringify([
      userId, configId, userPlanId || null, startedAt.toISOString(),
    ])).digest('hex')
    let session
    try {
      session = await (prisma as any).aiCoachExerciseSession.create({
        data: {
          id,
          userId,
          configId,
          userPlanId: userPlanId || null,
          templateId: templateId || null,
          weekNumber: weekNumber || null,
          startTime: startedAt,
          endTime: endedAt,
          durationSeconds,
          totalReps: totalReps || 0,
          totalSets: totalSets || 0,
          avgScore: avgScore ?? null,
          maxRomAngle: maxRomAngle ?? null,
          targetRomAngle: targetRomAngle ?? null,
          romAchievement: romAchievement ?? null,
          voiceCorrectionCount: voiceCorrectionCount || 0,
          voiceEnabled: voiceEnabled !== false,
          compensationEvents: compensationEvents || 0,
          notes: notes || null,
        },
      })

    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002') throw error
      session = await (prisma as any).aiCoachExerciseSession.findUnique({ where: { id } })
      if (!session) throw error
      res.status(200).json({ session, message: '训练记录已保存' })
      return
    }
    res.status(201).json({ session, message: '训练记录已保存' })
  } catch (error) {
    console.error('保存训练会话失败:', error)
    res.status(500).json({ error: '保存训练记录失败' })
  }
}

/**
 * 获取用户训练历史
 * GET /api/ai-coach/sessions?configId=xxx&page=1&limit=20
 */
export async function getSessionHistory(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.userId
    if (!userId) {
      res.status(401).json({ error: '未授权' })
      return
    }

    const { configId, page = '1', limit = '20' } = req.query
    const skip = (parseInt(page as string, 10) - 1) * parseInt(limit as string, 10)
    const take = parseInt(limit as string, 10)

    const where: Record<string, unknown> = { userId }
    if (configId) where.configId = configId

    const [sessions, total] = await Promise.all([
      (prisma as any).aiCoachExerciseSession.findMany({
        where,
        skip,
        take,
        orderBy: { startTime: 'desc' },
        include: {
          config: {
            select: {
              exerciseNameZh: true,
              exerciseNameEn: true,
              bodyPart: true,
            },
          },
        },
      }),
      (prisma as any).aiCoachExerciseSession.count({ where }),
    ])

    res.json({
      sessions,
      pagination: {
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string, 10)),
      },
    })
  } catch (error) {
    console.error('获取训练历史失败:', error)
    res.status(500).json({ error: '获取训练历史失败' })
  }
}

/**
 * 获取 ROM 趋势数据
 * GET /api/ai-coach/trends/rom?configId=xxx&days=90
 */
export async function getRomTrend(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.userId
    if (!userId) {
      res.status(401).json({ error: '未授权' })
      return
    }

    const { configId, days = '90' } = req.query
    const daysNum = parseInt(days as string, 10)
    const since = new Date()
    since.setDate(since.getDate() - daysNum)

    const where: Record<string, unknown> = {
      userId,
      startTime: { gte: since },
      maxRomAngle: { not: null },
    }
    if (configId) where.configId = configId

    const sessions = await (prisma as any).aiCoachExerciseSession.findMany({
      where,
      orderBy: { startTime: 'asc' },
      select: {
        startTime: true,
        maxRomAngle: true,
        avgScore: true,
        totalReps: true,
        weekNumber: true,
      },
    })

    // 按日期聚合（同一天取最大值）
    const dailyMap = new Map<string, { date: string; maxRom: number; avgScore: number | null; reps: number }>()
    for (const s of sessions) {
      const dayKey = s.startTime.toISOString().split('T')[0]
      const existing = dailyMap.get(dayKey)
      if (!existing || (s.maxRomAngle > existing.maxRom)) {
        dailyMap.set(dayKey, {
          date: dayKey,
          maxRom: s.maxRomAngle,
          avgScore: s.avgScore,
          reps: s.totalReps,
        })
      }
    }

    const dataPoints = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date))

    // 计算提升
    let improvement = 0
    let improvementPercent = 0
    if (dataPoints.length >= 2) {
      const first = dataPoints[0].maxRom
      const last = dataPoints[dataPoints.length - 1].maxRom
      improvement = Math.round((last - first) * 10) / 10
      if (first > 0) {
        improvementPercent = Math.round((improvement / first) * 1000) / 10
      }
    }

    res.json({ dataPoints, improvement, improvementPercent, days: daysNum })
  } catch (error) {
    console.error('获取 ROM 趋势失败:', error)
    res.status(500).json({ error: '获取趋势数据失败' })
  }
}
