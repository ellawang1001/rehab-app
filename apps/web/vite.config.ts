import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), {
    name: 'overseas-html-title',
    transformIndexHtml(html) {
      return mode === 'production.overseas'
        ? html.replace('<title>训练记录</title>', '<title>GymLog</title>')
        : html
    },
  }],
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  define: {
    'process.env': {},
  },
  // 性能优化：代码分割配置
  build: {
    // 单 chunk 大小限制，触发分割
    chunkSizeWarningLimit: 500,
    // 禁用 gzip 压缩大小报告（加速构建）
    reportCompressedSize: false,
    // Rollup 输出配置
    rollupOptions: {
      output: {
        // 手动配置 chunk 分割
        manualChunks: {
          // React 核心库 - 最基础依赖
          'react-vendor': ['react', 'react-dom', 'react/jsx-runtime'],
          // React Router - 路由核心
          'router-vendor': ['react-router-dom'],
          // React Query - 数据获取
          'react-query': ['@tanstack/react-query'],
          // 动画库
          'framer-motion': ['framer-motion'],
          // UI 组件库 - Radix Primitives
          'ui-vendor': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-select',
            '@radix-ui/react-tabs',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-toast',
            '@radix-ui/react-switch',
            '@radix-ui/react-progress',
            '@radix-ui/react-avatar',
            '@radix-ui/react-checkbox',
            '@radix-ui/react-label',
            '@radix-ui/react-scroll-area',
            '@radix-ui/react-separator',
            '@radix-ui/react-slot',
          ],
          // 工具库
          'utils-vendor': [
            'date-fns',
            'zod',
            'class-variance-authority',
            'clsx',
            'tailwind-merge',
          ],
          // 图表库 - 按需加载
          'charts': ['recharts'],
          // HTTP 客户端
          'http': ['axios'],
        },
      },
    },
  },
  // 优化依赖预构建
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@tanstack/react-query',
      'framer-motion',
    ],
    exclude: [
      // 排除大型不常用依赖
      'recharts',
    ],
  },
}))
