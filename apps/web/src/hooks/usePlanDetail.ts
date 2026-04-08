import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUserPlan } from '@/lib/user-plans.api'
import { getPlanCheckins, createCheckin, type CheckinFormData } from '@/lib/checkins.api'

const queryKeys = {
  planDetail: {
    all: ['planDetail'] as const,
    detail: (id: string) => [...queryKeys.planDetail.all, 'detail', id] as const,
  },
  checkins: {
    all: ['checkins'] as const,
    plan: (planId: string) => [...queryKeys.checkins.all, 'plan', planId] as const,
    today: () => [...queryKeys.checkins.all, 'today'] as const,
    stats: () => [...queryKeys.checkins.all, 'stats'] as const,
    statsByPlan: (planId: string, planType: string) => [...queryKeys.checkins.all, 'statsByPlan', planId, planType] as const,
  },
}

/**
 * 预取计划详情（用于列表页悬停时预加载）
 */
export function prefetchPlanDetail(queryClient: any, id: string) {
  return queryClient.prefetchQuery({
    queryKey: queryKeys.planDetail.detail(id),
    queryFn: () => getUserPlan(id),
    staleTime: 10 * 60 * 1000, // 10 分钟
  })
}

/**
 * 获取计划详情（统一接口）
 */
export function usePlanDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.planDetail.detail(id || ''),
    queryFn: () => getUserPlan(id!),
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
    enabled: !!id,
  })
}

/**
 * 获取计划的打卡状态
 */
export function usePlanCheckins(planId: string | null) {
  return useQuery({
    queryKey: queryKeys.checkins.plan(planId || ''),
    queryFn: () => getPlanCheckins(planId!),
    select: (data) => data.checkins,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
    enabled: !!planId,
  })
}

/**
 * 更新计划状态（统一接口）
 */
export function useUpdatePlanStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { status?: string; currentWeek?: number } }) => {
      // 使用统一的更新接口（需要后端添加）
      // 暂时使用原来的两个接口
      const plan = await getUserPlan(id)
      const planType = plan.plan.planType

      if (planType === 'REHAB') {
        const { updateRehabPlanStatus } = await import('@/lib/rehab-plans.api')
        return updateRehabPlanStatus(id, data)
      } else {
        const { updateFitnessPlanStatus } = await import('@/lib/fitness-plans.api')
        return updateFitnessPlanStatus(id, data)
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.planDetail.detail(variables.id) })
    },
  })
}

/**
 * 创建打卡记录
 */
export function useCreateCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CheckinFormData) => createCheckin(data),
    onSuccess: (_, variables) => {
      // Invalidate 计划详情的打卡状态
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(variables.planId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.planDetail.detail(variables.planId) })
      // Invalidate 今日打卡数据（用于 Dashboard 和打卡页面的待打卡数字）
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      // Invalidate 统计数据（用于 stats 页面）
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.stats() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.statsByPlan(variables.planId, variables.planType) })
    },
  })
}

export { queryKeys }
