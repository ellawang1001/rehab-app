import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { checkAndSendPlanCompletion } from '../lib/scheduler.js'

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
    const { nameZh, nameEn, rehabType, descriptionZh, descriptionEn, recoveryLevel } = req.body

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
    const { exerciseId, startWeek, endWeek, dailyFrequencyZh, dailyFrequencyEn, setsRepsZh, setsRepsEn, durationSeconds, sortOrder } = req.body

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
      const templateExercise = await prisma.rehabTemplateExercise.create({
        data: {
          templateId: id,
          exerciseId,
          startWeek: startWeekNum,
          endWeek: endWeekNum,
          dailyFrequencyZh: dailyFrequencyZh || null,
          dailyFrequencyEn: dailyFrequencyEn || null,
          setsRepsZh: setsRepsZh || null,
          setsRepsEn: setsRepsEn || null,
          durationSeconds: durationSeconds || null,
          sortOrder: sortOrder || 0,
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

    // 检查是否有用户康复计划正在使用该模板
    const userRehabPlansCount = await prisma.userRehabPlan.count({
      where: { templateId: id },
    })

    if (userRehabPlansCount > 0) {
      res.status(400).json({
        error: `无法删除模板：已有 ${userRehabPlansCount} 个用户康复计划正在使用此模板。请先删除或转移这些用户计划。`
      })
      return
    }

    // 检查是否有用户健身计划正在使用该模板
    const userFitnessPlansCount = await prisma.userFitnessPlan.count({
      where: { templateId: id },
    })

    if (userFitnessPlansCount > 0) {
      res.status(400).json({
        error: `无法删除模板：已有 ${userFitnessPlansCount} 个用户健身计划正在使用此模板。请先删除或转移这些用户计划。`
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
 * 获取所有活跃的康复计划模板（用户端）
 * GET /api/user/rehab-templates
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
 * 根据手术类型获取可用的康复计划模板
 * GET /api/user/rehab-plans/available
 */
export async function getAvailableRehabPlans(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取用户的手术记录
    const surgeries = await prisma.surgery.findMany({
      where: { userId },
      select: {
        id: true,
        surgeryType: true,
        surgeryDate: true,
      },
    })

    // 获取所有活跃的康复计划模板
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

    // 返回所有模板（手术匹配逻辑已移除，因为 RehabTemplate 没有 surgeryType 字段）
    const matchedPlans = surgeries.map((surgery) => {
      // 使用模板名称匹配手术类型（名称中包含手术类型关键词）
      const template = templates.find(
        (t: any) => t.nameZh.toLowerCase().includes(surgery.surgeryType.toLowerCase())
      )
      if (template) {
        return {
          surgery: surgery,
          template: template,
          daysSinceSurgery: Math.floor(
            (Date.now() - new Date(surgery.surgeryDate).getTime()) / (1000 * 60 * 60 * 24)
          ),
        }
      }
      return null
    }).filter(Boolean)

    res.json({ plans: matchedPlans })
  } catch (error) {
    console.error('获取可用康复计划失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取可用康复计划失败' })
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
    const { surgeryDate, templateId, startDate } = req.body

    if (!surgeryDate || !templateId) {
      res.status(400).json({ error: '手术日期和模板 ID 是必填项' })
      return
    }

    // 验证模板存在
    const template = await prisma.rehabTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      res.status(404).json({ error: '康复计划模板不存在' })
      return
    }

    // 检查用户是否已有进行中的同一模板的康复计划
    const existingPlan = await prisma.userRehabPlan.findFirst({
      where: {
        userId,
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

    // 获取模板中所有练习的最大 endWeek
    const templateExercises = await prisma.rehabTemplateExercise.findMany({
      where: { templateId },
      select: { endWeek: true },
    })

    // 计算总周数：取模板中最大的 endWeek 值
    const maxEndWeek = templateExercises.length > 0
      ? Math.max(...templateExercises.map((te: any) => te.endWeek))
      : template.totalWeeks // 如果没有练习，使用模板默认的 totalWeeks

    // 验证手术日期：康复计划开始日期（今天）不能超过手术日期 + 总周数
    // 即：用户现在才开始康复，手术日期 + 总周数 >= 今天
    const surgeryDateObj = new Date(surgeryDate)
    const today = new Date()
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

    // 计算预期结束日期：使用手术日期作为康复计划的开始日期
    const start = surgeryDateObj
    const expectedEndDate = new Date(start)
    expectedEndDate.setDate(expectedEndDate.getDate() + (maxEndWeek * 7))

    // 创建用户康复计划（不依赖 Surgery 记录）
    const userPlan = await prisma.userRehabPlan.create({
      data: {
        userId,
        surgeryId: null, // 不关联 Surgery 记录
        surgeryDate: surgeryDateObj, // 仅存储手术日期
        templateId,
        startDate: start, // 使用手术日期作为计划开始日期
        currentWeek: 1,
        expectedEndDate,
        status: 'ACTIVE',
      },
      include: {
        template: true,
      },
    })

    // 根据模板创建计划中的动作
    const allTemplateExercises = await prisma.rehabTemplateExercise.findMany({
      where: { templateId },
      include: {
        exercise: true,
      },
    })

    // 获取用户语言偏好，根据偏好存储对应的字段
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { languagePreference: true },
    })
    const isEnglish = user?.languagePreference === 'EN'

    // 为每个动作创建 UserPlanExercise 记录，包含完整的周数和频率信息
    for (const te of allTemplateExercises) {
      // 解析每周频率，转换为数字
      const weeklyFreq = te.dailyFrequencyZh ? parseInt(te.dailyFrequencyZh.replace(/[^0-9]/g, '')) : null

      // 根据每周频率计算需要执行的日期（0=计划第 1 天，1=第 2 天，...，6=第 7 天）
      const scheduledDays = weeklyFreq ? calculateScheduledDays(weeklyFreq) : null

      // 根据用户语言偏好选择存储的字段
      const reps = isEnglish ? (te.setsRepsEn || te.setsRepsZh) : te.setsRepsZh
      let frequency = isEnglish ? (te.dailyFrequencyEn || te.dailyFrequencyZh) : te.dailyFrequencyZh

      // 如果英文用户但没有英文频率字段，从中文格式转换
      if (isEnglish && !te.dailyFrequencyEn && te.dailyFrequencyZh) {
        const match = te.dailyFrequencyZh.match(/每周 (\d+) 次/)
        if (match) {
          const count = match[1]
          frequency = `${count} time${count !== '1' ? 's' : ''} per week`
        }
      }

      await prisma.userPlanExercise.create({
        data: {
          rehabPlanId: userPlan.id,
          planType: 'REHAB',
          exerciseId: te.exerciseId,
          reps,
          frequency,
          notes: null, // te.phase 关系已移除，使用 null
          startWeek: te.startWeek,
          endWeek: te.endWeek,
          weeklyFrequency: weeklyFreq,
          scheduledDays: scheduledDays ? scheduledDays : undefined, // 使用 undefined 而不是 null
        },
      })
    }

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

    const plans = await prisma.userRehabPlan.findMany({
      where: {
        userId,
        status: 'ACTIVE', // 只返回进行中的计划
      },
      include: {
        template: {
          select: {
            id: true,
            nameZh: true,
            nameEn: true,
            rehabType: true,
            totalWeeks: true,
          },
        },
        planExercises: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            exerciseId: true,
            startWeek: true,
            endWeek: true,
            scheduledDays: true,
            weeklyFrequency: true,
          },
          take: 50, // 限制每个计划最多 50 个动作
        },
      },
      take: 10, // 最多 10 个计划
      orderBy: {
        createdAt: 'desc',
      },
    })

    // 动态计算每个计划的当前周数（基于 surgeryDate）
    const now = new Date()
    const plansWithCalculatedWeek = plans.map((plan: any) => {
      const startDate = new Date(plan.surgeryDate || plan.startDate)
      const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
      const calculatedCurrentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)
      const totalWeeks = Math.round((new Date(plan.expectedEndDate).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))

      return {
        ...plan,
        currentWeek: calculatedCurrentWeek,
        totalWeeks,
      }
    })

    res.json({ plans: plansWithCalculatedWeek })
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

    const plan = await prisma.userRehabPlan.findFirst({
      where: { id, userId },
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

    // 动态计算当前周数（基于 surgeryDate）
    const now = new Date()
    const startDate = new Date(plan.surgeryDate || plan.startDate)
    const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    const calculatedCurrentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)
    const totalWeeks = Math.round((new Date(plan.expectedEndDate).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))

    // 按周和天组织训练内容
    const exercisesByWeek = organizeExercisesByWeekAndDay(
      plan.planExercises || [],
      startDate,
      calculatedCurrentWeek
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
  currentWeek: number
): Record<string, Record<string, any[]>> {
  const result: Record<string, Record<string, any[]>> = {}
  let globalSessionCount = 0 // 全局训练次数计数器

  // 按周分组
  for (let week = 1; week <= 52; week++) {
    const weekExercises = exercises.filter(
      (ex) => ex.startWeek <= week && week <= ex.endWeek
    )

    if (weekExercises.length === 0) continue

    result[`week${week}`] = {}

    // 计算这一周的起始日期（基于计划开始日期）
    const weekStart = new Date(startDate)
    weekStart.setDate(weekStart.getDate() + (week - 1) * 7)

    // 按天分组 (0-6 代表这一周的第 0 天到第 6 天)
    for (let day = 0; day <= 6; day++) {
      const dayExercises = weekExercises.filter(
        (ex) => {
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
          date: dateStr, // 添加具体日期
          sessionNumber: globalSessionCount, // 添加全局训练次数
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

    const plan = await prisma.userRehabPlan.findFirst({
      where: { id, userId },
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

    const updatedPlan = await prisma.userRehabPlan.update({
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
