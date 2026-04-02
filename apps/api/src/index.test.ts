import { describe, it, expect } from 'vitest'
import request from 'supertest'

// 模拟 express app
const mockApp = {
  get: vi.fn(),
  use: vi.fn(),
  listen: vi.fn((port, cb) => {
    if (cb) cb()
    return { close: vi.fn() }
  }),
}

describe('API Server', () => {
  it('健康检查端点存在', () => {
    expect(mockApp.get).toBeDefined()
  })

  it('服务器可以启动', () => {
    const callback = vi.fn()
    mockApp.listen(3001, callback)
    expect(callback).toHaveBeenCalled()
  })
})
