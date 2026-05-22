import { describe, it, expect } from 'vitest'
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
