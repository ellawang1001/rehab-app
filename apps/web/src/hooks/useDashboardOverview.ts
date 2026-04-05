import { useQuery } from '@tanstack/react-query'
import {
  getDashboardOverview,
  type DashboardOverview,
} from '@/lib/dashboard.api'

const queryKeys = {
  dashboard: {
    all: ['dashboard'] as const,
    overview: () => [...queryKeys.dashboard.all, 'overview'] as const,
  },
}

/**
 * 获取 Dashboard 概览数据（合并今日打卡和康复效果统计）
 * 只需一次请求，优化加载性能
 */
export function useDashboardOverview() {
  return useQuery({
    queryKey: queryKeys.dashboard.overview(),
    queryFn: getDashboardOverview,
    staleTime: 15 * 60 * 1000, // 15 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟 (v5 改用 gcTime)
  })
}
