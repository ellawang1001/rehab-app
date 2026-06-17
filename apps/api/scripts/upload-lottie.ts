// 把 content/lottie/*.json 上传到对象存储，并把每个动作的 lottieUrl 改成绝对 CDN 地址。
//   - 海外（STORAGE_PROVIDER 未设置或 =cloudinary）→ Cloudinary（raw 资源）
//   - 中国（STORAGE_PROVIDER=aliyun-oss）         → 阿里云 OSS
// 为什么放 prisma/content/ 而不是 uploads/：uploads/ 被 .gitignore 忽略，
//   Railway 构建上下文会按 .gitignore 排除它，文件进不了镜像；content/ 不被忽略，能进。
// 部署时跑（用 Railway/服务器已有的存储凭据），无需本地凭据。
// 幂等：lottieUrl 已经是 http(s) 绝对地址的动作直接跳过，可重复跑。
import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const prisma = new PrismaClient()
const LOTTIE_DIR = path.join(__dirname, '..', 'prisma', 'content', 'lottie')
const PROVIDER = (process.env.STORAGE_PROVIDER || 'cloudinary').toLowerCase()

// /uploads/lottie/step_up.json → step_up（也兼容只给文件名的情况）
function slugFromUrl(url: string): string {
  return path.basename(url).replace(/\.json$/i, '')
}

async function uploadCloudinary(filePath: string, slug: string): Promise<string> {
  const { v2: cloudinary } = await import('cloudinary')
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  })
  const r = await cloudinary.uploader.upload(filePath, {
    public_id: `rehab/lottie/${slug}`,
    resource_type: 'raw',
    overwrite: true,
  })
  return r.secure_url
}

let ossClient: any = null
async function uploadOss(filePath: string, slug: string): Promise<string> {
  if (!ossClient) {
    const OSS = (await import('ali-oss')).default
    ossClient = new OSS({
      accessKeyId: process.env.ALIYUN_OSS_ACCESS_KEY_ID!,
      accessKeySecret: process.env.ALIYUN_OSS_ACCESS_KEY_SECRET!,
      bucket: process.env.ALIYUN_OSS_BUCKET!,
      region: process.env.ALIYUN_OSS_REGION!,
      secure: true,
    })
  }
  const key = `rehab/lottie/${slug}.json`
  await ossClient.put(key, filePath, { headers: { 'Content-Type': 'application/json' } })
  const host = process.env.ALIYUN_OSS_PUBLIC_HOST
  return host
    ? `https://${host}/${key}`
    : `https://${process.env.ALIYUN_OSS_BUCKET}.${process.env.ALIYUN_OSS_REGION}.aliyuncs.com/${key}`
}

async function main() {
  const exercises = await prisma.exercise.findMany({
    where: { lottieUrl: { not: null } },
    select: { id: true, lottieUrl: true },
  })
  let uploaded = 0
  let skipped = 0
  let missing = 0
  for (const ex of exercises) {
    const url = ex.lottieUrl as string
    if (/^https?:\/\//i.test(url)) {
      skipped++
      continue
    }
    const slug = slugFromUrl(url)
    const filePath = path.join(LOTTIE_DIR, `${slug}.json`)
    if (!fs.existsSync(filePath)) {
      missing++
      console.log(`  ⚠️ 缺文件: ${slug}.json`)
      continue
    }
    const cdnUrl =
      PROVIDER === 'aliyun-oss' ? await uploadOss(filePath, slug) : await uploadCloudinary(filePath, slug)
    await prisma.exercise.update({ where: { id: ex.id }, data: { lottieUrl: cdnUrl } })
    uploaded++
  }
  console.log(
    `  lottie 上传(${PROVIDER}): 新传 ${uploaded} · 跳过(已是绝对地址) ${skipped}` +
      (missing ? ` · ⚠️ 缺文件 ${missing}` : '')
  )
}

main()
  .catch((e) => {
    console.error('❌ lottie 上传失败:', e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
