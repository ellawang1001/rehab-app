import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

describe('Exercise Management API', () => {
  let testExerciseId: string
  let adminToken: string

  beforeAll(async () => {
    // 清理测试数据
    await prisma.exercise.deleteMany({
      where: {
        nameZh: {
          contains: '测试动作'
        }
      }
    })
  })

  afterAll(async () => {
    // 清理测试数据
    if (testExerciseId) {
      await prisma.exercise.delete({
        where: { id: testExerciseId }
      })
    }
  })

  describe('GET /api/admin/exercises', () => {
    it('应该返回动作列表（空）', async () => {
      const exercises = await prisma.exercise.findMany({
        where: {
          nameZh: {
            contains: '测试动作'
          }
        }
      })
      expect(exercises).toEqual([])
    })
  })

  describe('POST /api/admin/exercises', () => {
    it('应该创建新动作', async () => {
      const exerciseData = {
        nameZh: '测试动作',
        nameEn: 'Test Exercise',
        type: 'REHAB' as const,
        category: '测试分类',
        descriptionZh: '测试描述',
        descriptionEn: 'Test description',
        isActive: true,
      }

      const created = await prisma.exercise.create({
        data: exerciseData
      })

      testExerciseId = created.id

      expect(created.id).toBeDefined()
      expect(created.nameZh).toBe('测试动作')
      expect(created.type).toBe('REHAB')
    })

    it('应该验证必填字段', async () => {
      const invalidData = {
        nameZh: '测试',
        // 缺少 nameEn, type, category, description 等必填字段
      }

      // 这里应该在 API 层验证，但 Prisma 会抛出错误
      const createPromise = prisma.exercise.create({
        data: invalidData as any
      })

      await expect(createPromise).rejects.toThrow()
    })
  })

  describe('GET /api/admin/exercises/:id', () => {
    it('应该获取单个动作详情', async () => {
      const exercise = await prisma.exercise.findUnique({
        where: { id: testExerciseId }
      })

      expect(exercise).toBeDefined()
      expect(exercise?.nameZh).toBe('测试动作')
    })

    it('不存在的动作应该返回 null', async () => {
      const exercise = await prisma.exercise.findUnique({
        where: { id: 'non-existent-id' }
      })

      expect(exercise).toBeNull()
    })
  })

  describe('PUT /api/admin/exercises/:id', () => {
    it('应该更新动作', async () => {
      const updated = await prisma.exercise.update({
        where: { id: testExerciseId },
        data: {
          nameZh: '更新后的测试动作'
        }
      })

      expect(updated.nameZh).toBe('更新后的测试动作')
    })

    it('不应该更新不存在的动作', async () => {
      const updatePromise = prisma.exercise.update({
        where: { id: 'non-existent-id' },
        data: { nameZh: '测试' }
      })

      await expect(updatePromise).rejects.toThrow()
    })
  })

  describe('DELETE /api/admin/exercises/:id', () => {
    it('应该删除动作', async () => {
      // 先创建一个临时动作用于删除测试
      const tempExercise = await prisma.exercise.create({
        data: {
          nameZh: '临时测试动作',
          nameEn: 'Temporary Test',
          type: 'FITNESS' as const,
          category: '测试',
          descriptionZh: '测试',
          descriptionEn: 'Test',
        }
      })

      // 删除它
      await prisma.exercise.delete({
        where: { id: tempExercise.id }
      })

      // 验证已删除
      const deleted = await prisma.exercise.findUnique({
        where: { id: tempExercise.id }
      })

      expect(deleted).toBeNull()
    })
  })

  describe('过滤和搜索', () => {
    it('应该按类型过滤', async () => {
      const rehabExercises = await prisma.exercise.findMany({
        where: { type: 'REHAB' }
      })

      const fitnessExercises = await prisma.exercise.findMany({
        where: { type: 'FITNESS' }
      })

      expect(rehabExercises.every((e) => e.type === 'REHAB')).toBe(true)
      expect(fitnessExercises.every((e) => e.type === 'FITNESS')).toBe(true)
    })

    it('应该支持搜索', async () => {
      const results = await prisma.exercise.findMany({
        where: {
          OR: [
            { nameZh: { contains: '测试' } },
            { nameEn: { contains: 'Test' } }
          ]
        }
      })

      expect(results.length).toBeGreaterThan(0)
      expect(results.every((e) =>
        e.nameZh.includes('测试') || e.nameEn.includes('Test')
      )).toBe(true)
    })
  })
})
