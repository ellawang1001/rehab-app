import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import { generateToken } from '../utils/token.js'

// Mock cloudinary before importing upload routes
vi.mock('../lib/cloudinary.js', () => ({
  uploadImage: vi.fn(async (_dataUri: string, _folder: string) => ({
    url: 'https://mock.cloudinary/image.jpg',
    secure_url: 'https://mock.cloudinary/image.jpg',
    public_id: 'mock/image-123',
  })),
  default: {},
  cloudinary: {},
}))

// After mock, import the routes
const { default: uploadRoutes } = await import('./upload.routes.js')

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/upload', uploadRoutes)

describe('Upload Routes', () => {
  let adminToken: string
  let userToken: string
  let adminId: string
  let userId: string

  // 一个极小的真 PNG header buffer（1x1 像素透明 PNG）
  const tinyPngBuffer = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x62, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ])

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['upload-admin@test.com', 'upload-user@test.com'] } },
    })

    const admin = await prisma.user.create({
      data: { email: 'upload-admin@test.com', passwordHash: 'fake', role: 'ADMIN' },
    })
    adminId = admin.id
    adminToken = generateToken({ userId: admin.id, email: admin.email, role: 'ADMIN' })

    const user = await prisma.user.create({
      data: { email: 'upload-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })
  })

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [adminId, userId] } } })
  })

  describe('POST /api/upload/image (单张)', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).post('/api/upload/image')
      expect(res.status).toBe(401)
    })

    it('普通用户（非管理员）返回 403', async () => {
      const res = await request(app)
        .post('/api/upload/image')
        .set('Authorization', `Bearer ${userToken}`)
        .attach('file', tinyPngBuffer, { filename: 'test.png', contentType: 'image/png' })
      expect(res.status).toBe(403)
    })

    it('管理员上传 png 成功', async () => {
      const res = await request(app)
        .post('/api/upload/image')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', tinyPngBuffer, { filename: 'test.png', contentType: 'image/png' })

      expect(res.status).toBe(200)
      expect(res.body.secure_url).toBe('https://mock.cloudinary/image.jpg')
      expect(res.body.message).toBe('上传成功')
    })

    it('没有文件返回 400', async () => {
      const res = await request(app)
        .post('/api/upload/image')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('请选择要上传的图片')
    })

    it('不允许的 MIME 类型（text/plain）返回 400', async () => {
      const textBuffer = Buffer.from('hello world')
      const res = await request(app)
        .post('/api/upload/image')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', textBuffer, { filename: 'test.txt', contentType: 'text/plain' })

      expect(res.status).toBe(400)
      expect(res.body.error).toContain('只允许上传图片')
    })

    it('不允许的 MIME（image/svg+xml）返回 400', async () => {
      const svgBuffer = Buffer.from('<svg></svg>')
      const res = await request(app)
        .post('/api/upload/image')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', svgBuffer, { filename: 'evil.svg', contentType: 'image/svg+xml' })

      expect(res.status).toBe(400)
    })

    it('MIME 正确但扩展名错误（.exe）返回 400', async () => {
      const res = await request(app)
        .post('/api/upload/image')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('file', tinyPngBuffer, { filename: 'evil.exe', contentType: 'image/png' })

      expect(res.status).toBe(400)
    })

    it('jpg/jpeg/png/webp/gif 白名单 MIME 都通过', async () => {
      const cases = [
        { filename: 'x.jpg', contentType: 'image/jpeg' },
        { filename: 'x.png', contentType: 'image/png' },
        { filename: 'x.webp', contentType: 'image/webp' },
        { filename: 'x.gif', contentType: 'image/gif' },
      ]
      for (const c of cases) {
        const res = await request(app)
          .post('/api/upload/image')
          .set('Authorization', `Bearer ${adminToken}`)
          .attach('file', tinyPngBuffer, c)
        expect(res.status).toBe(200)
      }
    })
  })

  describe('POST /api/upload/images (批量)', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).post('/api/upload/images')
      expect(res.status).toBe(401)
    })

    it('普通用户返回 403', async () => {
      const res = await request(app)
        .post('/api/upload/images')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })

    it('管理员批量上传 2 张成功', async () => {
      const res = await request(app)
        .post('/api/upload/images')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('files', tinyPngBuffer, { filename: 'a.png', contentType: 'image/png' })
        .attach('files', tinyPngBuffer, { filename: 'b.png', contentType: 'image/png' })

      expect(res.status).toBe(200)
      expect(res.body.files.length).toBe(2)
      expect(res.body.message).toContain('2')
    })

    it('无文件返回 400', async () => {
      const res = await request(app)
        .post('/api/upload/images')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('请选择要上传的图片')
    })

    it('单个文件类型错误应被 multer fileFilter 拦截 400', async () => {
      const res = await request(app)
        .post('/api/upload/images')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('files', Buffer.from('hi'), { filename: 'a.txt', contentType: 'text/plain' })

      expect(res.status).toBe(400)
    })
  })
})
