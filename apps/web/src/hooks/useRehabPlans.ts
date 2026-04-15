import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getUserRehabPlans,
  getUserRehabPlan,
  updateRehabPlanStatus,
  generateRehabPlan,
  type RehabPlan,
  type RehabPlanListItem,
  type PlanExercise,
} from '@/lib/rehab-plans.api'

const queryKeys = {
  rehabPlans: {
    all: ['rehabPlans'] as const,
    lists: () => [...queryKeys.rehabPlans.all, 'list'] as const,
    list: (filters: { status?: string }) => [...queryKeys.rehabPlans.lists(), filters] as const,
    details: () => [...queryKeys.rehabPlans.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.rehabPlans.details(), id] as const,
  },
}

interface UsePlanOptions {
  enabled?: boolean
}

/**
 * 获取用户的康复计划列表
 */
export function useUserRehabPlans(filters?: { status?: string }, options?: UsePlanOptions) {
  return useQuery({
    queryKey: queryKeys.rehabPlans.list(filters || {}),
    queryFn: getUserRehabPlans,
    select: (data) => data.plans,
    staleTime: 10 * 60 * 1000, // 10 分钟
    enabled: options?.enabled ?? true,
  })
}

/**
 * 获取单个康复计划详情
 */
export function useUserRehabPlan(id: string | null) {
  return useQuery({
    queryKey: queryKeys.rehabPlans.detail(id!),
    queryFn: () => getUserRehabPlan(id!),
    select: (data) => data.plan,
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}

/**
 * 更新康复计划状态
 */
export function useUpdateRehabPlanStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status?: string; currentWeek?: number } }) =>
      updateRehabPlanStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rehabPlans.lists() })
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
 * 生成康复计划
 */
export function useGenerateRehabPlan() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { surgeryDate: string; templateId: string; userTimezone?: string; side?: string }) =>
      generateRehabPlan(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rehabPlans.lists() })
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

/**
 * 获取计划的锻炼动作（按周分组）
 */
export function getExercisesByWeek(plan: RehabPlan) {
  const exercises: Record<number, Record<number, PlanExercise[]>> = {}

  if (plan.planExercises) {
    plan.planExercises.forEach((exercise) => {
      const week = exercise.startWeek
      const day = exercise.scheduledDays?.[0] || 1

      if (!exercises[week]) {
        exercises[week] = {}
      }
      if (!exercises[week][day]) {
        exercises[week][day] = []
      }
      exercises[week][day].push(exercise)
    })
  }

  return exercises
}
