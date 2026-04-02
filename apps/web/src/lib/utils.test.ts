import { describe, it, expect } from 'vitest'
import { cn } from '@/lib/utils'

describe('utils', () => {
  describe('cn', () => {
    it('合并类名', () => {
      expect(cn('foo', 'bar')).toBe('foo bar')
    })

    it('处理假值', () => {
      expect(cn('foo', false, null, undefined, 'bar')).toBe('foo bar')
    })

    it('处理条件类名', () => {
      expect(cn('foo', true && 'active', false && 'inactive')).toBe('foo active')
    })
  })
})
