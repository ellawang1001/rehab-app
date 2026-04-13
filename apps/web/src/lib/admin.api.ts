// 康复计划模板管理 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface RehabTemplate {
  id: string
  nameZh: string
  nameEn: string
  rehabType: string
  descriptionZh: string | null
  isActive: boolean
  createdAt: string
  recoveryLevel?: number
  bodyPart?: string | null
  standardImageZh?: string | null
  standardImageEn?: string | null
  exercises?: TemplateExercise[]
  descriptions?: TemplateDescription[]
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
  intervalDays?: number | null
  scheduledDays?: any
  exercise: {
    id: string
    nameZh: string
    type: 'REHAB' | 'FITNESS'
  }
}

export interface RehabPhase {
  id: string
  nameZh: string
  nameEn: string
  startWeek: number
  endWeek: number
}

export interface Exercise {
  id: string
  nameZh: string
  nameEn: string
  type: 'REHAB' | 'FITNESS'
  category: string
}

// 康复阶段
export async function getRehabPhases(): Promise<{ phases: RehabPhase[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-phases`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ phases: RehabPhase[] }>(response)
}

export async function createRehabPhase(data: {
  nameZh: string
  nameEn?: string
  startWeek: number
  endWeek: number
}): Promise<{ phase: RehabPhase }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-phases`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ phase: RehabPhase }>(response)
}

export async function deleteRehabPhase(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-phases/${id}`, {
    method: 'DELETE',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}

// 康复计划模板
export async function getRehabTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ templates: RehabTemplate[] }>(response)
}

export async function getRehabTemplate(id: string): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${id}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ template: RehabTemplate }>(response)
}

export async function createRehabTemplate(data: {
  nameZh: string
  nameEn?: string
  rehabType: string
  descriptionZh?: string
  recoveryLevel?: number
  bodyPart?: string
  standardImageZh?: string
  standardImageEn?: string
}): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ template: RehabTemplate }>(response)
}

export async function deleteRehabTemplate(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${id}`, {
    method: 'DELETE',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}

export async function updateRehabTemplate(
  id: string,
  data: {
    nameZh?: string
    nameEn?: string
    rehabType?: string
    descriptionZh?: string
    descriptionEn?: string
    recoveryLevel?: number
    bodyPart?: string
    standardImageZh?: string
    standardImageEn?: string
  }
): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${id}`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ template: RehabTemplate }>(response)
}

export async function addExerciseToTemplate(
  templateId: string,
  data: {
    exerciseId: string
    startWeek: number
    endWeek: number
    intervalDays?: number
    dailyFrequencyZh?: string
    dailyFrequencyEn?: string
    setsRepsZh?: string
    setsRepsEn?: string
    durationSeconds?: number
  }
): Promise<{ templateExercise: TemplateExercise }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${templateId}/exercises`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ templateExercise: TemplateExercise }>(response)
}

export async function removeExerciseFromTemplate(
  templateId: string,
  exerciseId: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/rehab-templates/${templateId}/exercises/${exerciseId}`,
    {
      method: 'DELETE',
      ...getApiOptions(true),
    }
  )
  return handleApiResponse<{ message: string }>(response)
}

// 动作列表（用于选择）
export async function getExercises(): Promise<{ exercises: Exercise[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ exercises: Exercise[] }>(response)
}

// 康复计划模板描述
export interface TemplateDescription {
  id: string
  templateId: string
  titleZh: string
  titleEn: string
  contentZh: string | null
  contentEn: string | null
  imageUrl: string | null
  videoUrl: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export async function addDescriptionToTemplate(
  templateId: string,
  data: {
    titleZh: string
    titleEn: string
    contentZh?: string
    contentEn?: string
    imageUrl?: string
    videoUrl?: string
    sortOrder?: number
  }
): Promise<{ description: TemplateDescription }> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/rehab-templates/${templateId}/descriptions`,
    {
      method: 'POST',
      ...getApiOptions(true),
      body: JSON.stringify(data),
    }
  )
  return handleApiResponse<{ description: TemplateDescription }>(response)
}

export async function updateTemplateDescription(
  id: string,
  data: {
    titleZh?: string
    titleEn?: string
    contentZh?: string
    contentEn?: string
    imageUrl?: string
    videoUrl?: string
    sortOrder?: number
  }
): Promise<{ description: TemplateDescription }> {
  const response = await fetch(
    `${API_BASE_URL}/api/rehab-plans/admin/templates/descriptions/${id}`,
    {
      method: 'PUT',
      ...getApiOptions(true),
      body: JSON.stringify(data),
    }
  )
  return handleApiResponse<{ description: TemplateDescription }>(response)
}

export async function deleteTemplateDescription(
  id: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/rehab-plans/admin/templates/descriptions/${id}`,
    {
      method: 'DELETE',
      ...getApiOptions(true),
    }
  )
  return handleApiResponse<{ message: string }>(response)
}

/**
 * 更新康复计划模板状态
 */
export async function updateRehabTemplateStatus(
  id: string,
  isActive: boolean
): Promise<{ template: RehabTemplate; message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/rehab-plans/admin/templates/${id}/status`,
    {
      method: 'PUT',
      ...getApiOptions(true),
      body: JSON.stringify({ isActive }),
    }
  )
  return handleApiResponse<{ template: RehabTemplate; message: string }>(response)
}
