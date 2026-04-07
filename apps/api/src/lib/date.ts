/**
 * Date/Timezone utility functions for global timezone support
 *
 * Key principles:
 * - Store dates as UTC midnight timestamps in the database
 * - Store timezone as IANA string (e.g., "Asia/Shanghai", "America/New_York")
 * - Calculate dayInPlan in user's timezone context
 * - intervalDays mode: dayInPlan % intervalDays === 0 determines training day
 */

/**
 * Convert a local date string (YYYY-MM-DD) to UTC Date object
 * treating the input as being in the user's timezone.
 *
 * Example: toUserTimezoneUtc("2026-04-15", "Asia/Shanghai")
 * returns UTC date that represents 2026-04-15 00:00 Shanghai time
 */
export function toUserTimezoneUtc(dateStr: string, timeZone: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number)
  // Create date at UTC midnight
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0))
  // Get what that midnight is in the target timezone
  const tzDate = new Date(date.toLocaleString('en-US', { timeZone }))
  // Calculate offset needed to shift UTC to timezone midnight
  const offset = date.getTime() - tzDate.getTime()
  return new Date(date.getTime() + offset)
}

/**
 * Get today's date in YYYY-MM-DD format for a given timezone
 */
export function getTodayStr(timeZone: string): string {
  return new Date().toLocaleDateString('en-CA', { timeZone })
}

/**
 * Calculate dayInPlan: number of days since startDate in user's timezone
 *
 * dayInPlan = 0 means the first day of the plan
 * dayInPlan = 7 means exactly one week has passed
 */
export function getDayInPlan(startDateStr: string, timezone: string, todayStr?: string): number {
  const today = todayStr || getTodayStr(timezone)
  const start = toUserTimezoneUtc(startDateStr, timezone).getTime()
  const todayMidnight = toUserTimezoneUtc(today, timezone).getTime()
  return Math.floor((todayMidnight - start) / (24 * 60 * 60 * 1000))
}

/**
 * Get current week number from dayInPlan
 * Week 1: days 0-6, Week 2: days 7-13, etc.
 */
export function getCurrentWeek(dayInPlan: number): number {
  return Math.floor(dayInPlan / 7) + 1
}

/**
 * Check if an exercise should be performed today based on interval mode or weekly mode
 *
 * Priority: intervalDays > scheduledDays (weekly mode fallback)
 *
 * @param dayInPlan - Days since plan start
 * @param exercise - Exercise with intervalDays or scheduledDays
 */
export function hasTaskToday(dayInPlan: number, exercise: {
  intervalDays?: number | null
  scheduledDays?: any
  startWeek: number
  endWeek: number
}): boolean {
  const currentWeek = getCurrentWeek(dayInPlan)

  // Check week range first
  if (currentWeek < exercise.startWeek || currentWeek > exercise.endWeek) {
    return false
  }

  // Interval mode priority: every N days
  if (exercise.intervalDays && exercise.intervalDays > 0) {
    return dayInPlan % exercise.intervalDays === 0
  }

  // Fallback to weekly mode (backward compatibility)
  if (!exercise.scheduledDays) return false
  const scheduledDays = Array.isArray(exercise.scheduledDays)
    ? exercise.scheduledDays
    : JSON.parse(exercise.scheduledDays || '[]')
  const dayInCycle = dayInPlan % 7
  return scheduledDays.includes(dayInCycle)
}

/**
 * Calculate the expected completion date for a plan in interval mode
 * Returns the date when the last exercise will be completed
 */
export function calculateExpectedEndDate(
  startDateStr: string,
  timezone: string,
  exercises: Array<{ intervalDays?: number | null; scheduledDays?: any; endWeek: number }>
): string {
  if (exercises.length === 0) {
    return startDateStr
  }

  // Find the exercise with the latest end week
  const maxEndWeek = Math.max(...exercises.map(e => e.endWeek))

  // For interval mode, calculate the last training day
  // The last day could be at the end of the maxEndWeek period
  const lastWeekEndDay = maxEndWeek * 7 // Day index at end of maxEndWeek

  // For interval mode, find the last training day <= lastWeekEndDay
  let maxLastDay = 0
  for (const exercise of exercises) {
    if (exercise.intervalDays && exercise.intervalDays > 0) {
      // Last training day for this exercise within its endWeek
      const exerciseEndWeek = exercise.endWeek
      const exerciseEndDay = exerciseEndWeek * 7 - 1
      // Find largest dayInPlan <= exerciseEndDay where dayInPlan % intervalDays === 0
      const lastTrainingDay = Math.floor(exerciseEndDay / exercise.intervalDays) * exercise.intervalDays
      if (lastTrainingDay > maxLastDay) {
        maxLastDay = lastTrainingDay
      }
    }
  }

  // If no interval exercises, use maxEndWeek
  if (maxLastDay === 0) {
    maxLastDay = maxEndWeek * 7 - 1
  }

  // Convert to date string
  const startDate = toUserTimezoneUtc(startDateStr, timezone)
  const endDate = new Date(startDate.getTime() + maxLastDay * 24 * 60 * 60 * 1000)
  return endDate.toISOString().split('T')[0]
}
