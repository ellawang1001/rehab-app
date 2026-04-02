/**
 * 从本地数据库导出种子数据
 *
 * 使用方法：
 * npx tsx scripts/export-seed.ts
 */

import { PrismaClient } from '@prisma/client'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const prisma = new PrismaClient()

async function main() {
  console.log('📦 开始导出数据...\n')

  // 导出管理员账号
  console.log('正在导出管理员账号...')
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      languagePreference: true,
    },
  })
  console.log(`  ✅ 已导出 ${admins.length} 个管理员`)

  // 导出所有锻炼动作（包括康复和健身）
  console.log('正在导出锻炼动作...')
  const exercises = await prisma.exercise.findMany({
    where: { isActive: true },
    select: {
      id: true,
      nameZh: true,
      nameEn: true,
      type: true,
      descriptionZh: true,
      descriptionEn: true,
      mediaUrl: true,
      videoUrl: true,
      createdBy: true,
    },
  })
  console.log(`  ✅ 已导出 ${exercises.length} 个锻炼动作`)

  // 导出康复模板
  console.log('正在导出康复模板...')
  const rehabTemplates = await prisma.rehabTemplate.findMany({
    where: { isActive: true },
    select: {
      id: true,
      nameZh: true,
      nameEn: true,
      rehabType: true,
      descriptionZh: true,
      descriptionEn: true,
      isActive: true,
      createdBy: true,
      totalWeeks: true,
      recoveryLevel: true,
      exercises: {
        select: {
          exerciseId: true,
          startWeek: true,
          endWeek: true,
          dailyFrequencyZh: true,
          dailyFrequencyEn: true,
          setsRepsZh: true,
          setsRepsEn: true,
          durationSeconds: true,
          sortOrder: true,
        },
      },
      descriptions: {
        select: {
          titleZh: true,
          titleEn: true,
          contentZh: true,
          contentEn: true,
          imageUrl: true,
          videoUrl: true,
          sortOrder: true,
        },
      },
    },
  })
  console.log(`  ✅ 已导出 ${rehabTemplates.length} 个康复模板`)

  // 导出健身模板
  console.log('正在导出健身模板...')
  const fitnessTemplates = await prisma.fitnessTemplate.findMany({
    where: { isActive: true },
    select: {
      id: true,
      nameZh: true,
      nameEn: true,
      difficulty: true,
      descriptionZh: true,
      descriptionEn: true,
      totalWeeks: true,
      sessionsPerWeek: true,
      isActive: true,
      createdBy: true,
      exercises: {
        select: {
          exerciseId: true,
          weekNumber: true,
          dayNumber: true,
          sets: true,
          reps: true,
          weightPercent: true,
          restSeconds: true,
          sortOrder: true,
        },
      },
    },
  })
  console.log(`  ✅ 已导出 ${fitnessTemplates.length} 个健身模板`)

  // 生成种子文件
  const seedData = {
    exportedAt: new Date().toISOString(),
    admins,
    exercises,
    rehabTemplates,
    fitnessTemplates,
  }

  // 确保目录存在
  const prismaDir = join(__dirname, '..', 'prisma')
  if (!existsSync(prismaDir)) {
    mkdirSync(prismaDir, { recursive: true })
  }

  // 写入种子文件
  const outputPath = join(prismaDir, 'seed-data.json')
  writeFileSync(outputPath, JSON.stringify(seedData, null, 2))

  console.log('\n' + '='.repeat(50))
  console.log('✅ 数据导出完成！')
  console.log('='.repeat(50))
  console.log(`📁 文件位置：${outputPath}`)
  console.log('\n数据统计:')
  console.log(`   👤 管理员账号：${admins.length} 个`)
  console.log(`   💪 锻炼动作：${exercises.length} 个`)
  console.log(`   🏥 康复模板：${rehabTemplates.length} 个`)
  console.log(`   🏋️ 健身模板：${fitnessTemplates.length} 个`)
  console.log('\n下一步:')
  console.log('   1. 检查 seed-data.json 文件内容')
  console.log('   2. 运行：npx prisma db seed (本地导入)')
  console.log('   3. 或提交到 Git 后在 Railway 运行')
}

main()
  .catch((error) => {
    console.error('❌ 导出失败:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
