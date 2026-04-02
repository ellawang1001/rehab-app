/**
 * 数据库种子文件 - 导入基础数据
 *
 * 使用方法：
 * npx prisma db seed
 */

import { PrismaClient, Role, ExerciseType, Difficulty } from '@prisma/client'
import bcrypt from 'bcryptjs'
import seedData from './seed-data.json' assert { type: 'json' }

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 开始导入种子数据...\n')

  let createdCount = 0

  // 1. 导入管理员账号
  if (seedData.admins && seedData.admins.length > 0) {
    console.log('正在导入管理员账号...')
    for (const admin of seedData.admins) {
      const exists = await prisma.user.findUnique({
        where: { email: admin.email },
      })

      if (!exists) {
        await prisma.user.create({
          data: {
            email: admin.email,
            name: admin.name,
            passwordHash: admin.passwordHash,
            role: Role.ADMIN,
            languagePreference: admin.languagePreference || 'ZH',
          },
        })
        console.log(`  ✅ 创建管理员：${admin.email}`)
        createdCount++
      } else {
        console.log(`  ⏭️  跳过已存在的管理员：${admin.email}`)
      }
    }
    console.log(`  管理员导入完成\n`)
  }

  // 2. 导入锻炼动作
  if (seedData.exercises && seedData.exercises.length > 0) {
    console.log('正在导入锻炼动作...')
    for (const exercise of seedData.exercises) {
      const exists = await prisma.exercise.findUnique({
        where: { id: exercise.id },
      })

      if (!exists) {
        await prisma.exercise.create({
          data: {
            id: exercise.id,
            nameZh: exercise.nameZh,
            nameEn: exercise.nameEn,
            type: exercise.type as ExerciseType,
            descriptionZh: exercise.descriptionZh,
            descriptionEn: exercise.descriptionEn,
            mediaUrl: exercise.mediaUrl,
            videoUrl: exercise.videoUrl,
            category: exercise.category,
            isActive: exercise.isActive,
            createdBy: exercise.createdBy,
          },
        })
        console.log(`  ✅ 创建动作：${exercise.nameZh}`)
        createdCount++
      } else {
        console.log(`  ⏭️  跳过已存在的动作：${exercise.nameZh}`)
      }
    }
    console.log(`  锻炼动作导入完成\n`)
  }

  // 3. 导入康复模板
  if (seedData.rehabTemplates && seedData.rehabTemplates.length > 0) {
    console.log('正在导入康复模板...')
    for (const template of seedData.rehabTemplates) {
      const exists = await prisma.rehabTemplate.findUnique({
        where: { id: template.id },
      })

      if (!exists) {
        await prisma.rehabTemplate.create({
          data: {
            id: template.id,
            nameZh: template.nameZh,
            nameEn: template.nameEn,
            rehabType: template.rehabType,
            descriptionZh: template.descriptionZh,
            descriptionEn: template.descriptionEn,
            isActive: template.isActive,
            createdBy: template.createdBy,
            totalWeeks: template.totalWeeks,
            recoveryLevel: template.recoveryLevel,
          },
        })
        console.log(`  ✅ 创建康复模板：${template.nameZh}`)
        createdCount++

        // 导入模板关联的锻炼
        if (template.exercises && template.exercises.length > 0) {
          for (const ex of template.exercises) {
            await prisma.rehabTemplateExercise.create({
              data: {
                templateId: template.id,
                exerciseId: ex.exerciseId,
                startWeek: ex.startWeek,
                endWeek: ex.endWeek,
                dailyFrequencyZh: ex.dailyFrequencyZh,
                dailyFrequencyEn: ex.dailyFrequencyEn,
                setsRepsZh: ex.setsRepsZh,
                setsRepsEn: ex.setsRepsEn,
                durationSeconds: ex.durationSeconds,
                sortOrder: ex.sortOrder,
              },
            })
          }
          console.log(`    📋 关联 ${template.exercises.length} 个锻炼动作`)
        }

        // 导入模板描述
        if (template.descriptions && template.descriptions.length > 0) {
          for (const desc of template.descriptions) {
            await prisma.rehabTemplateDescription.create({
              data: {
                templateId: template.id,
                titleZh: desc.titleZh,
                titleEn: desc.titleEn,
                contentZh: desc.contentZh,
                contentEn: desc.contentEn,
                imageUrl: desc.imageUrl,
                videoUrl: desc.videoUrl,
                sortOrder: desc.sortOrder,
              },
            })
          }
          console.log(`    📝 添加 ${template.descriptions.length} 条描述`)
        }
      } else {
        console.log(`  ⏭️  跳过已存在的康复模板：${template.nameZh}`)
      }
    }
    console.log(`  康复模板导入完成\n`)
  }

  // 4. 导入健身模板
  if (seedData.fitnessTemplates && seedData.fitnessTemplates.length > 0) {
    console.log('正在导入健身模板...')
    for (const template of seedData.fitnessTemplates) {
      const exists = await prisma.fitnessTemplate.findUnique({
        where: { id: template.id },
      })

      if (!exists) {
        await prisma.fitnessTemplate.create({
          data: {
            id: template.id,
            nameZh: template.nameZh,
            nameEn: template.nameEn,
            difficulty: template.difficulty as Difficulty,
            descriptionZh: template.descriptionZh,
            descriptionEn: template.descriptionEn,
            totalWeeks: template.totalWeeks,
            sessionsPerWeek: template.sessionsPerWeek,
            isActive: template.isActive,
            createdBy: template.createdBy,
          },
        })
        console.log(`  ✅ 创建健身模板：${template.nameZh}`)
        createdCount++

        // 导入模板关联的锻炼
        if (template.exercises && template.exercises.length > 0) {
          for (const ex of template.exercises) {
            await prisma.fitnessTemplateExercise.create({
              data: {
                templateId: template.id,
                exerciseId: ex.exerciseId,
                weekNumber: ex.weekNumber,
                dayNumber: ex.dayNumber,
                sets: ex.sets,
                reps: ex.reps,
                weightPercent: ex.weightPercent,
                restSeconds: ex.restSeconds,
                sortOrder: ex.sortOrder,
              },
            })
          }
          console.log(`    📋 关联 ${template.exercises.length} 个锻炼动作`)
        }
      } else {
        console.log(`  ⏭️  跳过已存在的健身模板：${template.nameZh}`)
      }
    }
    console.log(`  健身模板导入完成\n`)
  }

  console.log('='.repeat(50))
  console.log('✅ 种子数据导入完成！')
  console.log('='.repeat(50))
  console.log(`📊 新增数据：${createdCount} 条`)
}

main()
  .catch((e) => {
    console.error('❌ 导入失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
