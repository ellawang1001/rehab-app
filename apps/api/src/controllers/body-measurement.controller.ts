import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取用户身体数据列表
 * GET /api/user/body-measurements
 */
export async function getBodyMeasurements(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { limit = 50, offset = 0 } = req.query

    const measurements = await prisma.bodyMeasurement.findMany({
      where: { userId },
      orderBy: { recordDate: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    })

    res.json({ measurements })
  } catch (error) {
    console.error('获取身体数据失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取身体数据失败' })
  }
}

/**
 * 获取身体数据统计（最新记录、趋势）
 * GET /api/user/body-measurements/stats
 */
export async function getBodyMeasurementStats(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取最新记录
    const latest = await prisma.bodyMeasurement.findFirst({
      where: { userId },
      orderBy: { recordDate: 'desc' },
    })

    // 获取总记录数
    const total = await prisma.bodyMeasurement.count({
      where: { userId },
    })

    // 获取 30 天前的记录用于对比
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const oldRecord = await prisma.bodyMeasurement.findFirst({
      where: {
        userId,
        recordDate: { lte: thirtyDaysAgo },
      },
      orderBy: { recordDate: 'desc' },
    })

    // 计算变化
    let weightChange = 0
    let bmiChange = 0
    if (latest && oldRecord) {
      weightChange = latest.weight && oldRecord.weight ? latest.weight - oldRecord.weight : 0
      bmiChange = latest.bmi && oldRecord.bmi ? latest.bmi - oldRecord.bmi : 0
    }

    res.json({
      stats: {
        latest,
        total,
        weightChange,
        bmiChange,
      },
    })
  } catch (error) {
    console.error('获取身体数据统计失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取身体数据统计失败' })
  }
}

/**
 * 创建身体数据记录
 * POST /api/user/body-measurements
 */
export async function createBodyMeasurement(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const {
      recordDate,
      weight,
      height,
      bodyFatPercent,
      muscleMass,
      romFlexion,
      romExtension,
      romAbduction,
      romAdduction,
      notes,
    } = req.body

    if (!recordDate) {
      res.status(400).json({ error: '记录日期是必填项' })
      return
    }

    // 计算 BMI
    let bmi: number | undefined = undefined
    if (weight && height) {
      const heightInMeters = height / 100
      bmi = weight / (heightInMeters * heightInMeters)
    }

    const measurement = await prisma.bodyMeasurement.create({
      data: {
        userId,
        recordDate: new Date(recordDate),
        weight: weight ? parseFloat(weight) : null,
        height: height ? parseFloat(height) : null,
        bmi: bmi || null,
        bodyFatPercent: bodyFatPercent ? parseFloat(bodyFatPercent) : null,
        muscleMass: muscleMass ? parseFloat(muscleMass) : null,
        romFlexion: romFlexion ? parseFloat(romFlexion) : null,
        romExtension: romExtension ? parseFloat(romExtension) : null,
        romAbduction: romAbduction ? parseFloat(romAbduction) : null,
        romAdduction: romAdduction ? parseFloat(romAdduction) : null,
        notes: notes || null,
      },
    })

    res.status(201).json({ measurement, message: '身体数据记录成功' })
  } catch (error) {
    console.error('创建身体数据失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建身体数据失败' })
  }
}

/**
 * 更新身体数据记录
 * PUT /api/user/body-measurements/:id
 */
export async function updateBodyMeasurement(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { id } = req.params
    const {
      recordDate,
      weight,
      height,
      bodyFatPercent,
      muscleMass,
      romFlexion,
      romExtension,
      romAbduction,
      romAdduction,
      notes,
    } = req.body

    // 验证记录属于当前用户
    const existing = await prisma.bodyMeasurement.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '记录不存在' })
      return
    }

    // 计算 BMI
    let bmi: number | undefined = undefined
    const finalWeight = weight !== undefined ? parseFloat(weight) : existing.weight
    const finalHeight = height !== undefined ? parseFloat(height) : existing.height
    if (finalWeight && finalHeight) {
      const heightInMeters = finalHeight / 100
      bmi = finalWeight / (heightInMeters * heightInMeters)
    }

    const measurement = await prisma.bodyMeasurement.update({
      where: { id },
      data: {
        recordDate: recordDate ? new Date(recordDate) : undefined,
        weight: weight !== undefined ? finalWeight : undefined,
        height: height !== undefined ? finalHeight : undefined,
        bmi: bmi !== undefined ? bmi : undefined,
        bodyFatPercent: bodyFatPercent !== undefined ? parseFloat(bodyFatPercent) : undefined,
        muscleMass: muscleMass !== undefined ? parseFloat(muscleMass) : undefined,
        romFlexion: romFlexion !== undefined ? parseFloat(romFlexion) : undefined,
        romExtension: romExtension !== undefined ? parseFloat(romExtension) : undefined,
        romAbduction: romAbduction !== undefined ? parseFloat(romAbduction) : undefined,
        romAdduction: romAdduction !== undefined ? parseFloat(romAdduction) : undefined,
        notes: notes !== undefined ? notes : undefined,
      },
    })

    res.json({ measurement, message: '身体数据更新成功' })
  } catch (error) {
    console.error('更新身体数据失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新身体数据失败' })
  }
}

/**
 * 删除身体数据记录
 * DELETE /api/user/body-measurements/:id
 */
export async function deleteBodyMeasurement(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { id } = req.params

    // 验证记录属于当前用户
    const existing = await prisma.bodyMeasurement.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '记录不存在' })
      return
    }

    await prisma.bodyMeasurement.delete({ where: { id } })

    res.json({ message: '身体数据删除成功' })
  } catch (error) {
    console.error('删除身体数据失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除身体数据失败' })
  }
}
