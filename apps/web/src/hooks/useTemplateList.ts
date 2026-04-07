import { useQuery } from '@tanstack/react-query'
import {
  getTemplates,
  getTemplateDetail,
  type TemplateListData,
} from '@/lib/resources.api'

const queryKeys = {
  templates: {
    all: ['templates'] as const,
    list: (filter?: 'all' | 'REHAB' | 'FITNESS') =>
      [...queryKeys.templates.all, 'list', filter || 'all'] as const,
    details: () => [...queryKeys.templates.all, 'detail'] as const,
    detailId: (id: string) => [...queryKeys.templates.details(), id] as const,
  },
}

/**
 * 获取模板列表（统一 Hook，支持筛选）
 */
export function useTemplates(filter?: 'all' | 'REHAB' | 'FITNESS') {
  return useQuery({
    queryKey: queryKeys.templates.list(filter),
    queryFn: () => getTemplates({ type: filter }),
    select: (data) => data.templates,
    staleTime: 30 * 60 * 1000, // 30 分钟（模板数据变化少）
  })
}

/**
 * 获取康复训练模板列表
 * @deprecated 使用 useTemplates 替代
 */
export function useRehabTemplates() {
  return useTemplates('REHAB')
}

/**
 * 获取锻炼模板列表
 * @deprecated 使用 useTemplates 替代
 */
export function useFitnessTemplates() {
  return useTemplates('FITNESS')
}

/**
 * 获取单个模板详情（优化版：使用 placeholderData 避免 loading 闪烁）
 */
export function useTemplateDetail(id: string | null) {
  return useQuery({
    queryKey: queryKeys.templates.detailId(id!),
    queryFn: () => getTemplateDetail(id!),
    select: (data) => data.template,
    staleTime: 30 * 60 * 1000, // 模板数据变化少，延长缓存时间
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
    staleTime: 30 * 60 * 1000,
  })
}
