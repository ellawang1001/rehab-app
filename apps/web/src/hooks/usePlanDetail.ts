import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUserRehabPlan, updateRehabPlanStatus } from '@/lib/rehab-plans.api'
import { getUserFitnessPlan, updateFitnessPlanStatus } from '@/lib/fitness-plans.api'
import { getPlanCheckins, createCheckin, type CheckinFormData } from '@/lib/checkins.api'

const queryKeys = {
  planDetail: {
    all: ['planDetail'] as const,
    detail: (id: string) => [...queryKeys.planDetail.all, 'detail', id] as const,
  },
  checkins: {
    all: ['checkins'] as const,
    plan: (planId: string) => [...queryKeys.checkins.all, 'plan', planId] as const,
  },
}

/**
 * 预取计划详情（用于列表页悬停时预加载）
 */
export function prefetchPlanDetail(queryClient: any, id: string) {
  return queryClient.prefetchQuery({
    queryKey: queryKeys.planDetail.detail(id),
    queryFn: async () => {
      const [rehabResult, fitnessResult] = await Promise.allSettled([
        getUserRehabPlan(id),
        getUserFitnessPlan(id),
      ])

      if (rehabResult.status === 'fulfilled') {
        return { plan: rehabResult.value.plan, planType: 'REHAB' as const }
      }
      if (fitnessResult.status === 'fulfilled') {
        return { plan: fitnessResult.value.plan, planType: 'FITNESS' as const }
      }
      throw new Error('Plan not found')
    },
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取计划详情（自动识别康复/健身计划）
 */
export function usePlanDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.planDetail.detail(id || ''),
    queryFn: async () => {
      // 并行尝试两个计划类型，取先成功的那个
      const [rehabResult, fitnessResult] = await Promise.allSettled([
        getUserRehabPlan(id!),
        getUserFitnessPlan(id!),
      ])

      if (rehabResult.status === 'fulfilled') {
        return { plan: rehabResult.value.plan, planType: 'REHAB' as const }
      }
      if (fitnessResult.status === 'fulfilled') {
        return { plan: fitnessResult.value.plan, planType: 'FITNESS' as const }
      }
      throw new Error('Plan not found')
    },
    staleTime: 5 * 60 * 1000,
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
    staleTime: 5 * 60 * 1000,
    enabled: !!planId,
  })
}

/**
 * 更新计划状态
 */
export function useUpdatePlanStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, planType, data }: { id: string; planType: 'REHAB' | 'FITNESS'; data: { status?: string; currentWeek?: number } }) => {
      if (planType === 'REHAB') {
        return updateRehabPlanStatus(id, data)
      } else {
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
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(variables.planId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.planDetail.detail(variables.planId) })
    },
  })
}

export { queryKeys }
