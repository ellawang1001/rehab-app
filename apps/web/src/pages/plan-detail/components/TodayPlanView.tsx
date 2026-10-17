import { toLocalDateStr, parseLocalDate } from '@/lib/timezone'
import React from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { getExerciseName, getSetsReps } from '@/lib/localization'

interface TrainingDay {
  week: number
  day: number
  date: string
  exercises: any[]
  sessionNumber: number
  checkinStatus?: 'COMPLETED' | 'MISSED' | 'PENDING'
}

interface TodayPlanViewProps {
  plan: any
  planType: 'REHAB' | 'FITNESS' | null
  trainingDays: TrainingDay[]
  checkinStatus: Record<string, string>
  checkingIn: boolean
  onCheckin: (date: string) => void
  onMonitor: (exercise: { exerciseName: string; videoUrl?: string | null; mediaUrl?: string | null; aiCoachConfigId?: string | null }) => void
  onPreviewMedia: (media: { type: 'video' | 'image'; url: string; exerciseName: string }) => void
  setGuideExercise: (exercise: {
    exerciseName: string
    reps: string
    description: string
    videoUrl?: string | null
    mediaUrl?: string | null
    lottieUrl?: string | null
  }) => void
  t: (key: string) => string
  i18n: { language: string }
}

function formatDate(dateStr: string, language: string): string {
  const date = parseLocalDate(dateStr)
  const weekdaysZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const weekdaysEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  if (language === 'zh') {
    return `${dateStr.replace('-', '年').replace('-', '月')} 日，${weekdaysZH[date.getDay()]}`
  } else {
    return `${monthsEN[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}, ${weekdaysEN[date.getDay()]}`
  }
}

function getExerciseDescription(exercise: any, language: string): string {
  return language === 'zh' ? (exercise.descriptionZh || '') : (exercise.descriptionEn || '')
}

export const TodayPlanView = React.memo(({
  plan,
  planType,
  trainingDays,
  checkinStatus,
  checkingIn,
  onCheckin,
  onMonitor,
  onPreviewMedia,
  setGuideExercise,
  t,
  i18n,
}: TodayPlanViewProps) => {
  const today = toLocalDateStr(new Date())
  const todayTraining = trainingDays.find(d => d.date === today)

  return (
    <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
      <CardContent>
        {!todayTraining ? (
          <p className="text-gray-500 text-center py-8">{t('planDetail.noTrainingToday')}</p>
        ) : (
          <div className="space-y-4">
            {/* 日期标题行 + 打卡按钮 */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900">
                  {formatDate(todayTraining.date, i18n.language)}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {todayTraining.exercises.length} {t('planDetail.exercises')}
                </p>
              </div>
              {/* 打卡状态/按钮 */}
              <div>
                {(() => {
                  const hasCheckinToday = checkinStatus[todayTraining.date] === 'COMPLETED'
                  if (hasCheckinToday) {
                    return (
                      <span className="text-green-500 text-sm flex items-center gap-1">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        {t('planDetail.checkedIn')}
                      </span>
                    )
                  }
                  return (
                    <button
                      onClick={() => onCheckin(todayTraining.date)}
                      disabled={checkingIn}
                      className="px-4 py-2 bg-blue-500 text-white rounded-md text-sm hover:bg-blue-600 disabled:bg-gray-400"
                    >
                      {checkingIn ? t('common.loading') : t('planDetail.checkIn')}
                    </button>
                  )
                })()}
              </div>
            </div>

            {todayTraining.exercises.map((exercise, index) => {
              return (
                <div
                  key={exercise.id}
                  className="p-4 bg-white rounded-lg border"
                >
                  {/* 动作标题 */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-medium text-sm">
                      {index + 1}
                    </div>
                    <h5 className="font-medium">{getExerciseName(exercise.exercise, i18n.language)}</h5>
                  </div>

                  {/* 训练参数 - 只显示次数 */}
                  <div className="flex flex-wrap gap-3 mb-3 ml-9">
                    {exercise.reps && (
                      <span className="inline-flex items-center px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs">
                        💪 {getSetsReps(exercise.reps, null, i18n.language)}
                      </span>
                    )}
                  </div>

                  {/* 动作指导按钮和监测按钮 */}
                  <div className="flex items-center gap-2 ml-9">
                    <button
                      onClick={() => setGuideExercise({
                        exerciseName: getExerciseName(exercise.exercise, i18n.language),
                        reps: getSetsReps(exercise.reps, null, i18n.language),
                        description: getExerciseDescription(exercise.exercise, i18n.language),
                        videoUrl: exercise.exercise.videoUrl,
                        mediaUrl: exercise.exercise.mediaUrl,
                        lottieUrl: exercise.exercise.lottieUrl,
                      })}
                      className="ml-auto px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600 flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      {t('planDetail.exerciseGuide')}
                    </button>
                    {!!exercise.exercise.aiCoachConfigId && (
                      <button
                        onClick={() => onMonitor({
                          exerciseName: getExerciseName(exercise.exercise, i18n.language),
                          videoUrl: exercise.exercise.videoUrl,
                          mediaUrl: exercise.exercise.mediaUrl,
                          aiCoachConfigId: exercise.exercise.aiCoachConfigId,
                        })}
                        className="ml-auto px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600 flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        {t('planDetail.realtimeMonitor')}
                      </button>
                    )}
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
TodayPlanView.displayName = 'TodayPlanView'

export default TodayPlanView
