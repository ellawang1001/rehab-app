import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { checkAndSendPlanCompletion } from '../lib/scheduler.js'
import { toUserTimezoneUtc, getTodayStr, getDayInPlan, hasTaskToday, getCurrentWeek } from '../lib/date.js'

/**
 * 获取康复计划模板列表（管理员）
 * GET /api/admin/rehab-templates
 */
export async function getRehabTemplates(_req: Request, res: Response): Promise<void> {
  try {
    const templates = await prisma.rehabTemplate.findMany({
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    res.json({ templates })
  } catch (error) {
    console.error('获取康复计划模板列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复计划模板失败' })
  }
}

/**
 * 创建康复计划模板（管理员）
 * POST /api/admin/rehab-templates
 */
export async function createRehabTemplate(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { nameZh, nameEn, rehabType, descriptionZh, descriptionEn, recoveryLevel, bodyPart, standardImageZh, standardImageEn } = req.body

    if (!nameZh || !rehabType) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh,
        nameEn: nameEn || nameZh,
        rehabType,
        descriptionZh: descriptionZh || null,
        descriptionEn: descriptionEn || nameEn || nameZh,
        createdBy: userId,
        recoveryLevel: recoveryLevel !== undefined ? parseFloat(recoveryLevel) : 0.0,
        bodyPart: bodyPart || null,
        standardImageZh: standardImageZh || null,
        standardImageEn: standardImageEn || null,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    res.status(201).json({ template, message: '康复计划模板创建成功' })
  } catch (error) {
    console.error('创建康复计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建康复计划模板失败' })
  }
}

/**
 * 获取单个康复计划模板详情
 * GET /api/admin/rehab-templates/:id
 */
export async function getRehabTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    const template = await prisma.rehabTemplate.findUnique({
      where: { id },
      include: {
        exercises: {
          include: {
            exercise: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
        descriptions: {
          orderBy: { sortOrder: 'asc' },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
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
    console.error('获取康复计划模板详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复计划模板失败' })
  }
}

/**
 * 添加动作到康复计划模板
 * POST /api/admin/rehab-templates/:id/exercises
 */
export async function addExerciseToTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { exerciseId, startWeek, endWeek, dailyFrequencyZh, dailyFrequencyEn, setsRepsZh, setsRepsEn, durationSeconds, sortOrder, intervalDays } = req.body

    if (!exerciseId || startWeek === undefined || endWeek === undefined) {
      res.status(400).json({ error: '动作 ID、开始周数和结束周数是必填项' })
      return
    }

    // 验证：开始周数 <= 结束周数
    const startWeekNum = parseInt(startWeek)
    const endWeekNum = parseInt(endWeek)
    if (startWeekNum > endWeekNum) {
      res.status(400).json({ error: '开始周数不能大于结束周数' })
      return
    }

    // 验证周数范围
    if (startWeekNum < 0 || endWeekNum > 52) {
      res.status(400).json({ error: '周数必须在 0-52 之间' })
      return
    }

    // 验证模板存在
    const template = await prisma.rehabTemplate.findUnique({ where: { id } })
    if (!template) {
      res.status(404).json({ error: '模板不存在' })
      return
    }

    try {
      // Generate frequency description based on intervalDays
      let frequencyZh = dailyFrequencyZh
      let frequencyEn = dailyFrequencyEn

      if (intervalDays && intervalDays > 0) {
        frequencyZh = `每${intervalDays}天一次`
        frequencyEn = `Every ${intervalDays} day${intervalDays !== 1 ? 's' : ''}`
      }

      const templateExercise = await prisma.rehabTemplateExercise.create({
        data: {
          templateId: id,
          exerciseId,
          startWeek: startWeekNum,
          endWeek: endWeekNum,
          dailyFrequencyZh: frequencyZh || null,
          dailyFrequencyEn: frequencyEn || null,
          setsRepsZh: setsRepsZh || null,
          setsRepsEn: setsRepsEn || null,
          durationSeconds: durationSeconds || null,
          sortOrder: sortOrder || 0,
          intervalDays: intervalDays || null,
        },
        include: {
          exercise: true,
        },
      })

      res.status(201).json({ templateExercise, message: '动作添加成功' })
    } catch (error: any) {
      // 处理唯一约束冲突
      if (error.code === 'P2002') {
        res.status(409).json({ error: '该动作已存在于模板中' })
        return
      }
      throw error
    }
  } catch (error) {
    console.error('添加动作到模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '添加动作失败' })
  }
}

/**
 * 从康复计划模板删除动作
 * DELETE /api/admin/rehab-templates/:templateId/exercises/:exerciseId
 */
export async function removeExerciseFromTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { templateId, exerciseId } = req.params

    await prisma.rehabTemplateExercise.deleteMany({
      where: {
        templateId,
        exerciseId,
      },
    })

    res.json({ message: '动作删除成功' })
  } catch (error) {
    console.error('从模板删除动作失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除动作失败' })
  }
}

