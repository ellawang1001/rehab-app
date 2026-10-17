// ROM 测量数据 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'
import { ENGLISH_ONLY } from './language-policy'

export interface RomMeasurement {
  id: string
  userId: string
  userPlanId: string
  week: number
  bodyPart: string
  item: string
  value: number
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface RomWeekItem {
  week: number
  bodyPart: string
  userPlanId: string
}

export interface RomInputData {
  userPlanId: string
  week: number
  bodyPart: string
  measurements: Array<{
    item: string
    value: number
    notes?: string
  }>
}

export interface RomCompareData {
  measurements: RomMeasurement[]
  organizedData: Array<{
    week: number
    bodyPart: string
    items: Record<string, {
      value: number
      notes: string | null
    }>
  }>
  standardImage?: string | null
}

/**
 * 获取用户 ROM 测量数据的周数列表
 */
export async function getRomWeeks(userPlanId?: string): Promise<RomWeekItem[]> {
  const url = new URL(`${API_BASE_URL}/api/user/rom-measurements/weeks`)
  if (userPlanId) {
    url.searchParams.set('userPlanId', userPlanId)
  }
  const response = await fetch(url.toString(), getApiOptions(true))
  const data = await handleApiResponse<{ data: RomWeekItem[] }>(response)
  return data.data
}

/**
 * 获取用户 ROM 测量数据
 */
export async function getRomMeasurements(params?: {
  userPlanId?: string
  week?: number
  bodyPart?: string
}): Promise<RomMeasurement[]> {
  const url = new URL(`${API_BASE_URL}/api/user/rom-measurements`)
  if (params?.userPlanId) {
    url.searchParams.set('userPlanId', params.userPlanId)
  }
  if (params?.week) {
    url.searchParams.set('week', params.week.toString())
  }
  if (params?.bodyPart) {
    url.searchParams.set('bodyPart', params.bodyPart)
  }
  const response = await fetch(url.toString(), getApiOptions(true))
  const data = await handleApiResponse<{ data: RomMeasurement[] }>(response)
  return data.data
}

/**
 * 批量创建/更新 ROM 测量数据
 */
export async function batchUpsertRomMeasurements(data: RomInputData): Promise<RomMeasurement[]> {
  const response = await fetch(`${API_BASE_URL}/api/user/rom-measurements/batch`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  const result = await handleApiResponse<{ data: RomMeasurement[] }>(response)
  return result.data
}

/**
 * 删除 ROM 测量数据
 */
export async function deleteRomMeasurement(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/rom-measurements/${id}`, {
    method: 'DELETE',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}

/**
 * 获取 ROM 对比数据（所有周的数据）
 */
export async function getRomCompareData(userPlanId: string): Promise<RomCompareData> {
  const url = new URL(`${API_BASE_URL}/api/user/rom-measurements/compare`)
  url.searchParams.set('userPlanId', userPlanId)
  if (ENGLISH_ONLY) url.searchParams.set('language', 'en')
  const response = await fetch(url.toString(), getApiOptions(true))
  const data = await handleApiResponse<{ data: RomCompareData }>(response)
  return data.data
}
