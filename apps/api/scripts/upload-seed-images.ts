/**
 * 上传种子图片到 Cloudinary
 *
 * 使用方法：
 * npx tsx scripts/upload-seed-images.ts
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

// 种子数据中的图片映射 - 使用 ID 更准确
const imageMappings = [
  { local: 'shoulder-huanrao.gif', id: 'cmngxsdjy0000cqwea23ny6ia' },
  { local: 'shoulder-qianhou.gif', id: 'cmngxyaqm0001cqweqd9zybaq' },
  { local: 'shoulder-cexiang.gif', id: 'cmngxzhwk0002cqwed6ssskxz' },
  { local: 'shoulder-zhou.gif', id: 'cmngy0qku0003cqweqbaclg58' },
  { local: 'shoulder-rao.gif', id: 'cmngy27040004cqwe26s90v2f' },
  { local: 'shoulder-ting.gif', id: 'cmngy2tt30005cqwe16v9ta9g' },
  { local: 'shoulder-song.gif', id: 'cmngy43co0006cqwebqpckfyc' },
  { local: 'shoulder-qianqu.gif', id: 'cmngy4f2e0007cqwe74h2l337' },
  { local: 'shoulder-waizhan.gif', id: 'cmngy8yvx0008cqwew6hepg95' },
  { local: 'shoulder-yangwo.gif', id: 'cmngya6f00009cqwe05led3q8' },
  { local: 'shoulder-neixuan.gif', id: 'cmngyb9af000acqwejq9nkame' },
  { local: 'shoulder-paoqiang1.gif', id: 'cmngyd613000bcqwe12x0k834' },
  { local: 'shoulder-paoqiang2.gif', id: 'cmngydwhr000ccqwe67646102' },
  { local: 'shoulder-lilangqian.gif', id: 'cmngyf55x000dcqwe4034b187' },
  { local: 'shoulder-liliangwai.gif', id: 'cmngyg7x7000ecqwe8q93xjys' },
  { local: 'shoulder-liliangnei.gif', id: 'cmngygqt3000fcqwe8m048f2u' },
  { local: 'shoulder-liliangwaixuan.gif', id: 'cmngyht8s000gcqwe2yc82s09' },
]

async function uploadImage(filePath: string, publicId: string): Promise<string> {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      public_id: `rehab/${publicId}`,
      folder: 'rehab-exercises',
      resource_type: 'auto',
    })
    return result.secure_url
  } catch (error) {
    console.error(`上传失败 ${filePath}:`, error)
    throw error
  }
}

async function main() {
  console.log('🚀 开始上传种子图片到 Cloudinary...\n')

  const uploadsDir = path.join(__dirname, '..', 'uploads')

  for (const mapping of imageMappings) {
    const localPath = path.join(uploadsDir, mapping.local)

    if (!fs.existsSync(localPath)) {
      console.log(`⏭️  跳过（文件不存在）: ${mapping.local}`)
      continue
    }

    try {
      // 上传到 Cloudinary
      const publicId = `rehab_${path.basename(mapping.local, path.extname(mapping.local))}`
      const cloudinaryUrl = await uploadImage(localPath, publicId)

      console.log(`✅ 上传成功：${mapping.name}`)
      console.log(`   URL: ${cloudinaryUrl}`)

      // 更新数据库中的记录
      await prisma.exercise.update({
        where: {
          id: mapping.id,
        },
        data: {
          mediaUrl: cloudinaryUrl,
        },
      })

      console.log(`   📝 数据库已更新\n`)
    } catch (error) {
      console.error(`❌ 上传失败 ${mapping.name}:`, error)
    }
  }

  console.log('✨ 图片上传完成！')
  await prisma.$disconnect()
}

main().catch(console.error)
