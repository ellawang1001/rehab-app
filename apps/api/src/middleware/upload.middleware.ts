import multer from 'multer'
import path from 'path'
import fs from 'fs'

// 确保 uploads 目录存在
const uploadsDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// 确保视频目录存在
const videosDir = path.join(uploadsDir, 'videos')
if (!fs.existsSync(videosDir)) {
  fs.mkdirSync(videosDir, { recursive: true })
}

// 存储配置 - 保留原始文件名
const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    // 视频存放到 videos 子目录
    const isVideo = file.mimetype.startsWith('video/')
    cb(null, isVideo ? videosDir : uploadsDir)
  },
  filename: (_req, file, cb) => {
    // 直接使用原始文件名
    cb(null, file.originalname)
  },
})

// 文件过滤 - 允许图片和视频
const fileFilter = (_req: any, file: any, cb: any) => {
  const isImage = file.mimetype.startsWith('image/')
  const isVideo = file.mimetype.startsWith('video/')

  if (isImage || isVideo) {
    cb(null, true)
  } else {
    cb(new Error('只允许上传图片或视频文件'))
  }
}

export const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB 限制
  },
  fileFilter,
})
