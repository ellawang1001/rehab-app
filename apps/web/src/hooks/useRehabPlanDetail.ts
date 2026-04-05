import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUserRehabPlan, updateRehabPlanStatus, type RehabPlan } from '@/lib/rehab-plans.api'
import { getPlanCheckins, createCheckin, type CheckinFormData } from '@/lib/checkins.api'

export type { CheckinFormData }

const queryKeys = {
  rehabPlanDetail: {
    all: ['rehabPlanDetail'] as const,
    detail: (id: string) => [...queryKeys.rehabPlanDetail.all, 'detail', id] as const,
  },
  checkins: {
    all: ['checkins'] as const,
    plan: (planId: string) => [...queryKeys.checkins.all, 'plan', planId] as const,
  },
}

/**
 * 获取康复计划详情
 */
export function useRehabPlanDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.rehabPlanDetail.detail(id || ''),
    queryFn: () => getUserRehabPlan(id!),
    select: (data) => data.plan,
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}

/**
 * 获取康复计划的打卡状态
 */
export function useRehabPlanCheckins(planId: string | null) {
  return useQuery({
    queryKey: queryKeys.checkins.plan(planId || ''),
    queryFn: () => getPlanCheckins(planId!),
    select: (data) => data.checkins,
    staleTime: 5 * 60 * 1000,
    enabled: !!planId,
  })
}

/**
 * 更新康复计划状态
 */
export function useUpdateRehabPlanStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { status?: string; currentWeek?: number } }) => {
      return updateRehabPlanStatus(id, data)
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rehabPlanDetail.detail(variables.id) })
    },
  })
}

/**
 * 创建打卡记录
 */
export function useCreateRehabCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CheckinFormData) => createCheckin(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(variables.planId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.rehabPlanDetail.detail(variables.planId) })
    },
  })
}

export { queryKeys }
