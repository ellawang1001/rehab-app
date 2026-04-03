/**
 * 检查所有可能包含旧图片路径的地方
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔍 检查数据库中的旧图片路径...\n')

  // 检查 Exercise 表
  const exercises = await prisma.exercise.findMany({
    where: {
      OR: [
        { mediaUrl: { contains: '/uploads/' } },
        { videoUrl: { contains: '/uploads/' } }
      ]
    },
    select: {
      id: true,
      nameZh: true,
      mediaUrl: true,
      videoUrl: true,
    },
  })

  if (exercises.length > 0) {
    console.log(`❌ Exercise 表中有 ${exercises.length} 条记录使用旧路径:\n`)
    for (const ex of exercises) {
      console.log(`  ${ex.nameZh}`)
      console.log(`     mediaUrl: ${ex.mediaUrl}`)
      console.log(`     videoUrl: ${ex.videoUrl}\n`)
    }
  } else {
    console.log('✅ Exercise 表：所有图片路径已更新')
  }

  // 检查 RehabTemplateDescription 表
  const descriptions = await prisma.rehabTemplateDescription.findMany({
    where: {
      imageUrl: { contains: '/uploads/' }
    },
    select: {
      id: true,
      titleZh: true,
      imageUrl: true,
    },
  })

  if (descriptions.length > 0) {
    console.log(`\n❌ RehabTemplateDescription 表中有 ${descriptions.length} 条记录使用旧路径:\n`)
    for (const desc of descriptions) {
      console.log(`  ${desc.titleZh || '无标题'}`)
      console.log(`     imageUrl: ${desc.imageUrl}\n`)
    }
  } else {
    console.log('\n✅ RehabTemplateDescription 表：所有图片路径已更新')
  }

  // 检查 RehabTemplate 表
  const templates = await prisma.rehabTemplate.findMany({
    where: {
      descriptionZh: { contains: '/uploads/' }
    },
    select: {
      id: true,
      nameZh: true,
      descriptionZh: true,
    },
  })

  if (templates.length > 0) {
    console.log(`\n❌ RehabTemplate 表中有 ${templates.length} 条记录使用旧路径`)
  } else {
    console.log('\n✅ RehabTemplate 表：所有图片路径已更新')
  }

  await prisma.$disconnect()
}

main().catch(console.error)
