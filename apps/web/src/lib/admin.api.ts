// 康复计划模板管理 API 客户端

const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径，通过 Vite 代理转发
  : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

function getOptions(includeAuth = false): RequestInit {
  const options: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
  }

  if (includeAuth) {
    const token = localStorage.getItem('auth_token')
    if (token) {
      (options.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
  }

  return options
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || '请求失败')
  }

  return data
}

export interface RehabTemplate {
  id: string
  nameZh: string
  nameEn: string
  rehabType: string
  descriptionZh: string | null
  isActive: boolean
  createdAt: string
  recoveryLevel?: number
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
    ...getOptions(true),
  })
  return handleResponse<{ phases: RehabPhase[] }>(response)
}

export async function createRehabPhase(data: {
  nameZh: string
  nameEn?: string
  startWeek: number
  endWeek: number
}): Promise<{ phase: RehabPhase }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-phases`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ phase: RehabPhase }>(response)
}

export async function deleteRehabPhase(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-phases/${id}`, {
    method: 'DELETE',
    ...getOptions(true),
  })
  return handleResponse<{ message: string }>(response)
}

// 康复计划模板
export async function getRehabTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates`, {
    ...getOptions(true),
  })
  return handleResponse<{ templates: RehabTemplate[] }>(response)
}

export async function getRehabTemplate(id: string): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${id}`, {
    ...getOptions(true),
  })
  return handleResponse<{ template: RehabTemplate }>(response)
}

export async function createRehabTemplate(data: {
  nameZh: string
  nameEn?: string
  rehabType: string
  descriptionZh?: string
  recoveryLevel?: number
}): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ template: RehabTemplate }>(response)
}

export async function deleteRehabTemplate(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${id}`, {
    method: 'DELETE',
    ...getOptions(true),
  })
  return handleResponse<{ message: string }>(response)
}

export async function addExerciseToTemplate(
  templateId: string,
  data: {
    exerciseId: string
    startWeek: number
    endWeek: number
    dailyFrequencyZh?: string
    dailyFrequencyEn?: string
    setsRepsZh?: string
    setsRepsEn?: string
    durationSeconds?: number
  }
): Promise<{ templateExercise: TemplateExercise }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/rehab-templates/${templateId}/exercises`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ templateExercise: TemplateExercise }>(response)
}

export async function removeExerciseFromTemplate(
  templateId: string,
  exerciseId: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/rehab-templates/${templateId}/exercises/${exerciseId}`,
    {
      method: 'DELETE',
      ...getOptions(true),
    }
  )
  return handleResponse<{ message: string }>(response)
}

// 动作列表（用于选择）
export async function getExercises(): Promise<{ exercises: Exercise[] }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises`, {
    ...getOptions(true),
  })
  return handleResponse<{ exercises: Exercise[] }>(response)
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
      ...getOptions(true),
      body: JSON.stringify(data),
    }
  )
  return handleResponse<{ description: TemplateDescription }>(response)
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
      ...getOptions(true),
      body: JSON.stringify(data),
    }
  )
  return handleResponse<{ description: TemplateDescription }>(response)
}

export async function deleteTemplateDescription(
  id: string
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/rehab-plans/admin/templates/descriptions/${id}`,
    {
      method: 'DELETE',
      ...getOptions(true),
    }
  )
  return handleResponse<{ message: string }>(response)
}
