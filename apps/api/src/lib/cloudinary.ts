import { v2 as cloudinary } from 'cloudinary'
import * as path from 'path'
import fs from 'fs-extra'

// 判断是否使用本地存储（开发环境且未配置 Cloudinary）
const useLocalStorage = process.env.NODE_ENV === 'development' && !process.env.CLOUDINARY_API_KEY

// 配置 Cloudinary（仅在生产环境使用）
if (!useLocalStorage) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })
}

// 本地上传目录
const LOCAL_UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'

/**
 * 上传图片（本地开发使用本地存储，生产环境使用 Cloudinary）
 */
export async function uploadImage(
  fileBase64: string,
  folder: string = 'rehab'
): Promise<{
  url: string
  public_id: string
  secure_url: string
}> {
  // 本地开发环境：保存到本地文件系统
  if (useLocalStorage) {
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const fileName = `${timestamp}_${randomId}.jpg`
    const uploadPath = path.join(process.cwd(), LOCAL_UPLOAD_DIR, folder)
    const filePath = path.join(uploadPath, fileName)

    // 确保目录存在
    await fs.mkdir(uploadPath, { recursive: true })

    // 解析 base64 数据
    const matches = fileBase64.match(/^data:(image\/\w+);base64,(.+)$/)
    if (!matches) {
      throw new Error('Invalid image data')
    }

    const imageBuffer = Buffer.from(matches[2], 'base64')
    await fs.writeFile(filePath, imageBuffer)

    // 生成本地访问 URL（相对于 API 服务器）
    const localUrl = `/uploads/${folder}/${fileName}`

    return {
      url: localUrl,
      public_id: fileName,
      secure_url: localUrl,
    }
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

/**
 * 删除图片
 */
export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId)
}

export { cloudinary }
export default cloudinary
