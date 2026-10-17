import { queryClient, resetUserCache } from './lib/query-client'
import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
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
  document.documentElement.lang = i18n.resolvedLanguage || 'en'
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

// Private query data is cached only in memory and cleared when identity changes.
try { localStorage.removeItem('rehab-app-query-cache') } catch {}
window.addEventListener('storage', event => {
  if (event.key === 'auth_token' || event.key === null) {
    resetUserCache()
    window.location.reload()
  }
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
)
