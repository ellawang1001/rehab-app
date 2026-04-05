import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getPlanCheckins,
  createCheckin,
  updateCheckin,
  deleteCheckin,
  type CheckinFormData,
} from '@/lib/checkins.api'

const queryKeys = {
  checkins: {
    all: ['checkins'] as const,
    plan: (planId: string) => [...queryKeys.checkins.all, 'plan', planId] as const,
  },
}

/**
 * 获取某个计划的打卡状态
 */
export function usePlanCheckins(planId: string | null) {
  return useQuery({
    queryKey: queryKeys.checkins.plan(planId || ''),
    queryFn: () => getPlanCheckins(planId!),
    select: (data) => data.checkins,
    staleTime: 5 * 60 * 1000, // 5 分钟
    enabled: !!planId,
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
      // 更新计划的打卡状态缓存
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(variables.planId) })
    },
  })
}

/**
 * 更新打卡记录
 */
export function useUpdateCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CheckinFormData> }) =>
      updateCheckin(id, data),
    onSuccess: (_, variables) => {
      // 需要知道 planId 才能更新缓存，这里简化处理
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.all })
    },
  })
}

/**
 * 删除打卡记录
 */
export function useDeleteCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteCheckin(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.all })
    },
  })
}

export { queryKeys }
