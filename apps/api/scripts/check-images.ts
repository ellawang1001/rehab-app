/**
 * 检查数据库中还有哪些图片 URL 没更新
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('📋 检查未更新的图片 URL...\n')

  const exercises = await prisma.exercise.findMany({
    where: {
      mediaUrl: {
        not: {
          contains: 'cloudinary.com'
        }
      }
    },
    select: {
      id: true,
      nameZh: true,
      mediaUrl: true,
    },
  })

  console.log(`共 ${exercises.length} 个动作的图片 URL 还是旧路径:\n`)

  for (const ex of exercises) {
    console.log(`❌ ${ex.nameZh}`)
    console.log(`   ${ex.mediaUrl}\n`)
  }

  await prisma.$disconnect()
}

main().catch(console.error)
