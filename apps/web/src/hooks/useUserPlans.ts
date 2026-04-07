import { useQuery } from '@tanstack/react-query'
import { getUserPlans, type UserPlanListItem } from '@/lib/user-plans.api'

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
    staleTime: 5 * 60 * 1000, // 5 分钟
  })
}
