import { useQuery } from '@tanstack/react-query'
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
 * 获取单个模板详情
 */
export function useTemplateDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.templates.detailId(id!),
    queryFn: () => getTemplateDetail(id!),
    select: (data) => data.template,
    staleTime: 5 * 60 * 1000,
    enabled: !!id,
  })
}
