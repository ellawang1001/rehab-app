import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取训练阶段列表
 * GET /api/admin/rehab-phases
 */
export async function getRehabPhases(_req: Request, res: Response): Promise<void> {
  try {
    const phases = await prisma.rehabPhase.findMany({
      orderBy: { startWeek: 'asc' },
    })

    res.json({ phases })
  } catch (error) {
    console.error('获取训练阶段列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练阶段列表失败' })
  }
}

/**
 * 创建训练阶段
 * POST /api/admin/rehab-phases
 */
export async function createRehabPhase(req: Request, res: Response): Promise<void> {
  try {
    const { nameZh, nameEn, startWeek, endWeek, descriptionZh, descriptionEn, precautionsZh, precautionsEn } = req.body

    if (!nameZh || startWeek === undefined || endWeek === undefined) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    const phase = await prisma.rehabPhase.create({
      data: {
        nameZh,
        nameEn: nameEn || nameZh,
        startWeek,
        endWeek,
        descriptionZh: descriptionZh || null,
        descriptionEn: descriptionEn || null,
        precautionsZh: precautionsZh || null,
        precautionsEn: precautionsEn || null,
      },
    })

    res.status(201).json({ phase, message: '训练阶段创建成功' })
  } catch (error) {
    console.error('创建训练阶段失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建训练阶段失败' })
  }
}

/**
 * 更新训练阶段
 * PUT /api/admin/rehab-phases/:id
 */
export async function updateRehabPhase(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const { nameZh, nameEn, startWeek, endWeek, descriptionZh, descriptionEn, precautionsZh, precautionsEn } = req.body

    const existing = await prisma.rehabPhase.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '训练阶段不存在' })
      return
    }

    const phase = await prisma.rehabPhase.update({
      where: { id },
      data: {
        ...(nameZh && { nameZh }),
        ...(nameEn && { nameEn }),
        ...(startWeek !== undefined && { startWeek }),
        ...(endWeek !== undefined && { endWeek }),
        ...(descriptionZh !== undefined && { descriptionZh }),
        ...(descriptionEn !== undefined && { descriptionEn }),
        ...(precautionsZh !== undefined && { precautionsZh }),
        ...(precautionsEn !== undefined && { precautionsEn }),
      },
    })

    res.json({ phase, message: '训练阶段更新成功' })
  } catch (error) {
    console.error('更新训练阶段失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新训练阶段失败' })
  }
}

/**
 * 删除训练阶段
 * DELETE /api/admin/rehab-phases/:id
 */
export async function deleteRehabPhase(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params

    const existing = await prisma.rehabPhase.findUnique({ where: { id } })
    if (!existing) {
      res.status(404).json({ error: '训练阶段不存在' })
      return
    }

    await prisma.rehabPhase.delete({ where: { id } })

    res.json({ message: '训练阶段删除成功' })
  } catch (error) {
    console.error('删除训练阶段失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除训练阶段失败' })
  }
}
