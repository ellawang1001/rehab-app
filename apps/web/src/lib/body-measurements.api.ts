// 身体数据管理 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface BodyMeasurement {
  id: string
  userId: string
  recordDate: string
  weight: number | null
  height: number | null
  bmi: number | null
  bodyFatPercent: number | null
  muscleMass: number | null
  romFlexion: number | null
  romExtension: number | null
  romAbduction: number | null
  romAdduction: number | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface BodyMeasurementStats {
  latest: BodyMeasurement | null
  total: number
  weightChange: number
  bmiChange: number
}

export interface BodyMeasurementFormData {
  recordDate: string
  weight?: number
  height?: number
  bodyFatPercent?: number
  muscleMass?: number
  romFlexion?: number
  romExtension?: number
  romAbduction?: number
  romAdduction?: number
  notes?: string
}

// 获取身体数据列表
export async function getBodyMeasurements(
  limit = 50,
  offset = 0
): Promise<{ measurements: BodyMeasurement[] }> {
  const response = await fetch(
    `${API_BASE_URL}/api/user/body-measurements?limit=${limit}&offset=${offset}`,
    getApiOptions(true)
  )
  return handleApiResponse<{ measurements: BodyMeasurement[] }>(response)
}

// 获取身体数据统计
export async function getBodyMeasurementStats(): Promise<{ stats: BodyMeasurementStats }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements/stats`, getApiOptions(true))
  return handleApiResponse<{ stats: BodyMeasurementStats }>(response)
}

// 创建身体数据记录
export async function createBodyMeasurement(
  data: BodyMeasurementFormData
): Promise<{ measurement: BodyMeasurement }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ measurement: BodyMeasurement }>(response)
}

// 更新身体数据记录
export async function updateBodyMeasurement(
  id: string,
  data: Partial<BodyMeasurementFormData>
): Promise<{ measurement: BodyMeasurement }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements/${id}`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ measurement: BodyMeasurement }>(response)
}

// 删除身体数据记录
export async function deleteBodyMeasurement(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements/${id}`, {
    method: 'DELETE',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}
