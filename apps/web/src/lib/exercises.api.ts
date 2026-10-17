// 动作管理 API 客户端
import { ApiError } from './errors'
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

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
  aiCoachConfigId?: string | null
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
  aiCoachConfigId?: string | null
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
    ...getApiOptions(true),
  })
  return handleApiResponse<{ exercises: Exercise[] }>(response)
}

/**
 * 获取单个动作详情
 */
export async function getExercise(id: string): Promise<{ exercise: Exercise }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises/${id}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ exercise: Exercise }>(response)
}

/**
 * 创建新动作
 */
export async function createExercise(data: ExerciseFormData): Promise<{ exercise: Exercise; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ exercise: Exercise; message: string }>(response)
}

/**
 * 更新动作
 */
export async function updateExercise(id: string, data: ExerciseFormData): Promise<{ exercise: Exercise; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises/${id}`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ exercise: Exercise; message: string }>(response)
}

/**
 * 删除动作
 */
export async function deleteExercise(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises/${id}`, {
    method: 'DELETE',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}

/**
 * 批量删除动作
 */
export async function batchDeleteExercises(ids: string[]): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/admin/exercises`, {
    method: 'DELETE',
    ...getApiOptions(true),
    body: JSON.stringify({ ids }),
  })
  return handleApiResponse<{ message: string }>(response)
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
    headers: token ? {
      Authorization: `Bearer ${token}`,
    } : undefined,
    body: formData,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new ApiError(response.status, data.error || data.message || '', data.error || data.message || '上传失败')
  }

  return data
}
