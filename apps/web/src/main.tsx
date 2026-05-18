import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { persistQueryClient } from '@tanstack/react-query-persist-client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import './i18n'
import './globals.css'
import i18n from './i18n'

// 原生 iOS/Android：状态栏覆盖 WebView 并保持可见（时间/电池），
// 深色图标适配浅色头部；header 不重叠由 CSS 安全区内边距处理
if (Capacitor.isNativePlatform()) {
  import('@capacitor/status-bar')
    .then(({ StatusBar, Style }) => {
      StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {})
      // Style.Light = 浅色背景配深色图标（Capacitor 反直觉命名）
      StatusBar.setStyle({ style: Style.Light }).catch(() => {})
    })
    .catch(() => {})
}

// 根据语言更新页面标题
function updateTitle() {
  const title = i18n.language === 'zh' ? '训练记录' : 'GymLog'
  document.title = title
}

// 初始化标题
updateTitle()

// 监听语言变化
i18n.on('languageChanged', updateTitle)

// ========== 全局错误处理 - 用于调试 Safari 白屏问题 ==========
// 捕获未处理的 Promise rejection
window.addEventListener('unhandledrejection', (event) => {
  console.error('[Safari Debug] Unhandled promise rejection:', event.reason)
  // 将错误存储到 localStorage，方便通过 Mac Safari 查看
  try {
    const errors = JSON.parse(localStorage.getItem('safari-errors') || '[]')
    errors.push({
      type: 'unhandledrejection',
      message: String(event.reason),
      time: new Date().toISOString(),
    })
    localStorage.setItem('safari-errors', JSON.stringify(errors.slice(-10))) // 只保留最近 10 条
  } catch (e) {
    console.error('[Safari Debug] Failed to save error:', e)
  }
})

// 捕获全局错误
window.addEventListener('error', (event) => {
  console.error('[Safari Debug] Global error:', event.message, event.filename, event.lineno)
  try {
    const errors = JSON.parse(localStorage.getItem('safari-errors') || '[]')
    errors.push({
      type: 'error',
      message: event.message,
      source: event.filename,
      line: event.lineno,
      column: event.colno,
      time: new Date().toISOString(),
    })
    localStorage.setItem('safari-errors', JSON.stringify(errors.slice(-10)))
  } catch (e) {
    console.error('[Safari Debug] Failed to save error:', e)
  }
})
// ============================================================

// 创建 localStorage 持久化
const localStoragePersister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'rehab-app-query-cache',
})

// 优化配置：减少页面切换时的重复请求
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 分钟内数据视为新鲜，不重新请求
      gcTime: 60 * 60 * 1000, // 缓存 1 小时（平衡内存占用与跨页面复用）
      refetchOnWindowFocus: false, // 窗口聚焦时不自动刷新
      refetchOnReconnect: false, // 重连时不自动刷新
      retry: (failureCount, error: any) => {
        // 4xx 错误不重试，5xx 和网络错误重试
        if (error?.status >= 400 && error?.status < 500) return false
        return failureCount < 3
      },
      retryDelay: (attemptIndex) => {
        // 指数退避：500ms, 1000ms, 2000ms
        return Math.min(1000 * 2 ** attemptIndex, 5000)
      },
    },
    mutations: {
      retry: 1, // 失败后重试 1 次
      retryDelay: 1000,
    },
  },
})

// 持久化 QueryClient
persistQueryClient({
  queryClient,
  persister: localStoragePersister,
  maxAge: 24 * 60 * 60 * 1000, // 24 小时后过期
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
)
