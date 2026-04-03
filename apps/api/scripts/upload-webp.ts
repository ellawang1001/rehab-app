/**
 * 上传 .webp 图片到 Cloudinary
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

async function uploadImage(filePath: string, publicId: string): Promise<string> {
  const result = await cloudinary.uploader.upload(filePath, {
    public_id: `rehab/${publicId}`,
    folder: 'rehab-images',
    resource_type: 'auto',
  })
  return result.secure_url
}

async function main() {
  console.log('🚀 上传 .webp 图片到 Cloudinary...\n')

  const uploadsDir = path.join(__dirname, '..', 'uploads')
  const webpFiles = ['shoulder-ice.webp', 'shoulder-protector.webp', 'shoulder-schedule.webp']

  for (const file of webpFiles) {
    const localPath = path.join(uploadsDir, file)

    if (!fs.existsSync(localPath)) {
      console.log(`⏭️  跳过（文件不存在）: ${file}`)
      continue
    }

    try {
      const publicId = `rehab_${path.basename(file, '.webp')}`
      const cloudinaryUrl = await uploadImage(localPath, publicId)

      console.log(`✅ 上传成功：${file}`)
      console.log(`   URL: ${cloudinaryUrl}\n`)

      // 更新康复模板描述中的图片
      const result = await prisma.rehabTemplateDescription.updateMany({
        where: {
          imageUrl: {
            contains: `/uploads/${file}`
          }
        },
        data: {
          imageUrl: cloudinaryUrl,
        },
      })

      if (result.count > 0) {
        console.log(`   📝 更新了 ${result.count} 条数据库记录\n`)
      } else {
        console.log(`   ℹ️  数据库中没有引用此图片的记录\n`)
      }
    } catch (error) {
      console.error(`❌ 上传失败 ${file}:`, error)
    }
  }

  console.log('✨ 图片上传完成！')
  await prisma.$disconnect()
}

main().catch(console.error)
