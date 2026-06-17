import React from 'react'
import { Play, Camera, CheckCircle2 } from 'lucide-react'
import LottieBox from '@/components/LottieBox'
import { mediaSrc } from '@/lib/user-exercises.api'
import { getExerciseName, getSetsReps } from '@/lib/localization'
import type { TodayTrainingData } from '@/hooks/useTodayTraining'

interface TodayPlanViewLiteProps {
  todayData: TodayTrainingData
  checkinStatus: Record<string, string>
  checkingIn: boolean
  onCheckin: () => void
  onMonitor: (exercise: { exerciseName: string; videoUrl?: string | null; mediaUrl?: string | null; aiCoachConfigId?: string | null }) => void
  onPreviewMedia: (media: { type: 'video' | 'image'; url: string; exerciseName: string }) => void
  setGuideExercise: (exercise: {
    exerciseName: string
    reps: string
    description: string
    videoUrl?: string | null
    mediaUrl?: string | null
    lottieUrl?: string | null
    aiCoachConfigId?: string | null
  }) => void
  t: (key: string) => string
  i18n: { language: string }
}

export const TodayPlanViewLite = React.memo(({
  todayData,
  checkinStatus,
  checkingIn,
  onCheckin,
  onMonitor,
  setGuideExercise,
  t,
  i18n,
}: TodayPlanViewLiteProps) => {
  const isZh = i18n.language.startsWith('zh')
  const hasCheckinToday = checkinStatus[todayData.date] === 'COMPLETED'

  if (todayData.exercises.length === 0) {
    return (
      <div className="rounded-2xl bg-white py-10 text-center text-sm text-gray-400 shadow-soft">
        {t('planDetail.noTrainingToday')}
      </div>
    )
  }

  return (
    <div>
      {/* 当天 + 打卡 */}
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-[#F4F2ED] p-4">
        <div>
          <p className="text-sm font-bold text-[#34322E]">
            {isZh ? `第${todayData.week}周` : `Week ${todayData.week}`}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {todayData.exercises.length} {isZh ? '个动作' : 'exercises'}
          </p>
        </div>
        {hasCheckinToday ? (
          <span className="flex items-center gap-1 text-sm font-medium text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
            {t('planDetail.checkedIn')}
          </span>
        ) : (
          <button
            onClick={onCheckin}
            disabled={checkingIn}
            className="rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-md disabled:opacity-60"
          >
            {checkingIn ? t('common.loading') : t('planDetail.checkIn')}
          </button>
        )}
      </div>

      {/* 动作列表 */}
      <div className="space-y-3">
        {todayData.exercises.map((te) => {
          const ex = te.exercise
          const name = getExerciseName(ex, i18n.language)
          const reps = getSetsReps(te.reps, null, i18n.language)
          const aiSupported = !!ex.aiCoachConfigId

          const openGuide = () =>
            setGuideExercise({
              exerciseName: name,
              reps,
              description: isZh ? ex.descriptionZh : ex.descriptionEn,
              videoUrl: ex.videoUrl,
              mediaUrl: ex.mediaUrl,
              lottieUrl: ex.lottieUrl,
              aiCoachConfigId: ex.aiCoachConfigId,
            })

          return (
            <div
              key={te.id}
              onClick={openGuide}
              className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white p-2.5 shadow-soft transition-transform active:scale-[0.99]"
            >
              {/* 动图首帧 + 播放角标 */}
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F4F2ED]">
                {ex.lottieUrl ? (
                  <LottieBox src={mediaSrc(ex.lottieUrl)} autoplay={false} className="h-full w-full" />
                ) : ex.mediaUrl ? (
                  <img src={mediaSrc(ex.mediaUrl)} alt="" className="h-full w-full object-contain" />
                ) : null}
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Play className="ml-0.5 h-3.5 w-3.5 text-white" fill="currentColor" />
                  </span>
                </span>
              </div>

              {/* 名称 + 剂量 */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-[#34322E]">{name}</p>
                {isZh && <p className="truncate text-xs text-gray-400">{ex.nameEn}</p>}
                {reps && <p className="mt-1 truncate text-xs text-gray-500">💪 {reps}</p>}
              </div>

              {/* AI 实时检测：仅支持的动作显示 */}
              {aiSupported && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onMonitor({ exerciseName: name, videoUrl: ex.videoUrl, mediaUrl: ex.mediaUrl, aiCoachConfigId: ex.aiCoachConfigId })
                  }}
                  className="flex shrink-0 flex-col items-center gap-0.5 rounded-xl bg-blue-50 px-2.5 py-1.5 text-blue-600 transition-colors active:bg-blue-100"
                >
                  <Camera className="h-4 w-4" />
                  <span className="text-[10px] font-semibold leading-none">{isZh ? 'AI检测' : 'AI'}</span>
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
})
