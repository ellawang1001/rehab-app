import { describe, it, expect, beforeEach, vi } from 'vitest'
import { hashPassword, verifyPassword, generateToken, verifyToken } from './token.js'

describe('Token Utils', () => {
  describe('hashPassword & verifyPassword', () => {
    it('应该正确哈希和验证密码', async () => {
      const password = 'TestPassword123!'
      const hashed = await hashPassword(password)

      expect(hashed).toBeDefined()
      expect(hashed).not.toBe(password)

      const isValid = await verifyPassword(password, hashed)
      expect(isValid).toBe(true)
    })

    it('应该拒绝错误的密码', async () => {
      const password = 'TestPassword123!'
      const wrongPassword = 'WrongPassword456!'
      const hashed = await hashPassword(password)

      const isValid = await verifyPassword(wrongPassword, hashed)
      expect(isValid).toBe(false)
    })
  })

  describe('generateToken & verifyToken', () => {
    it('应该生成和验证令牌', () => {
      const payload = {
        userId: 'test-user-id',
        email: 'test@example.com',
        role: 'USER',
      }

      const token = generateToken(payload)
      expect(token).toBeDefined()

      const decoded = verifyToken(token)
      expect(decoded).toEqual(payload)
    })

    it('应该拒绝无效的令牌', () => {
      const invalidToken = 'invalid-token-string'
      const decoded = verifyToken(invalidToken)
      expect(decoded).toBeNull()
    })

    it('令牌应该包含正确的用户信息', () => {
      const payload = {
        userId: 'user-123',
        email: 'user@example.com',
        role: 'ADMIN',
      }

      const token = generateToken(payload)
      const decoded = verifyToken(token)

      expect(decoded?.userId).toBe('user-123')
      expect(decoded?.email).toBe('user@example.com')
      expect(decoded?.role).toBe('ADMIN')
    })
  })
})
