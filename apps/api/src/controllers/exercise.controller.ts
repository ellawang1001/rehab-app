import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取动作列表
 * GET /api/admin/exercises
 */
export async function getExercises(req: Request, res: Response) {
  try {
    const { type, isActive, search } = req.query

    const where: any = {}

    if (type) {
      where.type = type as string
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true'
    }

    if (search) {
      const searchTerm = search as string
      where.OR = [
        { nameZh: { contains: searchTerm } },
        { nameEn: { contains: searchTerm } },
      ]
    }

    const exercises = await prisma.exercise.findMany({
      where,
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

    res.json({ exercises })
  } catch (error) {
    console.error('获取动作列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取动作列表失败' })
  }
}

/**
 * 用户端：按部位获取动作列表（只读、只返回展示需要的字段）
 * GET /api/exercises?bodyPart=KNEE&type=REHAB
 */
export async function listExercisesByBodyPart(req: Request, res: Response) {
  try {
    const { bodyPart, type } = req.query
    const where: any = { isActive: true }
    if (bodyPart) where.bodyPart = String(bodyPart).toUpperCase()
    if (type) where.type = type as string

    const exercises = await prisma.exercise.findMany({
      where,
      select: {
        id: true,
        nameZh: true,
        nameEn: true,
        descriptionZh: true,
        descriptionEn: true,
        precautionZh: true,
        precautionEn: true,
        workingMuscleZh: true,
        workingMuscleEn: true,
        postureZh: true,
        postureEn: true,
        bodyPart: true,
        mediaUrl: true,
        lottieUrl: true,
        videoUrl: true,
        aiCoachConfigId: true,
      },
      orderBy: { nameZh: 'asc' },
    })

    res.json({ exercises })
  } catch (error) {
    console.error('获取部位动作列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
    })
    res.status(500).json({ error: '获取部位动作列表失败' })
  }
}

/**
 * 用户端：获取单个动作详情（只读、展示字段）
 * GET /api/exercises/:id
 */
export async function getExerciseByIdPublic(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const exercise = await prisma.exercise.findFirst({
      where: { id, isActive: true },
      select: {
        id: true,
        nameZh: true,
        nameEn: true,
        descriptionZh: true,
        descriptionEn: true,
        precautionZh: true,
        precautionEn: true,
        workingMuscleZh: true,
        workingMuscleEn: true,
        postureZh: true,
        postureEn: true,
        bodyPart: true,
        mediaUrl: true,
        lottieUrl: true,
        videoUrl: true,
        aiCoachConfigId: true,
      },
    })
    if (!exercise) {
      res.status(404).json({ error: '动作不存在' })
      return
    }
    res.json({ exercise })
  } catch (error) {
    console.error('获取动作详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
    })
    res.status(500).json({ error: '获取动作详情失败' })
  }
}

/**
 * 获取单个动作详情
 * GET /api/admin/exercises/:id
 */
export async function getExercise(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    const exercise = await prisma.exercise.findUnique({
      where: { id },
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

    if (!exercise) {
      res.status(404).json({ error: '动作不存在' })
      return
    }

    res.json({ exercise })
  } catch (error) {
    console.error('获取动作详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取动作详情失败' })
  }
}

/**
 * 创建新动作
 * POST /api/admin/exercises
 */
export async function createExercise(req: Request, res: Response): Promise<void> {
  try {
    const {
      nameZh,
      nameEn,
      type,
      descriptionZh,
      descriptionEn,
      mediaUrl,
      videoUrl,
      aiCoachConfigId,
    } = req.body

    // 验证必填字段
    if (!nameZh || !nameEn || !type || !descriptionZh || !descriptionEn) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    const exercise = await prisma.exercise.create({
      data: {
        nameZh,
        nameEn,
        type,
        descriptionZh,
        descriptionEn,
        mediaUrl: mediaUrl || null,
        videoUrl: videoUrl || null,
        aiCoachConfigId: aiCoachConfigId || null,
        createdBy: (req as any).user?.id,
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

    res.status(201).json({ exercise, message: '动作创建成功' })
  } catch (error) {
    console.error('创建动作失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建动作失败' })
  }
}

/**
 * 更新动作
 * PUT /api/admin/exercises/:id
 */
export async function updateExercise(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { nameZh, nameEn, type, descriptionZh, descriptionEn, mediaUrl, videoUrl, isActive, aiCoachConfigId } = req.body

    // 检查动作是否存在
    const existing = await prisma.exercise.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '动作不存在' })
      return
    }

    const exercise = await prisma.exercise.update({
      where: { id },
      data: {
        nameZh,
        nameEn,
        type,
        descriptionZh,
        descriptionEn,
        mediaUrl,
        videoUrl,
        isActive,
        aiCoachConfigId: aiCoachConfigId || null,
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

    res.json({ exercise, message: '动作更新成功' })
  } catch (error) {
    console.error('更新动作失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新动作失败' })
  }
}

/**
 * 删除动作
 * DELETE /api/admin/exercises/:id
 */
export async function deleteExercise(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    // 检查动作是否存在
    const existing = await prisma.exercise.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '动作不存在' })
      return
    }

    // 检查是否被康复模板使用
    const templateCount = await prisma.rehabTemplateExercise.count({
      where: { exerciseId: id },
    })
    if (templateCount > 0) {
      res.status(400).json({
        error: `无法删除动作：已有 ${templateCount} 个训练模板正在使用此动作。请先从模板中移除。`
      })
      return
    }

    // 检查是否被用户计划使用
    const userPlanCount = await prisma.userPlanExercise.count({
      where: { exerciseId: id },
    })
    if (userPlanCount > 0) {
      res.status(400).json({
        error: `无法删除动作：已有 ${userPlanCount} 个用户计划正在使用此动作。请先从用户计划中移除。`
      })
      return
    }

    // 检查是否有打卡记录
    const checkinCount = await prisma.userCheckin.count({
      where: { exerciseId: id },
    })
    if (checkinCount > 0) {
      res.status(400).json({
        error: `无法删除动作：已有 ${checkinCount} 条打卡记录关联此动作。`
      })
      return
    }

    await prisma.exercise.delete({
      where: { id },
    })

    res.json({ message: '动作删除成功' })
  } catch (error) {
    console.error('删除动作失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除动作失败' })
  }
}

/**
 * 批量删除动作
 * DELETE /api/admin/exercises
 */
export async function batchDeleteExercises(req: Request, res: Response): Promise<void> {
  try {
    const { ids } = req.body

    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: '请指定要删除的动作 ID' })
      return
    }

    await prisma.exercise.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    })

    res.json({ message: `成功删除 ${ids.length} 个动作` })
  } catch (error) {
    console.error('批量删除动作失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '批量删除动作失败' })
  }
}
