import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import siteInfoRoutes from './site-info.routes.js'

const app = express()
app.use('/api/site-info', siteInfoRoutes)

describe('GET /api/site-info', () => {
  // 测试隔离：保存原 env，每个测试结束后还原
  const originalEnv = { ...process.env }

  beforeEach(() => {
    delete process.env.COMPANY_NAME
    delete process.env.ICP_NUMBER
    delete process.env.PUBLIC_SECURITY_NUMBER
    delete process.env.DATA_RESIDENCY_CN
    delete process.env.VITE_APP_REGION
  })

  afterEach(() => {
    process.env = { ...originalEnv }
  })

  it('环境变量未设置时返回海外版默认结构（所有字段空 / overseas）', async () => {
    const res = await request(app).get('/api/site-info')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      region: 'overseas',
      company: { name: null },
      icp: { number: null, publicSecurityNumber: null },
      dataResidencyCn: false,
    })
  })

  it('设了 ICP_NUMBER 时 region 自动判定为 cn', async () => {
    process.env.ICP_NUMBER = '浙ICP备2026xxxxxxx号-1'

    const res = await request(app).get('/api/site-info')

    expect(res.status).toBe(200)
    expect(res.body.region).toBe('cn')
    expect(res.body.icp.number).toBe('浙ICP备2026xxxxxxx号-1')
  })

  it('VITE_APP_REGION 优先级高于 ICP_NUMBER 推断', async () => {
    // ICP 没设但 region 显式声明 cn → 应保持声明
    process.env.VITE_APP_REGION = 'cn'

    const res = await request(app).get('/api/site-info')

    expect(res.body.region).toBe('cn')
  })

  it('完整国内部署：所有字段都返回', async () => {
    process.env.COMPANY_NAME = '杭州训记科技有限公司'
    process.env.ICP_NUMBER = '浙ICP备2026xxxxxxx号-1'
    process.env.PUBLIC_SECURITY_NUMBER = '浙公网安备 33010xxxxxxxxxx 号'
    process.env.DATA_RESIDENCY_CN = 'true'

    const res = await request(app).get('/api/site-info')

    expect(res.body).toEqual({
      region: 'cn',
      company: { name: '杭州训记科技有限公司' },
      icp: {
        number: '浙ICP备2026xxxxxxx号-1',
        publicSecurityNumber: '浙公网安备 33010xxxxxxxxxx 号',
      },
      dataResidencyCn: true,
    })
  })

  it('DATA_RESIDENCY_CN 非 "true" 字符串都判定为 false（防止误判）', async () => {
    process.env.DATA_RESIDENCY_CN = 'TRUE'  // 大写也不算
    let res = await request(app).get('/api/site-info')
    expect(res.body.dataResidencyCn).toBe(false)

    process.env.DATA_RESIDENCY_CN = '1'
    res = await request(app).get('/api/site-info')
    expect(res.body.dataResidencyCn).toBe(false)

    process.env.DATA_RESIDENCY_CN = 'true'
    res = await request(app).get('/api/site-info')
    expect(res.body.dataResidencyCn).toBe(true)
  })
})
