/**
 * 更新剩余图片的 URL 到 Cloudinary
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// 已上传的 Cloudinary URL
const cloudinaryUrls: Record<string, string> = {
  'shoulder-huanrao.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199340/rehab-exercises/rehab/rehab_shoulder-huanrao.gif',
  'shoulder-qianhou.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199342/rehab-exercises/rehab/rehab_shoulder-qianhou.gif',
  'shoulder-cexiang.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199344/rehab-exercises/rehab/rehab_shoulder-cexiang.gif',
  'shoulder-zhou.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199345/rehab-exercises/rehab/rehab_shoulder-zhou.gif',
  'shoulder-rao.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199348/rehab-exercises/rehab/rehab_shoulder-rao.gif',
  'shoulder-ting.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199351/rehab-exercises/rehab/rehab_shoulder-ting.gif',
  'shoulder-song.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199352/rehab-exercises/rehab/rehab_shoulder-song.gif',
  'shoulder-qianqu.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199355/rehab-exercises/rehab/rehab_shoulder-qianqu.gif',
  'shoulder-waizhan.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199365/rehab-exercises/rehab/rehab_shoulder-waizhan.gif',
  'shoulder-yangwo.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199368/rehab-exercises/rehab/rehab_shoulder-yangwo.gif',
  'shoulder-neixuan.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199370/rehab-exercises/rehab/rehab_shoulder-neixuan.gif',
  'shoulder-paoqiang1.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199372/rehab-exercises/rehab/rehab_shoulder-paoqiang1.gif',
  'shoulder-paoqiang2.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199375/rehab-exercises/rehab/rehab_shoulder-paoqiang2.gif',
  'shoulder-lilangqian.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199474/rehab-exercises/rehab/rehab_shoulder-lilangqian.gif',
  'shoulder-liliangwai.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199378/rehab-exercises/rehab/rehab_shoulder-liliangwai.gif',
  'shoulder-liliangnei.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199379/rehab-exercises/rehab/rehab_shoulder-liliangnei.gif',
  'shoulder-liliangwaixuan.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199381/rehab-exercises/rehab/rehab_shoulder-liliangwaixuan.gif',
}

// 文件名和名称的映射
const fileToName: Record<string, string[]> = {
  'shoulder-qianhou.gif': ['钟摆样运动 - 前后向钟摆', '钟摆样运动 - 前后向钟摆'],
  'shoulder-cexiang.gif': ['钟摆样运动 - 侧向钟摆', '钟摆样运动 - 侧向钟摆'],
  'shoulder-paoqiang1.gif': ['前屈爬墙 - 人正对墙壁', '前屈爬墙 - 人正对墙壁'],
  'shoulder-paoqiang2.gif': ['外展爬墙 - 人侧对墙壁', '外展爬墙 - 人侧对墙壁'],
  'shoulder-lilangqian.gif': ['肩关节力量训练 - 前屈', '肩关节力量训练 - 前屈'],
  'shoulder-liliangwai.gif': ['肩关节力量训练 - 外展', '肩关节力量训练 - 外展'],
  'shoulder-liliangnei.gif': ['肩关节力量训练 - 内旋', '肩关节力量训练 - 内旋'],
  'shoulder-liliangwaixuan.gif': ['肩关节力量训练 - 外旋', '肩关节力量训练 - 外旋'],
}

async function main() {
  console.log('🔄 更新剩余图片 URL...\n')

  let updated = 0
  let skipped = 0

  for (const [file, names] of Object.entries(fileToName)) {
    const url = cloudinaryUrls[file]

    for (const name of names) {
      const result = await prisma.exercise.updateMany({
        where: {
          nameZh: {
            contains: name.substring(0, 5), // 用前 5 个字符模糊匹配
          },
        },
        data: {
          mediaUrl: url,
        },
      })

      if (result.count > 0) {
        console.log(`✅ 更新：${name}`)
        console.log(`   ${url.substring(0, 80)}...\n`)
        updated++
        break
      }
    }
  }

  console.log(`✨ 完成！更新了 ${updated} 条记录，跳过 ${skipped} 条`)
  await prisma.$disconnect()
}

main().catch(console.error)
