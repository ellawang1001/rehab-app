import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { persistQueryClient } from '@tanstack/react-query-persist-client'
import App from './App'
import './i18n'
import './globals.css'
import i18n from './i18n'

// 根据语言更新页面标题
function updateTitle() {
  const title = i18n.language === 'zh' ? '康复助手' : 'Rehab Assistant'
  document.title = title
}

// 初始化标题
updateTitle()

// 监听语言变化
i18n.on('languageChanged', updateTitle)

// 创建 localStorage 持久化
const localStoragePersister = createSyncStoragePersister({
  storage: window.localStorage,
  key: 'rehab-app-query-cache',
})

// 优化配置：减少页面切换时的重复请求
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000, // 10 分钟内数据视为新鲜，不重新请求
      gcTime: 24 * 60 * 60 * 1000, // 缓存 24 小时（持久化后延长）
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
