import type { StorageProvider, UploadResult } from './types.js'

/**
 * 阿里云 OSS 存储实现（国内部署用）。
 *
 * 依赖：`ali-oss` npm 包
 * 环境变量：
 * - ALIYUN_OSS_ACCESS_KEY_ID
 * - ALIYUN_OSS_ACCESS_KEY_SECRET
 * - ALIYUN_OSS_BUCKET           例如 "gymlog-cn"
 * - ALIYUN_OSS_REGION           例如 "oss-cn-hangzhou"
 * - ALIYUN_OSS_PUBLIC_HOST      可选，自定义公网访问域名（如 "cdn.gymlog.cn"）
 *
 * 首次调用时才初始化 OSS 客户端（lazy init），
 * 避免海外部署时加载这个 provider 报错。
 */

let clientPromise: Promise<any> | null = null

async function getClient(): Promise<any> {
  if (clientPromise) return clientPromise

  clientPromise = (async () => {
    const required = [
      'ALIYUN_OSS_ACCESS_KEY_ID',
      'ALIYUN_OSS_ACCESS_KEY_SECRET',
      'ALIYUN_OSS_BUCKET',
      'ALIYUN_OSS_REGION',
    ]
    const missing = required.filter((k) => !process.env[k])
    if (missing.length > 0) {
      throw new Error(
        `阿里云 OSS 缺少环境变量: ${missing.join(', ')}。请在部署时配置。`
      )
    }

    // 动态 import：避免海外部署未安装 ali-oss 时引用报错
    const OSS = (await import('ali-oss')).default

    return new OSS({
      accessKeyId: process.env.ALIYUN_OSS_ACCESS_KEY_ID!,
      accessKeySecret: process.env.ALIYUN_OSS_ACCESS_KEY_SECRET!,
      bucket: process.env.ALIYUN_OSS_BUCKET!,
      region: process.env.ALIYUN_OSS_REGION!,
      secure: true, // 强制 HTTPS
    })
  })()

  return clientPromise
}

/**
 * 把 "data:image/png;base64,..." 拆成 { mime, ext, buffer }
 */
function parseDataUri(dataUri: string): { mime: string; ext: string; buffer: Buffer } {
  const matches = dataUri.match(/^data:([^;]+);base64,(.+)$/)
  if (!matches) {
    throw new Error('Invalid image data URI')
  }
  const mime = matches[1]
  const buffer = Buffer.from(matches[2], 'base64')
  // 常见 MIME → 扩展名
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'video/mp4': 'mp4',
    'video/webm': 'webm',
  }
  const ext = extMap[mime] || 'bin'
  return { mime, ext, buffer }
}

async function uploadImage(fileBase64: string, folder: string): Promise<UploadResult> {
  const client = await getClient()
  const { ext, buffer } = parseDataUri(fileBase64)

  const timestamp = Date.now()
  const randomId = Math.random().toString(36).substring(2, 12)
  const objectKey = `rehab/${folder}/${timestamp}_${randomId}.${ext}`

  await client.put(objectKey, buffer)

  // 访问 URL
  // 优先用自定义 CDN 域名（如 cdn.gymlog.cn），否则用默认 OSS 访问域名
  const publicHost = process.env.ALIYUN_OSS_PUBLIC_HOST
  let url: string
  if (publicHost) {
    url = `https://${publicHost}/${objectKey}`
  } else {
    // 默认访问格式：https://<bucket>.<region>.aliyuncs.com/<objectKey>
    const bucket = process.env.ALIYUN_OSS_BUCKET!
    const region = process.env.ALIYUN_OSS_REGION!
    url = `https://${bucket}.${region}.aliyuncs.com/${objectKey}`
  }

  return {
    url,
    secure_url: url,
    public_id: objectKey,
  }
}

async function deleteImage(publicId: string): Promise<void> {
  const client = await getClient()
  await client.delete(publicId)
}

export const aliyunOssProvider: StorageProvider = {
  uploadImage,
  deleteImage,
}
