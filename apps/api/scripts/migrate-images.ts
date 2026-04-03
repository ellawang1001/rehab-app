/**
 * 迁移旧图片路径到 Cloudinary
 * 将 /uploads/xxx 格式的路径替换为 Cloudinary URL
 */

import { v2 as cloudinary } from 'cloudinary'
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const prisma = new PrismaClient()

// 配置 Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

// 本地文件名到 Cloudinary URL 的映射
const localToCloudinary: Record<string, string> = {
  '/uploads/shoulder-huanrao.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199340/rehab-exercises/rehab/rehab_shoulder-huanrao.gif',
  '/uploads/shoulder-qianhou.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199342/rehab-exercises/rehab/rehab_shoulder-qianhou.gif',
  '/uploads/shoulder-cexiang.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199344/rehab-exercises/rehab/rehab_shoulder-cexiang.gif',
  '/uploads/shoulder-zhou.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199345/rehab-exercises/rehab/rehab_shoulder-zhou.gif',
  '/uploads/shoulder-rao.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199348/rehab-exercises/rehab/rehab_shoulder-rao.gif',
  '/uploads/shoulder-ting.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199351/rehab-exercises/rehab/rehab_shoulder-ting.gif',
  '/uploads/shoulder-song.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199352/rehab-exercises/rehab/rehab_shoulder-song.gif',
  '/uploads/shoulder-qianqu.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199355/rehab-exercises/rehab/rehab_shoulder-qianqu.gif',
  '/uploads/shoulder-waizhan.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199365/rehab-exercises/rehab/rehab_shoulder-waizhan.gif',
  '/uploads/shoulder-yangwo.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199368/rehab-exercises/rehab/rehab_shoulder-yangwo.gif',
  '/uploads/shoulder-neixuan.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199370/rehab-exercises/rehab/rehab_shoulder-neixuan.gif',
  '/uploads/shoulder-paoqiang1.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199372/rehab-exercises/rehab/rehab_shoulder-paoqiang1.gif',
  '/uploads/shoulder-paoqiang2.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199375/rehab-exercises/rehab/rehab_shoulder-paoqiang2.gif',
  '/uploads/shoulder-lilangqian.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199474/rehab-exercises/rehab/rehab_shoulder-lilangqian.gif',
  '/uploads/shoulder-liliangwai.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199378/rehab-exercises/rehab/rehab_shoulder-liliangwai.gif',
  '/uploads/shoulder-liliangnei.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199379/rehab-exercises/rehab/rehab_shoulder-liliangnei.gif',
  '/uploads/shoulder-liliangwaixuan.gif': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775199381/rehab-exercises/rehab/rehab_shoulder-liliangwaixuan.gif',
  '/uploads/shoulder-ice.webp': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775200353/rehab-images/rehab/rehab_shoulder-ice.webp',
  '/uploads/shoulder-protector.webp': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775200354/rehab-images/rehab/rehab_shoulder-protector.webp',
  '/uploads/shoulder-schedule.webp': 'https://res.cloudinary.com/drdtmzabt/image/upload/v1775200355/rehab-images/rehab/rehab_shoulder-schedule.webp',
}

async function main() {
  console.log('🔄 开始迁移图片路径到 Cloudinary...\n')

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    console.log('⏭️  未配置 Cloudinary，跳过迁移')
    await prisma.$disconnect()
    return
  }

  let updated = 0

  // 更新 Exercise 表
  for (const [localPath, cloudinaryUrl] of Object.entries(localToCloudinary)) {
    const result = await prisma.exercise.updateMany({
      where: {
        mediaUrl: localPath,
      },
      data: {
        mediaUrl: cloudinaryUrl,
      },
    })

    if (result.count > 0) {
      console.log(`✅ 更新 Exercise: ${localPath} -> ${result.count} 条记录`)
      updated += result.count
    }
  }

  // 更新 RehabTemplateDescription 表
  for (const [localPath, cloudinaryUrl] of Object.entries(localToCloudinary)) {
    const result = await prisma.rehabTemplateDescription.updateMany({
      where: {
        imageUrl: localPath,
      },
      data: {
        imageUrl: cloudinaryUrl,
      },
    })

    if (result.count > 0) {
      console.log(`✅ 更新 RehabTemplateDescription: ${localPath} -> ${result.count} 条记录`)
      updated += result.count
    }
  }

  console.log(`\n✨ 迁移完成！共更新 ${updated} 条记录`)
  await prisma.$disconnect()
}

main().catch((err) => {
  console.error('迁移失败:', err)
  process.exit(1)
})
