import { v2 as cloudinary } from 'cloudinary'
import * as path from 'path'
import fs from 'fs-extra'
import type { StorageProvider, UploadResult } from './types.js'

/**
 * Cloudinary 存储实现（海外部署用）。
 *
 * 当 NODE_ENV=development 且未配置 CLOUDINARY_API_KEY 时，
 * 自动降级到本地文件系统（避免开发环境依赖云服务）。
 */

const useLocalStorage =
  process.env.NODE_ENV === 'development' && !process.env.CLOUDINARY_API_KEY

if (!useLocalStorage) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })
}

const LOCAL_UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'

async function uploadImage(fileBase64: string, folder: string): Promise<UploadResult> {
  // 开发环境降级：保存到本地文件系统
  if (useLocalStorage) {
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const fileName = `${timestamp}_${randomId}.jpg`
    const uploadPath = path.join(process.cwd(), LOCAL_UPLOAD_DIR, folder)
    const filePath = path.join(uploadPath, fileName)

    await fs.mkdir(uploadPath, { recursive: true })

    const matches = fileBase64.match(/^data:(image\/\w+);base64,(.+)$/)
    if (!matches) {
      throw new Error('Invalid image data')
    }

    const imageBuffer = Buffer.from(matches[2], 'base64')
    await fs.writeFile(filePath, imageBuffer)

    const localUrl = `/uploads/${folder}/${fileName}`
    return { url: localUrl, secure_url: localUrl, public_id: fileName }
  }

  // 生产环境：上传到 Cloudinary
  const result = await cloudinary.uploader.upload(fileBase64, {
    folder: `rehab/${folder}`,
    resource_type: 'image',
  })

  return {
    url: result.secure_url,
    public_id: result.public_id,
    secure_url: result.secure_url,
  }
}

async function deleteImage(publicId: string): Promise<void> {
  if (useLocalStorage) {
    // 本地文件：尝试删除，失败忽略
    const files = await fs
      .readdir(path.join(process.cwd(), LOCAL_UPLOAD_DIR), { recursive: true })
      .catch(() => [] as string[])
    for (const f of files) {
      if (typeof f === 'string' && f.endsWith(publicId)) {
        await fs.unlink(path.join(process.cwd(), LOCAL_UPLOAD_DIR, f)).catch(() => {})
      }
    }
    return
  }
  await cloudinary.uploader.destroy(publicId)
}

export const cloudinaryProvider: StorageProvider = {
  uploadImage,
  deleteImage,
}

// 兼容暴露（某些老代码可能直接 import { cloudinary }）
export { cloudinary }
