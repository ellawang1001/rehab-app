import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getUserFitnessPlans,
  getUserFitnessPlan,
  updateFitnessPlanStatus,
  createFitnessPlan,
  type FitnessPlan,
  type FitnessPlanListItem,
} from '@/lib/fitness-plans.api'

const queryKeys = {
  fitnessPlans: {
    all: ['fitnessPlans'] as const,
    lists: () => [...queryKeys.fitnessPlans.all, 'list'] as const,
    list: (filters: { status?: string }) => [...queryKeys.fitnessPlans.lists(), filters] as const,
    details: () => [...queryKeys.fitnessPlans.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.fitnessPlans.details(), id] as const,
  },
}

interface UsePlanOptions {
  enabled?: boolean
}

/**
 * 获取用户的锻炼计划列表
 */
export function useUserFitnessPlans(filters?: { status?: string }, options?: UsePlanOptions) {
  return useQuery({
    queryKey: queryKeys.fitnessPlans.list(filters || {}),
    queryFn: getUserFitnessPlans,
    select: (data) => data.plans,
    staleTime: 10 * 60 * 1000, // 10 分钟
    enabled: options?.enabled ?? true,
  })
}

/**
 * 获取单个锻炼计划详情
 */
export function useUserFitnessPlan(id: string | null) {
  return useQuery({
    queryKey: queryKeys.fitnessPlans.detail(id!),
    queryFn: () => getUserFitnessPlan(id!),
    select: (data) => data.plan,
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}

/**
 * 更新锻炼计划状态
 */
export function useUpdateFitnessPlanStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status?: string; currentWeek?: number } }) =>
      updateFitnessPlanStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.fitnessPlans.lists() })
      // Invalidate 统一计划列表，让 /my-plans 页面刷新
      queryClient.invalidateQueries({ queryKey: ['userPlans'] })
      // Invalidate 康复效果数据，让 /recovery-effect 页面刷新
      queryClient.invalidateQueries({ queryKey: ['recoveryLevels'] })
      // Invalidate 打卡数据，让 CheckinsPage 刷新
      queryClient.invalidateQueries({ queryKey: ['checkins', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['checkins', 'dashboard'] })
    },
  })
}

/**
 * 创建锻炼计划
 */
export function useCreateFitnessPlan() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { templateId: string; startDate?: string; userTimezone?: string; side?: string }) =>
      createFitnessPlan(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.fitnessPlans.lists() })
      // Invalidate 统一计划列表，让 /my-plans 页面刷新
      queryClient.invalidateQueries({ queryKey: ['userPlans'] })
      // Invalidate 康复效果数据，让 /recovery-effect 页面刷新
      queryClient.invalidateQueries({ queryKey: ['recoveryLevels'] })
      // Invalidate 打卡数据，让 CheckinsPage 和 StatsPage 刷新
      queryClient.invalidateQueries({ queryKey: ['checkins', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['checkins', 'stats'] })
    },
  })
}
