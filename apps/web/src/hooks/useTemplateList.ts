import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getRehabTemplates,
  getFitnessTemplates,
  getTemplateDetail,
  type RehabTemplate,
} from '@/lib/resources.api'

const queryKeys = {
  templates: {
    all: ['templates'] as const,
    rehab: () => [...queryKeys.templates.all, 'rehab'] as const,
    fitness: () => [...queryKeys.templates.all, 'fitness'] as const,
    details: () => [...queryKeys.templates.all, 'detail'] as const,
    detailId: (id: string) => [...queryKeys.templates.details(), id] as const,
    // 新增：列表带 exercises 预览
    listWithExercises: (type: 'rehab' | 'fitness') => [...queryKeys.templates.all, type, 'withExercises'] as const,
  },
}

/**
 * 获取康复训练模板列表
 */
export function useRehabTemplates() {
  return useQuery({
    queryKey: queryKeys.templates.rehab(),
    queryFn: getRehabTemplates,
    select: (data) => data.templates,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取锻炼模板列表
 */
export function useFitnessTemplates() {
  return useQuery({
    queryKey: queryKeys.templates.fitness(),
    queryFn: getFitnessTemplates,
    select: (data) => data.templates,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取单个模板详情（优化版：使用 placeholderData 避免 loading 闪烁）
 */
export function useTemplateDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.templates.detailId(id!),
    queryFn: () => getTemplateDetail(id!),
    select: (data) => data.template,
    staleTime: 10 * 60 * 1000, // 模板数据变化少，延长缓存时间
    enabled: !!id,
    placeholderData: (previousData) => previousData, // 保持上一页数据
  })
}

/**
 * 预取模板详情（用于列表页悬停时预加载）
 */
export function prefetchTemplateDetail(queryClient: any, id: string) {
  return queryClient.prefetchQuery({
    queryKey: queryKeys.templates.detailId(id),
    queryFn: () => getTemplateDetail(id),
    staleTime: 10 * 60 * 1000,
  })
}