/**
 * 删除康复计划模板
 * DELETE /api/admin/rehab-templates/:id
 */
export async function deleteRehabTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    const existing = await prisma.rehabTemplate.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '模板不存在' })
      return
    }

    // 检查是否有用户计划正在使用该模板
    const userPlansCount = await prisma.userPlan.count({
      where: { templateId: id },
    })

    if (userPlansCount > 0) {
      res.status(400).json({
        error: `无法删除模板：已有 ${userPlansCount} 个用户计划正在使用此模板。请先删除或转移这些用户计划。`
      })
      return
    }

    await prisma.rehabTemplate.delete({ where: { id } })

    res.json({ message: '模板删除成功' })
  } catch (error) {
    console.error('删除康复计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除模板失败' })
  }
}

/**
 * 更新康复计划模板状态
 * PUT /api/admin/rehab-templates/:id/status
 */
export async function updateRehabTemplateStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { isActive } = req.body

    const existing = await prisma.rehabTemplate.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '模板不存在' })
      return
    }

    const template = await prisma.rehabTemplate.update({
      where: { id },
      data: { isActive },
    })

    res.json({ template, message: '模板状态更新成功' })
  } catch (error) {
    console.error('更新康复计划模板状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新模板状态失败' })
  }
}

/**
 * 更新康复计划模板信息
 * PUT /api/admin/rehab-templates/:id
 */
export async function updateRehabTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { nameZh, nameEn, rehabType, descriptionZh, descriptionEn, recoveryLevel, bodyPart, standardImageZh, standardImageEn } = req.body

    const existing = await prisma.rehabTemplate.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '模板不存在' })
      return
    }

    const template = await prisma.rehabTemplate.update({
      where: { id },
      data: {
        ...(nameZh && { nameZh }),
        ...(nameEn && { nameEn }),
        ...(rehabType && { rehabType }),
        ...(descriptionZh !== undefined && { descriptionZh }),
        ...(descriptionEn !== undefined && { descriptionEn }),
        ...(recoveryLevel !== undefined && { recoveryLevel: parseFloat(recoveryLevel) }),
        ...(bodyPart !== undefined && { bodyPart }),
        ...(standardImageZh !== undefined && { standardImageZh }),
        ...(standardImageEn !== undefined && { standardImageEn }),
      },
    })

    res.json({ template, message: '模板信息更新成功' })
  } catch (error) {
    console.error('更新康复计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新模板失败' })
  }
}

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
    console.error('获取康复模板列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复模板列表失败' })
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
          orderBy: { startWeek: 'asc' },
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
    console.error('获取康复计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复计划模板失败' })
  }
}

/**
 * 添加描述到康复计划模板
 * POST /api/admin/rehab-templates/:id/descriptions
 */
export async function addDescriptionToTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { titleZh, titleEn, contentZh, contentEn, imageUrl, videoUrl, sortOrder } = req.body

    if (!titleZh) {
      res.status(400).json({ error: '中文标题是必填项' })
      return
    }

    // 验证模板存在
    const template = await prisma.rehabTemplate.findUnique({ where: { id } })
    if (!template) {
      res.status(404).json({ error: '模板不存在' })
      return
    }

    const description = await prisma.rehabTemplateDescription.create({
      data: {
        templateId: id,
        titleZh,
        titleEn: titleEn || titleZh,
        contentZh: contentZh || null,
        contentEn: contentEn || contentZh || null,
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        sortOrder: sortOrder || 0,
      },
    })

    res.status(201).json({ description, message: '描述添加成功' })
  } catch (error) {
    console.error('添加描述到模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '添加描述失败' })
  }
}

/**
 * 更新康复计划模板描述
 * PUT /api/admin/rehab-templates/descriptions/:id
 */
