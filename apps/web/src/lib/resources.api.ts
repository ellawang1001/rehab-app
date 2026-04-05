// 用户端 - 康复/锻炼资源 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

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
 * 获取康复训练模板列表（用户端）
 */
export async function getRehabTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/user-templates`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 获取锻炼模板列表（用户端）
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
