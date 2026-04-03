/**
 * 打印所有 Exercise 的 mediaUrl
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('📋 所有 Exercise 的图片 URL:\n')

  const exercises = await prisma.exercise.findMany({
    select: {
      nameZh: true,
      mediaUrl: true,
    },
  })

  for (const ex of exercises) {
    const isCloudinary = ex.mediaUrl?.includes('cloudinary.com')
    const icon = isCloudinary ? '✅' : '❌'
    console.log(`${icon} ${ex.nameZh}`)
    console.log(`   ${ex.mediaUrl}\n`)
  }

  await prisma.$disconnect()
}

main().catch(console.error)