export async function updateTemplateDescription(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { titleZh, titleEn, contentZh, contentEn, imageUrl, videoUrl, sortOrder } = req.body

    const existing = await prisma.rehabTemplateDescription.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '描述不存在' })
      return
    }

    const description = await prisma.rehabTemplateDescription.update({
      where: { id },
      data: {
        ...(titleZh && { titleZh }),
        ...(titleEn && { titleEn }),
        ...(contentZh !== undefined && { contentZh }),
        ...(contentEn !== undefined && { contentEn }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(videoUrl !== undefined && { videoUrl }),
        ...(sortOrder !== undefined && { sortOrder }),
      },
    })

    res.json({ description, message: '描述更新成功' })
  } catch (error) {
    console.error('更新描述失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新描述失败' })
  }
}

/**
 * 删除康复计划模板描述
 * DELETE /api/admin/rehab-templates/descriptions/:id
 */
export async function deleteTemplateDescription(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    const existing = await prisma.rehabTemplateDescription.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '描述不存在' })
      return
    }

    await prisma.rehabTemplateDescription.delete({ where: { id } })

    res.json({ message: '描述删除成功' })
  } catch (error) {
    console.error('删除描述失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除描述失败' })
  }
}

/**
 * 生成康复计划
 * POST /api/user/rehab-plans/generate
 */
export async function generateRehabPlan(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { surgeryDate, templateId, startDate, userTimezone, side } = req.body

    if (!surgeryDate || !templateId) {
      res.status(400).json({ error: '手术日期和模板 ID 是必填项' })
      return
    }

    // Validate template exists
    const template = await prisma.rehabTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      res.status(404).json({ error: '康复计划模板不存在' })
      return
    }

    // Check if user already has an active plan with the same template
    const existingPlan = await prisma.userPlan.findFirst({
      where: {
        userId,
        planType: 'REHAB',
        templateId,
        status: 'ACTIVE',
      },
    })

    if (existingPlan) {
      res.status(400).json({
        error: 'DUPLICATE_REHAB_PLAN',
        message: '您已有进行中的同一康复计划，无法重复创建'
      })
      return
    }

    // Get max endWeek from template exercises
    const templateExercises = await prisma.rehabTemplateExercise.findMany({
      where: { templateId },
      select: { endWeek: true, intervalDays: true },
    })

    // Calculate total weeks: take the max endWeek value
    const maxEndWeek = templateExercises.length > 0
      ? Math.max(...templateExercises.map((te: any) => te.endWeek))
      : template.totalWeeks

    // Use user's timezone or default to Asia/Shanghai
    const timezone = userTimezone || 'Asia/Shanghai'

    // Validate surgery date: plan start date cannot exceed surgery date + total weeks
    const surgeryDateObj = new Date(surgeryDate)
    const todayStr = getTodayStr(timezone)
    const today = toUserTimezoneUtc(todayStr, timezone)
    const maxStartDate = new Date(surgeryDateObj)
    maxStartDate.setDate(maxStartDate.getDate() + (maxEndWeek * 7))

    if (today > maxStartDate) {
      res.status(400).json({
        error: 'SURGERY_DATE_TOO_EARLY',
        message: '手术日期过早',
        details: {
          maxEndWeek,
          maxStartDate: maxStartDate.toISOString().split('T')[0]
        }
      })
      return
    }

    // Calculate expected end date using interval mode logic
    const start = surgeryDateObj
    const expectedEndDate = new Date(start)
    expectedEndDate.setDate(expectedEndDate.getDate() + (maxEndWeek * 7))

    // Use transaction to ensure atomicity
    const userPlan = await prisma.$transaction(async (tx) => {
      // Create user rehab plan
      const userPlan = await tx.userPlan.create({
        data: {
          userId,
          planType: 'REHAB',
          surgeryDate: surgeryDateObj,
          templateId,
          startDate: start,
          currentWeek: 1,
          expectedEndDate,
          status: 'ACTIVE',
          userTimezone: timezone,
          side: side || null,
        },
        include: {
          template: true,
        },
      })

      // Get all template exercises
      const allTemplateExercises = await tx.rehabTemplateExercise.findMany({
        where: { templateId },
        include: {
          exercise: true,
        },
      })

      // Get user language preference
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { languagePreference: true },
      })
      const isEnglish = user?.languagePreference === 'EN'

      // Create UserPlanExercise records
      for (const te of allTemplateExercises) {
        // Parse frequency for backward compatibility
        let weeklyFreq: number | null = null
        if (te.dailyFrequencyZh) {
          const numStr = te.dailyFrequencyZh.replace(/[^0-9]/g, '')
          const parsed = parseInt(numStr)
          weeklyFreq = isNaN(parsed) ? null : parsed
        }

        // Calculate scheduledDays for weekly mode fallback
        let scheduledDays: number[] | undefined = undefined
        if (weeklyFreq !== null && weeklyFreq > 0) {
          scheduledDays = calculateScheduledDays(weeklyFreq)
        }

        // Select fields based on language preference
        const reps = isEnglish ? (te.setsRepsEn || te.setsRepsZh) : te.setsRepsZh
        let frequency = isEnglish ? (te.dailyFrequencyEn || te.dailyFrequencyZh) : te.dailyFrequencyZh

        if (isEnglish && !te.dailyFrequencyEn && te.dailyFrequencyZh) {
          const match = te.dailyFrequencyZh.match(/每周 (\d+) 次/)
          if (match) {
            const count = match[1]
            frequency = `${count} time${count !== '1' ? 's' : ''} per week`
          }
        }

        await tx.userPlanExercise.create({
          data: {
            userPlanId: userPlan.id,
            planType: 'REHAB',
            exerciseId: te.exerciseId,
            reps,
            frequency,
            notes: null,
            startWeek: te.startWeek,
            endWeek: te.endWeek,
            weeklyFrequency: weeklyFreq ?? undefined,
            scheduledDays: scheduledDays ?? undefined,
            intervalDays: te.intervalDays ?? null,
          },
        })
      }

      return userPlan
    })

    res.json({
      plan: userPlan,
      message: '康复计划生成成功',
    })
  } catch (error) {
    console.error('生成康复计划失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '生成康复计划失败' })
  }
}

