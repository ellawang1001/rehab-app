import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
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

export function resetUserCache() {
  queryClient.clear()
  try { localStorage.removeItem('rehab-app-query-cache') } catch {}
}
