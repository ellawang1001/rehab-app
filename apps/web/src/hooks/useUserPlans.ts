import { useQuery } from '@tanstack/react-query'
import { getUserPlans, type UserPlanListItem } from '@/lib/user-plans.api'
import { getAuthToken } from '@/lib/api'

const queryKeys = {
  userPlans: {
    all: ['userPlans'] as const,
    list: (filters: { status?: 'all' | 'ACTIVE' | 'COMPLETED'; planType?: 'all' | 'REHAB' | 'FITNESS' }) =>
      ['userPlans', 'list', filters.status || 'all', filters.planType || 'all'] as const,
  },
}

/**
 * 获取用户计划列表（统一 Hook）
 */
export function useUserPlans(filters?: {
  status?: 'all' | 'ACTIVE' | 'COMPLETED'
  planType?: 'all' | 'REHAB' | 'FITNESS'
}) {
  return useQuery({
    queryKey: queryKeys.userPlans.list(filters || {}),
    queryFn: () => getUserPlans(filters),
    select: (data) => data.plans,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
    enabled: !!getAuthToken(), // 未登录不发请求（避免游客 401 噪音）
  })
}
