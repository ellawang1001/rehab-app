// 用户端 - 康复/锻炼资源 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

/**
 * 模板列表项（优化版 - 只包含列表所需字段）
 */
export interface TemplateListData {
  id: string
  nameZh: string
  nameEn: string
  descriptionZh: string | null
  rehabType: 'REHAB' | 'FITNESS'
}

export interface TemplateExercise {
  id: string
  exerciseId: string
  startWeek: number
  endWeek: number
  dailyFrequencyZh: string | null
  dailyFrequencyEn: string | null
  setsRepsZh: string | null
  setsRepsEn: string | null
  durationSeconds: number | null
  sortOrder: number
  exercise: {
    id: string
    nameZh: string
    nameEn: string
    type: 'REHAB' | 'FITNESS'
    descriptionZh: string
    descriptionEn: string
    mediaUrl?: string
    videoUrl?: string
  }
}

export interface TemplateDescription {
  id: string
  titleZh: string
  titleEn: string
  contentZh: string | null
  contentEn: string | null
  imageUrl: string | null
  videoUrl: string | null
  sortOrder: number
}

export interface RehabTemplate {
  id: string
  nameZh: string
  nameEn: string
  rehabType: 'REHAB' | 'FITNESS'
  descriptionZh: string | null
  descriptionEn: string | null
  isActive: boolean
  createdAt: string
  exercises?: TemplateExercise[]
  descriptions?: TemplateDescription[]
  creator?: {
    id: string
    name: string | null
  }
}

/**
 * 获取模板列表（统一接口，支持筛选）
 * @param type 筛选类型：'all' | 'REHAB' | 'FITNESS'，默认为 'all'
 */
export async function getTemplates(params?: {
  type?: 'all' | 'REHAB' | 'FITNESS'
}): Promise<{ templates: TemplateListData[] }> {
  const queryParams = new URLSearchParams()
  if (params?.type) queryParams.append('type', params.type)

  const response = await fetch(
    `${API_BASE_URL}/api/rehab-plans/templates?${queryParams}`,
    { ...getApiOptions(true) }
  )
  return handleApiResponse<{ templates: TemplateListData[] }>(response)
}

/**
 * 获取康复训练模板列表（用户端）
 * @deprecated 使用 getTemplates 替代
 */
export async function getRehabTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/user-templates`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 获取锻炼模板列表（用户端）
 * @deprecated 使用 getTemplates 替代
 */
export async function getFitnessTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/fitness-templates`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 获取单个模板详情（用户端）
 */
export async function getTemplateDetail(id: string): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/templates/${id}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ template: RehabTemplate }>(response)
}
