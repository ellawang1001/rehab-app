import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getExercises,
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
  batchDeleteExercises,
  uploadImage,
  type Exercise,
  type ExerciseFormData,
} from '@/lib/exercises.api'

const queryKeys = {
  exercises: {
    all: ['exercises'] as const,
    lists: (filters: { type?: string; isActive?: boolean; search?: string }) =>
      [...queryKeys.exercises.all, 'list', filters] as const,
    details: () => [...queryKeys.exercises.all, 'detail'] as const,
    detailId: (id: string) => [...queryKeys.exercises.details(), id] as const,
  },
}

/**
 * 获取动作列表
 */
export function useExercises(filters?: { type?: string; isActive?: boolean; search?: string }) {
  return useQuery({
    queryKey: queryKeys.exercises.lists(filters || {}),
    queryFn: () => getExercises(filters),
    select: (data) => data.exercises,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取单个动作详情
 */
export function useExercise(id: string | null) {
  return useQuery({
    queryKey: queryKeys.exercises.detailId(id!),
    queryFn: () => getExercise(id!),
    select: (data) => data.exercise,
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}

/**
 * 创建动作
 */
export function useCreateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: ExerciseFormData) => createExercise(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.lists({}) })
    },
  })
}

/**
 * 更新动作
 */
export function useUpdateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ExerciseFormData }) =>
      updateExercise(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.lists({}) })
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.details() })
    },
  })
}

/**
 * 删除动作
 */
export function useDeleteExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteExercise(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.lists({}) })
    },
  })
}

/**
 * 批量删除动作
 */
export function useBatchDeleteExercises() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (ids: string[]) => batchDeleteExercises(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.lists({}) })
    },
  })
}

/**
 * 上传图片
 */
export function useUploadImage() {
  return useMutation({
    mutationFn: (file: File) => uploadImage(file),
  })
}
