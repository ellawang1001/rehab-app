import { defineConfig } from 'vitest/config'
import dotenv from 'dotenv'

// 加载测试环境的环境变量
dotenv.config({ path: '.env' })

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    root: './src',
    include: ['**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'tests/'],
    },
  },
})
