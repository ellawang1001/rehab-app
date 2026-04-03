import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import './i18n'
import './globals.css'

// 优化配置：减少页面切换时的重复请求
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 分钟内数据视为新鲜，不重新请求
      gcTime: 1000 * 60 * 30, // 缓存 30 分钟
      refetchOnWindowFocus: false, // 窗口聚焦时不自动刷新
      refetchOnReconnect: false, // 重连时不自动刷新
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
)
