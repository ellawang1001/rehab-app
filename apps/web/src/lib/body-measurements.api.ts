// 身体数据管理 API 客户端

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
    getOptions(true)
  )
  return handleResponse<{ measurements: BodyMeasurement[] }>(response)
}

// 获取身体数据统计
export async function getBodyMeasurementStats(): Promise<{ stats: BodyMeasurementStats }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements/stats`, getOptions(true))
  return handleResponse<{ stats: BodyMeasurementStats }>(response)
}

// 创建身体数据记录
export async function createBodyMeasurement(
  data: BodyMeasurementFormData
): Promise<{ measurement: BodyMeasurement }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ measurement: BodyMeasurement }>(response)
}

// 更新身体数据记录
export async function updateBodyMeasurement(
  id: string,
  data: Partial<BodyMeasurementFormData>
): Promise<{ measurement: BodyMeasurement }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements/${id}`, {
    method: 'PUT',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ measurement: BodyMeasurement }>(response)
}

// 删除身体数据记录
export async function deleteBodyMeasurement(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/body-measurements/${id}`, {
    method: 'DELETE',
    ...getOptions(true),
  })
  return handleResponse<{ message: string }>(response)
}
