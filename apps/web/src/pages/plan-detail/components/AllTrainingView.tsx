import React from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { getExerciseName } from '@/lib/localization'

interface TrainingDay {
  week: number
  day: number
  date: string
  exercises: any[]
  sessionNumber: number
  checkinStatus?: 'COMPLETED' | 'MISSED' | 'PENDING'
}

interface AllTrainingViewProps {
  plan: any
  trainingDays: TrainingDay[]
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  checkinStatus: Record<string, string>
  onPreviewMedia: (media: { type: 'video' | 'image'; url: string; exerciseName: string }) => void
  t: (key: string) => string
  i18n: { language: string }
}

function formatDate(dateStr: string, language: string): string {
  const date = new Date(dateStr)
  const weekdaysZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const weekdaysEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  if (language === 'zh') {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日，${weekdaysZH[date.getDay()]}`
  } else {
    return `${monthsEN[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}, ${weekdaysEN[date.getDay()]}`
  }
}

function getDayStatus(dateStr: string): 'past' | 'today' | 'future' {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const checkDate = new Date(dateStr)
  checkDate.setHours(0, 0, 0, 0)

  const diffDays = Math.floor((checkDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'past'
  if (diffDays === 0) return 'today'
  return 'future'
}

export const AllTrainingView = React.memo(({
  plan,
  trainingDays,
  selectedDayIndex,
  onSelectDay,
  checkinStatus,
  onPreviewMedia,
  t,
  i18n,
}: AllTrainingViewProps) => {
  const isZh = i18n.language === 'zh'
  const selectedDay = trainingDays[selectedDayIndex]

  return (
    <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
      <CardContent className="pt-6">
        {/* 训练日选择器 */}
        <div className="mb-4">
          <Select
            value={selectedDayIndex.toString()}
            onValueChange={(value) => onSelectDay(parseInt(value))}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t('planDetail.selectTrainingDay')} />
            </SelectTrigger>
            <SelectContent className="bg-white text-gray-900">
              {trainingDays.map((day, index) => {
                const dayStatus = getDayStatus(day.date)
                const isToday = dayStatus === 'today'
                const isPast = dayStatus === 'past'
                const hasCheckin = checkinStatus[day.date] === 'COMPLETED'

                return (
                  <SelectItem key={day.date} value={index.toString()}>
                    <div className="flex items-center gap-2">
                      <span className={isToday ? 'text-blue-600 font-medium' : isPast ? 'text-gray-400' : ''}>
                        {formatDate(day.date, i18n.language)}
                      </span>
                      {isToday && <span className="text-blue-600 text-xs">{isZh ? '今日计划' : "Today's Plan"}</span>}
                      {hasCheckin && <span className="text-green-500">✓</span>}
                      {!hasCheckin && isPast && <span className="text-red-500">✕</span>}
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>

        {/* 选中的训练日内容 */}
        {selectedDay && (
          <div className="space-y-3">
            {selectedDay.exercises.map((exercise, index) => {
              return (
                <div
                  key={exercise.id}
                  className="p-4 bg-white rounded-lg border"
                >
                  {/* 动作名称 */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-medium text-sm">
                      {index + 1}
                    </div>
                    <h5 className="font-medium">{getExerciseName(exercise.exercise, i18n.language)}</h5>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
})
AllTrainingView.displayName = 'AllTrainingView'

export default AllTrainingView
