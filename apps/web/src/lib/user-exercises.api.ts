// 用户端只读动作 API（按部位）
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface LibraryExercise {
  id: string
  nameZh: string
  nameEn: string
  descriptionZh: string
  descriptionEn: string
  precautionZh?: string | null
  precautionEn?: string | null
  workingMuscleZh?: string | null
  workingMuscleEn?: string | null
  postureZh?: string | null
  postureEn?: string | null
  bodyPart?: string | null
  mediaUrl?: string | null
  lottieUrl?: string | null
  videoUrl?: string | null
  aiCoachConfigId?: string | null
}

/** 媒体相对路径（/uploads/...）拼成完整地址 */
export function mediaSrc(url?: string | null): string | undefined {
  if (!url) return undefined
  return url.startsWith('http') ? url : `${API_BASE_URL}${url}`
}

export async function getExercisesByBodyPart(bodyPart: string): Promise<{ exercises: LibraryExercise[] }> {
  const res = await fetch(
    `${API_BASE_URL}/api/exercises?bodyPart=${encodeURIComponent(bodyPart.toUpperCase())}`,
    { ...getApiOptions(true) },
  )
  return handleApiResponse<{ exercises: LibraryExercise[] }>(res)
}

export async function getExerciseById(id: string): Promise<{ exercise: LibraryExercise }> {
  const res = await fetch(`${API_BASE_URL}/api/exercises/${encodeURIComponent(id)}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ exercise: LibraryExercise }>(res)
}
