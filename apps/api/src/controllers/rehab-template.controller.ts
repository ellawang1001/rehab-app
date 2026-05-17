import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'


/**
 * 获取训练计划模板列表（管理员）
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
    console.error('获取训练计划模板列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练计划模板失败' })
  }
}

/**
 * 创建训练计划模板（管理员）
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

    res.status(201).json({ template, message: '训练计划模板创建成功' })
  } catch (error) {
    console.error('创建训练计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建训练计划模板失败' })
  }
}

/**
 * 获取单个训练计划模板详情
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
    console.error('获取训练计划模板详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练计划模板失败' })
  }
}

/**
 * 添加动作到训练计划模板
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
 * 从训练计划模板删除动作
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
 * 删除训练计划模板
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
    console.error('删除训练计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除模板失败' })
  }
}

/**
 * 更新训练计划模板状态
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
    console.error('更新训练计划模板状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新模板状态失败' })
  }
}

/**
 * 更新训练计划模板信息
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
    console.error('更新训练计划模板失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新模板失败' })
  }
}

/**
 * 添加描述到训练计划模板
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
 * 更新训练计划模板描述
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
 * 删除训练计划模板描述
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

