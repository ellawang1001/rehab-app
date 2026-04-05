import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUserFitnessPlan, type FitnessPlan } from '@/lib/fitness-plans.api'
import { getPlanCheckins, createCheckin, type CheckinFormData } from '@/lib/checkins.api'

export type { CheckinFormData }

const queryKeys = {
  fitnessPlanDetail: {
    all: ['fitnessPlanDetail'] as const,
    detail: (id: string) => [...queryKeys.fitnessPlanDetail.all, 'detail', id] as const,
  },
  checkins: {
    all: ['checkins'] as const,
    plan: (planId: string) => [...queryKeys.checkins.all, 'plan', planId] as const,
  },
}

/**
 * 获取健身计划详情
 */
export function useFitnessPlanDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.fitnessPlanDetail.detail(id || ''),
    queryFn: () => getUserFitnessPlan(id!),
    select: (data) => data.plan,
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}

/**
 * 获取健身计划的打卡状态
 */
export function useFitnessPlanCheckins(planId: string | null) {
  return useQuery({
    queryKey: queryKeys.checkins.plan(planId || ''),
    queryFn: () => getPlanCheckins(planId!),
    select: (data) => data.checkins,
    staleTime: 5 * 60 * 1000,
    enabled: !!planId,
  })
}

/**
 * 创建打卡记录
 */
export function useCreateFitnessCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CheckinFormData) => createCheckin(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(variables.planId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.fitnessPlanDetail.detail(variables.planId) })
    },
  })
}

export { queryKeys }
