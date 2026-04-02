/**
 * 用户角色常量
 */
export const Role = {
  ADMIN: 'ADMIN' as const,
  USER: 'USER' as const,
}

export type Role = typeof Role[keyof typeof Role]

/**
 * 语言偏好常量
 */
export const Language = {
  ZH: 'ZH' as const,
  EN: 'EN' as const,
}

export type Language = typeof Language[keyof typeof Language]

/**
 * 动作类型常量
 */
export const ExerciseType = {
  REHAB: 'REHAB' as const,
  FITNESS: 'FITNESS' as const,
}

export type ExerciseType = typeof ExerciseType[keyof typeof ExerciseType]

/**
 * 计划状态常量
 */
export const PlanStatus = {
  ACTIVE: 'ACTIVE' as const,
  COMPLETED: 'COMPLETED' as const,
}

export type PlanStatus = typeof PlanStatus[keyof typeof PlanStatus]

/**
 * 打卡状态常量
 */
export const CheckinStatus = {
  COMPLETED: 'COMPLETED' as const,
  SKIPPED: 'SKIPPED' as const,
  MISSED: 'MISSED' as const,
}

export type CheckinStatus = typeof CheckinStatus[keyof typeof CheckinStatus]

/**
 * 通知类型常量
 */
export const NotificationType = {
  EMAIL_CHECKIN_REMINDER: 'EMAIL_CHECKIN_REMINDER' as const,
  EMAIL_PLAN_COMPLETE: 'EMAIL_PLAN_COMPLETE' as const,
  EMAIL_WEEKLY_SUMMARY: 'EMAIL_WEEKLY_SUMMARY' as const,
}

export type NotificationType = typeof NotificationType[keyof typeof NotificationType]

/**
 * 通知状态常量
 */
export const NotificationStatus = {
  PENDING: 'PENDING' as const,
  SENT: 'SENT' as const,
  FAILED: 'FAILED' as const,
}

export type NotificationStatus = typeof NotificationStatus[keyof typeof NotificationStatus]

/**
 * 难度等级常量
 */
export const Difficulty = {
  BEGINNER: 'BEGINNER' as const,
  INTERMEDIATE: 'INTERMEDIATE' as const,
  ADVANCED: 'ADVANCED' as const,
}

export type Difficulty = typeof Difficulty[keyof typeof Difficulty]
