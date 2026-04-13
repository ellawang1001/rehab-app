import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getRecoveryOverview,
  createOrUpdateRecoveryLevel,
  deleteRecoveryLevel,
  getRecoveryLevelCompare,
  type RecoveryLevelFormData,
  type RecoveryOverview,
} from '@/lib/recovery-level.api'

const queryKeys = {
  recoveryLevels: {
    all: ['recoveryLevels'] as const,
    overview: () => [...queryKeys.recoveryLevels.all, 'overview'] as const,
    compare: () => [...queryKeys.recoveryLevels.all, 'compare'] as const,
  },
}

interface UseRecoveryOptions {
  enabled?: boolean
}

/**
 * 获取康复效果概览数据
 */
export function useRecoveryOverview(options?: UseRecoveryOptions) {
  return useQuery({
    queryKey: queryKeys.recoveryLevels.overview(),
    queryFn: getRecoveryOverview,
    select: (data) => data,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
    enabled: options?.enabled ?? true,
  })
}

/**
 * 获取恢复程度对比数据
 */
export function useRecoveryLevelCompare() {
  return useQuery({
    queryKey: queryKeys.recoveryLevels.compare(),
    queryFn: getRecoveryLevelCompare,
    select: (data) => data.compareData,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
  })
}

/**
 * 创建/更新恢复程度记录
 */
export function useCreateOrUpdateRecoveryLevel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: RecoveryLevelFormData) => createOrUpdateRecoveryLevel(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recoveryLevels.overview() })
      queryClient.invalidateQueries({ queryKey: queryKeys.recoveryLevels.compare() })
    },
  })
}

/**
 * 删除恢复程度记录
 */
export function useDeleteRecoveryLevel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteRecoveryLevel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recoveryLevels.compare() })
    },
  })
}