/**
 * 根据每周频率计算需要执行的日期
 * 0=计划第 1 天，1=第 2 天，...，6=第 7 天
 * 例如：每周 3 次 -> [0, 2, 4] (第 1 天、第 3 天、第 5 天)
 */
function calculateScheduledDays(weeklyFrequency: number): number[] {
  const days: number[] = []

  switch (weeklyFrequency) {
    case 1:
      days.push(0) // 第 1 天
      break
    case 2:
      days.push(0, 3) // 第 1 天、第 4 天
      break
    case 3:
      days.push(0, 2, 4) // 第 1 天、第 3 天、第 5 天
      break
    case 4:
      days.push(0, 1, 3, 4) // 第 1 天、第 2 天、第 4 天、第 5 天
      break
    case 5:
      days.push(0, 1, 2, 3, 4) // 第 1 天到第 5 天
      break
    case 6:
    case 7:
      days.push(0, 1, 2, 3, 4, 5, 6) // 每天都执行
      break
    default:
      days.push(0, 2, 4) // 默认第 1 天、第 3 天、第 5 天
  }

  return days
}

/**
 * 获取用户的康复计划列表
 * GET /api/user/rehab-plans
 */
export async function getUserRehabPlans(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    const plans = await prisma.userPlan.findMany({
      where: {
        userId,
        planType: 'REHAB',
        status: 'ACTIVE',
      },
      select: {
        id: true,
        planType: true,
        status: true,
        startDate: true,
        surgeryDate: true,
        expectedEndDate: true,
        createdAt: true,
        template: {
          select: {
            nameZh: true,
            nameEn: true,
          },
        },
      },
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
    })

    res.json({ plans })
  } catch (error) {
    console.error('获取康复计划列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复计划列表失败' })
  }
}

/**
 * 获取单个康复计划详情
 * GET /api/user/rehab-plans/:id
 */
