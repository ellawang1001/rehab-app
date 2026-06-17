// 本地化工具函数 - 根据语言选择对应的字段

import type { RehabTemplate } from '@/lib/resources.api'

/**
 * 根据语言获取字段值
 * @param zhValue 中文值
 * @param enValue 英文值
 * @param language 当前语言
 * @param fallback 回退值（可选）
 */
export function getLocalizedField<T = string>(
  zhValue: T | null | undefined,
  enValue: T | null | undefined,
  language: string,
  fallback?: T
): T {
  const value = language === 'zh' ? zhValue : enValue
  return (value ?? fallback ?? zhValue) as T
}

/**
 * 快捷函数：根据语言获取模板名称
 */
export function getTemplateName(template: { nameZh: string; nameEn?: string | null }, language: string): string {
  return language.startsWith('zh') ? template.nameZh : (template.nameEn || template.nameZh)
}

/**
 * 快捷函数：根据语言获取锻炼名称
 */
export function getExerciseName(exercise: { nameZh: string; nameEn?: string | null }, language: string): string {
  return language.startsWith('zh') ? exercise.nameZh : (exercise.nameEn || exercise.nameZh)
}

/**
 * 解析并翻译训练频率
 * 中文格式："每周 X 次" -> 英文："X times/week"
 */
export function getDailyFrequency(
  frequencyZh: string | null | undefined,
  frequencyEn: string | null | undefined,
  language: string
): string {
  // 英文优先
  if (language !== 'zh') {
    if (frequencyEn) return frequencyEn
    // 解析中文格式"每周 X 次"
    const match = frequencyZh?.match(/每周 (\d+) 次/)
    if (match) {
      const count = match[1]
      return `${count} time${count !== '1' ? 's' : ''}/week`
    }
  }
  // 中文或回退
  return frequencyZh || ''
}

/**
 * 解析并翻译组数次数
 * 中文格式："X 组" 或 "X 组 xY 次" -> 英文："X sets" 或 "X sets x Y reps"
 */
export function getSetsReps(
  setsRepsZh: string | null | undefined,
  setsRepsEn: string | null | undefined,
  language: string
): string {
  // 英文优先
  if (language !== 'zh') {
    if (setsRepsEn) return setsRepsEn
    // 解析中文格式
    // 格式 1: "X 组 xY 次"
    const matchWithReps = setsRepsZh?.match(/(\d+) 组\s*(?:x\s*(\d+) 次)?/)
    if (matchWithReps) {
      const sets = matchWithReps[1]
      const reps = matchWithReps[2]
      return reps ? `${sets} sets x ${reps} reps` : `${sets} sets`
    }
    // 格式 2: 纯数字 + 组
    const matchSetsOnly = setsRepsZh?.match(/(\d+) 组/)
    if (matchSetsOnly) {
      return `${matchSetsOnly[1]} sets`
    }
  }
  // 中文或回退
  return setsRepsZh || ''
}

/**
 * 本地化康复/锻炼模板
 */
export function localizeTemplate(
  template: RehabTemplate,
  language: string
): {
  id: string
  name: string
  description: string | null
  type: 'REHAB' | 'FITNESS' | undefined
  isActive: boolean
  exercises?: {
    id: string
    name: string
    description: string
    frequency: string
    setsReps: string
    durationSeconds: number | null
    startWeek: number
    endWeek: number
  }[]
} {
  return {
    id: template.id,
    name: getLocalizedField(template.nameZh, template.nameEn, language, 'Unnamed'),
    description: getLocalizedField(template.descriptionZh, null, language, null),
    type: template.rehabType,
    isActive: template.isActive,
    exercises: template.exercises?.map(ex => ({
      id: ex.id,
      name: getLocalizedField(
        ex.exercise.nameZh,
        ex.exercise.nameEn,
        language,
        'Unknown Exercise'
      ),
      description: getLocalizedField(
        ex.exercise.descriptionZh,
        ex.exercise.descriptionEn,
        language,
        ''
      ),
      frequency: getDailyFrequency(ex.dailyFrequencyZh, ex.dailyFrequencyEn, language),
      setsReps: getSetsReps(ex.setsRepsZh, ex.setsRepsEn, language),
      durationSeconds: ex.durationSeconds,
      startWeek: ex.startWeek,
      endWeek: ex.endWeek,
    })),
  }
}
