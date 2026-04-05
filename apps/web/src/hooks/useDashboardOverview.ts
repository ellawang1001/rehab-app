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
    staleTime: 5 * 60 * 1000, // 5 分钟（Dashboard 数据变化较频繁）
  })
}
