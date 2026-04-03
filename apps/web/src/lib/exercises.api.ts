// 动作管理 API 客户端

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

export interface Exercise {
  id: string
  nameZh: string
  nameEn: string
  type: 'REHAB' | 'FITNESS'
  descriptionZh: string
  descriptionEn: string
  mediaUrl?: string
  videoUrl?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy?: string
  creator?: {
    id: string
    name: string | null
    email: string
  }
}

export interface ExerciseFormData {
  nameZh: string
  nameEn: string
  type: 'REHAB' | 'FITNESS'
  descriptionZh: string
  descriptionEn: string
  mediaUrl?: string
  videoUrl?: string
  isActive?: boolean
}

/**
 * 获取动作列表
 */
export async function getExercises(params?: {
  type?: string
  isActive?: boolean
  search?: string
}): Promise<{ exercises: Exercise[] }> {
  const queryParams = new URLSearchParams()
  if (params?.type) queryParams.append('type', params.type)
  if (params?.isActive !== undefined) queryParams.append('isActive', String(params.isActive))
  if (params?.search) queryParams.append('search', params.search)

  const response = await fetch(`${API_BASE_URL}/api/admin/exercises?${queryParams}`, {
    ...getOptions(true),
  })
  return handleResponse<{ exercises: Exercise[] }>(response)
}

/**
 * 获取单个动作详情
 */
export async function getExercise(id: string): Promise<{ exercise: Exercise }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises/${id}`, {
    ...getOptions(true),
  })
  return handleResponse<{ exercise: Exercise }>(response)
}

/**
 * 创建新动作
 */
export async function createExercise(data: ExerciseFormData): Promise<{ exercise: Exercise; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ exercise: Exercise; message: string }>(response)
}

/**
 * 更新动作
 */
export async function updateExercise(id: string, data: ExerciseFormData): Promise<{ exercise: Exercise; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises/${id}`, {
    method: 'PUT',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ exercise: Exercise; message: string }>(response)
}

/**
 * 删除动作
 */
export async function deleteExercise(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises/${id}`, {
    method: 'DELETE',
    ...getOptions(true),
  })
  return handleResponse<{ message: string }>(response)
}

/**
 * 批量删除动作
 */
export async function batchDeleteExercises(ids: string[]): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises`, {
    method: 'DELETE',
    ...getOptions(true),
    body: JSON.stringify({ ids }),
  })
  return handleResponse<{ message: string }>(response)
}

/**
 * 上传图片到 Cloudinary
 */
export async function uploadImage(file: File): Promise<{
  url: string
  public_id: string
  secure_url: string
  message: string
}> {
  const formData = new FormData()
  formData.append('file', file)

  const token = localStorage.getItem('auth_token')
  const response = await fetch(`${API_BASE_URL}/api/upload/image`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || data.message || '上传失败')
  }

  return data
}
