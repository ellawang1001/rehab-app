import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取手术记录列表
 * GET /api/user/surgeries
 */
export async function getSurgeries(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    const surgeries = await prisma.surgery.findMany({
      where: { userId },
      orderBy: {
        surgeryDate: 'desc',
      },
    })

    res.json({ surgeries })
  } catch (error) {
    console.error('获取手术记录列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取手术记录失败' })
  }
}

/**
 * 获取单个手术记录详情
 * GET /api/user/surgeries/:id
 */
export async function getSurgery(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    const surgery = await prisma.surgery.findFirst({
      where: { id, userId },
    })

    if (!surgery) {
      res.status(404).json({ error: '手术记录不存在' })
      return
    }

    res.json({ surgery })
  } catch (error) {
    console.error('获取手术记录详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取手术记录失败' })
  }
}

/**
 * 创建手术记录
 * POST /api/user/surgeries
 */
export async function createSurgery(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { surgeryType, surgeryDate, hospital, surgeon, notes } = req.body

    // 验证必填字段
    if (!surgeryType || !surgeryDate) {
      res.status(400).json({ error: '手术类型和日期是必填项' })
      return
    }

    const surgery = await prisma.surgery.create({
      data: {
        userId,
        surgeryType,
        surgeryDate: new Date(surgeryDate),
        hospital: hospital || null,
        surgeon: surgeon || null,
        notes: notes || null,
      },
    })

    res.status(201).json({ surgery, message: '手术记录创建成功' })
  } catch (error) {
    console.error('创建手术记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建手术记录失败' })
  }
}

/**
 * 更新手术记录
 * PUT /api/user/surgeries/:id
 */
export async function updateSurgery(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const { surgeryType, surgeryDate, hospital, surgeon, notes } = req.body

    // 检查手术记录是否存在且属于当前用户
    const existing = await prisma.surgery.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '手术记录不存在' })
      return
    }

    const surgery = await prisma.surgery.update({
      where: { id },
      data: {
        ...(surgeryType && { surgeryType }),
        ...(surgeryDate && { surgeryDate: new Date(surgeryDate) }),
        ...(hospital !== undefined && { hospital }),
        ...(surgeon !== undefined && { surgeon }),
        ...(notes !== undefined && { notes }),
      },
    })

    res.json({ surgery, message: '手术记录更新成功' })
  } catch (error) {
    console.error('更新手术记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新手术记录失败' })
  }
}

/**
 * 删除手术记录
 * DELETE /api/user/surgeries/:id
 */
export async function deleteSurgery(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    // 检查手术记录是否存在且属于当前用户
    const existing = await prisma.surgery.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '手术记录不存在' })
      return
    }

    await prisma.surgery.delete({
      where: { id },
    })

    res.json({ message: '手术记录删除成功' })
  } catch (error) {
    console.error('删除手术记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除手术记录失败' })
  }
}