export async function getUserRehabPlan(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    const plan = await prisma.userPlan.findFirst({
      where: { id, userId, planType: 'REHAB' },
      include: {
        template: true,
        planExercises: {
          include: {
            exercise: true,
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    })

    if (!plan) {
      res.status(404).json({ error: '康复计划不存在' })
      return
    }

    // 使用时区计算当前周数
    const timezone = plan.userTimezone || 'Asia/Shanghai'
    const todayStr = getTodayStr(timezone)
    const startDate = plan.surgeryDate || plan.startDate
    const startDateStr = startDate.toISOString().split('T')[0]
    const dayInPlan = getDayInPlan(startDateStr, timezone, todayStr)
    const calculatedCurrentWeek = getCurrentWeek(dayInPlan)
    const totalWeeks = Math.round((new Date(plan.expectedEndDate).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))

    // 按周和天组织训练内容
    const exercisesByWeek = organizeExercisesByWeekAndDay(
      plan.planExercises || [],
      startDate,
      calculatedCurrentWeek,
      timezone
    )

    res.json({
      plan: {
        ...plan,
        currentWeek: calculatedCurrentWeek,
        totalWeeks,
        exercisesByWeek,
      },
    })
  } catch (error) {
    console.error('获取康复计划详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取康复计划详情失败' })
  }
}

/**
 * 按周和天组织训练内容
 */
function organizeExercisesByWeekAndDay(
  exercises: any[],
  startDate: Date,
  currentWeek: number,
  timezone: string = 'Asia/Shanghai'
): Record<string, Record<string, any[]>> {
  const result: Record<string, Record<string, any[]>> = {}
  let globalSessionCount = 0

  // 按周分组
  for (let week = 1; week <= 52; week++) {
    const weekExercises = exercises.filter(
      (ex) => ex.startWeek <= week && week <= ex.endWeek
    )

    if (weekExercises.length === 0) continue

    result[`week${week}`] = {}

    // 计算这一周的起始日期
    const weekStart = new Date(startDate)
    weekStart.setDate(weekStart.getDate() + (week - 1) * 7)

    // 按天分组 (0-6 代表这一周的第 0 天到第 6 天)
    for (let day = 0; day <= 6; day++) {
      const dayExercises = weekExercises.filter(
        (ex) => {
          // Interval mode priority
          if (ex.intervalDays && ex.intervalDays > 0) {
            const dayInPlan = (week - 1) * 7 + day
            return dayInPlan % ex.intervalDays === 0
          }
          // Fallback to weekly mode
          if (!ex.scheduledDays) return false
          const days = typeof ex.scheduledDays === 'string'
            ? JSON.parse(ex.scheduledDays)
            : ex.scheduledDays
          return days.includes(day)
        }
      )

      if (dayExercises.length > 0) {
        // 计算具体日期
        const specificDate = new Date(weekStart)
        specificDate.setDate(weekStart.getDate() + day)
        const dateStr = specificDate.toISOString().split('T')[0]

        globalSessionCount++

        result[`week${week}`][`day${day}`] = dayExercises.map(ex => ({
          ...ex,
          scheduledDays: typeof ex.scheduledDays === 'string'
            ? JSON.parse(ex.scheduledDays)
            : ex.scheduledDays,
          intervalDays: ex.intervalDays,
          date: dateStr,
          sessionNumber: globalSessionCount,
        }))
      }
    }
  }

  return result
}

/**
 * 更新康复计划状态
 * PUT /api/user/rehab-plans/:id/status
 */
export async function updateRehabPlanStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const { status, currentWeek } = req.body

    const plan = await prisma.userPlan.findFirst({
      where: { id, userId, planType: 'REHAB' },
    })

    if (!plan) {
      res.status(404).json({ error: '康复计划不存在' })
      return
    }

    // 将 ABANDONED/PAUSED 转为 COMPLETED
    const targetStatus = (status === 'ABANDONED' || status === 'PAUSED') ? 'COMPLETED' : status

    // 构建更新数据
    const updateData: any = {}
    if (targetStatus) {
      updateData.status = targetStatus
      // 当状态变为 COMPLETED 时，设置 completedAt
      if (targetStatus === 'COMPLETED' && plan.status !== 'COMPLETED') {
        updateData.completedAt = new Date()
      }
      // 当状态从 COMPLETED 变为其他状态时，清除 completedAt
      if (targetStatus !== 'COMPLETED' && plan.status === 'COMPLETED') {
        updateData.completedAt = null
      }
    }
    if (currentWeek !== undefined) {
      updateData.currentWeek = currentWeek
    }

    const updatedPlan = await prisma.userPlan.update({
      where: { id },
      data: updateData,
    })

    // 如果计划状态变为 COMPLETED，触发完成通知
    if (targetStatus === 'COMPLETED' || updatedPlan.status === 'COMPLETED') {
      await checkAndSendPlanCompletion(id, 'REHAB')
    }

    res.json({ plan: updatedPlan, message: '康复计划更新成功' })
  } catch (error) {
    console.error('更新康复计划状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新康复计划状态失败' })
  }
}
