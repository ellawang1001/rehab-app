/**
 * 更新最后两个爬墙图片的 URL
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔄 更新爬墙图片 URL...\n')

  // 前屈爬墙 - 人正对墙壁
  const result1 = await prisma.exercise.updateMany({
    where: {
      nameZh: {
        contains: '前屈爬墙'
      }
    },
    data: {
      mediaUrl: 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199372/rehab-exercises/rehab/rehab_shoulder-paoqiang1.gif',
    },
  })
  console.log(`✅ 更新前屈爬墙：${result1.count} 条`)

  // 外展爬墙 - 人侧对墙壁
  const result2 = await prisma.exercise.updateMany({
    where: {
      nameZh: {
        contains: '外展爬墙'
      }
    },
    data: {
      mediaUrl: 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199375/rehab-exercises/rehab/rehab_shoulder-paoqiang2.gif',
    },
  })
  console.log(`✅ 更新外展爬墙：${result2.count} 条`)

  console.log('\n✨ 完成！')
  await prisma.$disconnect()
}

main().catch(console.error)
