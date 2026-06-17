export interface BodyPart {
  /** canonical key（小写，对应 Exercise.bodyPart 的大写枚举） */
  key: string
  zh: string
  en: string
  /** tailwind gradient classes for the banner */
  gradient: string
  /** 图标淡色底（白卡上的点缀色） */
  tint: string
}

/** 动作 (Exercises) landing tab 的部位卡片，按解剖自上而下排列。 */
export const BODY_PARTS: BodyPart[] = [
  { key: 'neck', zh: '颈部训练', en: 'Neck', gradient: 'from-amber-400 to-orange-500', tint: 'bg-amber-50' },
  { key: 'shoulder', zh: '肩部训练', en: 'Shoulder', gradient: 'from-rose-400 to-pink-600', tint: 'bg-rose-50' },
  { key: 'elbow', zh: '肘部训练', en: 'Elbow', gradient: 'from-sky-400 to-blue-600', tint: 'bg-sky-50' },
  { key: 'wrist', zh: '腕部训练', en: 'Wrist', gradient: 'from-teal-400 to-emerald-600', tint: 'bg-teal-50' },
  { key: 'lumbar', zh: '腰部训练', en: 'Lumbar', gradient: 'from-violet-400 to-purple-600', tint: 'bg-violet-50' },
  { key: 'knee', zh: '膝部训练', en: 'Knee', gradient: 'from-indigo-400 to-indigo-600', tint: 'bg-indigo-50' },
  { key: 'ankle', zh: '踝部训练', en: 'Ankle', gradient: 'from-cyan-400 to-cyan-600', tint: 'bg-cyan-50' },
]

export function getBodyPart(key?: string): BodyPart | undefined {
  return BODY_PARTS.find((b) => b.key === key)
}
