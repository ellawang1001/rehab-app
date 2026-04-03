// 用户端 - 康复/锻炼资源 API 客户端

const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径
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
    ...getOptions(true),
  })
  return handleResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 获取锻炼模板列表（用户端）
 */
export async function getFitnessTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/fitness-templates`, {
    ...getOptions(true),
  })
  return handleResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 获取单个模板详情（用户端）
 */
export async function getTemplateDetail(id: string): Promise<{ template: RehabTemplate }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/templates/${id}`, {
    ...getOptions(true),
  })
  return handleResponse<{ template: RehabTemplate }>(response)
}
