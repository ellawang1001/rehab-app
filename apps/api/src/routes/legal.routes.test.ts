import { describe, it, expect, afterEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import legalRoutes from './legal.routes.js'

const app = express()
app.use('/', legalRoutes)

const MEDICAL_WORDS = ['康复', '医疗', '治疗', '医生', '患者', 'rehab', 'rehabilitation', 'medical', 'patient']

describe('GET /privacy', () => {
  it('返回 200 + HTML', async () => {
    const res = await request(app).get('/privacy')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
  })

  it('英文标题 + 联系邮箱，且不含任何中文', async () => {
    const res = await request(app).get('/privacy')
    expect(res.text).toContain('Privacy Policy')
    expect(res.text).toContain('legal@gymlog.cn')
    // 纯英文页：不应出现中文字符
    expect(/[一-鿿]/.test(res.text)).toBe(false)
  })

  it('不含医疗类敏感词（中英文）', async () => {
    const res = await request(app).get('/privacy')
    const lower = res.text.toLowerCase()
    for (const w of MEDICAL_WORDS) {
      expect(lower).not.toContain(w.toLowerCase())
    }
  })
})

describe('GET /terms', () => {
  it('返回 200 + HTML，英文标题，无中文', async () => {
    const res = await request(app).get('/terms')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.text).toContain('Terms of Service')
    expect(/[一-鿿]/.test(res.text)).toBe(false)
  })

  it('不含医疗类敏感词（中英文）', async () => {
    const res = await request(app).get('/terms')
    const lower = res.text.toLowerCase()
    for (const w of MEDICAL_WORDS) {
      expect(lower).not.toContain(w.toLowerCase())
    }
  })
})

describe('GET /support', () => {
  it('返回 200 + HTML，含标题与联系邮箱，无中文', async () => {
    const res = await request(app).get('/support')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.text).toContain('GymLog Support')
    expect(res.text).toContain('legal@gymlog.cn')
    expect(/[一-鿿]/.test(res.text)).toBe(false)
  })

  it('不含医疗类敏感词（中英文）', async () => {
    const res = await request(app).get('/support')
    const lower = res.text.toLowerCase()
    for (const w of MEDICAL_WORDS) {
      expect(lower).not.toContain(w.toLowerCase())
    }
  })
})

describe('GET /home (中文落地页)', () => {
  it('返回 200 + HTML，含品牌名', async () => {
    const res = await request(app).get('/home')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.text).toContain('GymLog 训练记录')
  })

  it('不含医疗类敏感词', async () => {
    const res = await request(app).get('/home')
    const lower = res.text.toLowerCase()
    for (const w of MEDICAL_WORDS) {
      expect(lower).not.toContain(w.toLowerCase())
    }
  })
})

describe('备案号底栏（按 ICP_NUMBER 环境变量渲染）', () => {
  afterEach(() => {
    delete process.env.ICP_NUMBER
    delete process.env.PUBLIC_SECURITY_NUMBER
  })

  it('未设 ICP_NUMBER 时不显示备案号（海外部署）', async () => {
    const res = await request(app).get('/home')
    expect(res.text).not.toContain('beian.miit.gov.cn')
  })

  it('设了 ICP_NUMBER 时落地页底部展示备案号 + 工信部链接', async () => {
    process.env.ICP_NUMBER = '浙ICP备2026034782号-1'
    const res = await request(app).get('/home')
    expect(res.text).toContain('浙ICP备2026034782号-1')
    expect(res.text).toContain('https://beian.miit.gov.cn/')
  })

  it('设了公安号时同时展示公安备案 + 公安部链接', async () => {
    process.env.ICP_NUMBER = '浙ICP备2026034782号-1'
    process.env.PUBLIC_SECURITY_NUMBER = '浙公网安备 33010502001234 号'
    const res = await request(app).get('/privacy')
    expect(res.text).toContain('浙公网安备 33010502001234 号')
    expect(res.text).toContain('https://beian.mps.gov.cn/')
  })
})
