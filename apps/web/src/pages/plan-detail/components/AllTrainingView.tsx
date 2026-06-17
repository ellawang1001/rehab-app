import React, { useMemo } from 'react'
import { Play } from 'lucide-react'
import LottieBox from '@/components/LottieBox'
import { mediaSrc } from '@/lib/user-exercises.api'
import { getExerciseName, getSetsReps } from '@/lib/localization'

interface TrainingDay {
  week: number
  day: number
  date: string
  exercises: any[]
  sessionNumber: number
}

interface AllTrainingViewProps {
  plan: any
  trainingDays: TrainingDay[]
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  checkinStatus: Record<string, string>
  onPreviewMedia?: (media: { type: 'video' | 'image'; url: string; exerciseName: string }) => void
  setGuideExercise?: (exercise: any) => void
  t: (key: string) => string
  i18n: { language: string }
}

function dayStatus(dateStr: string, checked: boolean): 'done' | 'missed' | 'today' | 'future' {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const d = new Date(dateStr); d.setHours(0, 0, 0, 0)
  if (checked) return 'done'
  const diff = Math.floor((d.getTime() - today.getTime()) / 86400000)
  if (diff === 0) return 'today'
  return diff < 0 ? 'missed' : 'future'
}

const DOT: Record<string, string> = {
  done: 'bg-emerald-500',
  missed: 'bg-red-500',
  today: 'bg-blue-500',
  future: 'bg-gray-300',
}

export const AllTrainingView = React.memo(({
  trainingDays,
  selectedDayIndex,
  onSelectDay,
  checkinStatus,
  setGuideExercise,
  i18n,
}: AllTrainingViewProps) => {
  const isZh = i18n.language.startsWith('zh')
  const wkZH = ['日', '一', '二', '三', '四', '五', '六']
  const wkEN = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

  const weeks = useMemo(() => Array.from(new Set(trainingDays.map((d) => d.week))).sort((a, b) => a - b), [trainingDays])
  const selectedDay = trainingDays[selectedDayIndex]
  const selectedWeek = selectedDay?.week ?? weeks[0]
  const daysInWeek = trainingDays.filter((d) => d.week === selectedWeek)

  // 哪些周有缺卡
  const weekHasMissed = useMemo(() => {
    const m = new Set<number>()
    for (const d of trainingDays) {
      if (dayStatus(d.date, checkinStatus[d.date] === 'COMPLETED') === 'missed') m.add(d.week)
    }
    return m
  }, [trainingDays, checkinStatus])

  if (trainingDays.length === 0) {
    return <div className="rounded-2xl bg-white py-10 text-center text-sm text-gray-400 shadow-soft">{isZh ? '暂无训练安排' : 'No training scheduled'}</div>
  }

  return (
    <div>
      {/* 周 chips */}
      <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {weeks.map((w) => {
          const active = w === selectedWeek
          const firstIdx = trainingDays.findIndex((d) => d.week === w)
          return (
            <button
              key={w}
              onClick={() => onSelectDay(firstIdx)}
              className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${active ? 'bg-[#34322E] text-white' : 'bg-gray-100 text-gray-600'}`}
            >
              {isZh ? `第${w}周` : `Wk ${w}`}
              {weekHasMissed.has(w) && !active && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-red-500" />}
            </button>
          )
        })}
      </div>

      {/* 该周每天状态 */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {daysInWeek.map((d) => {
          const idx = trainingDays.indexOf(d)
          const st = dayStatus(d.date, checkinStatus[d.date] === 'COMPLETED')
          const sel = idx === selectedDayIndex
          const dt = new Date(d.date)
          return (
            <button
              key={d.date}
              onClick={() => onSelectDay(idx)}
              className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 transition-colors ${sel ? 'bg-[#34322E] text-white' : 'bg-gray-50 text-gray-600'}`}
            >
              <span className="text-[11px] opacity-80">{(isZh ? wkZH : wkEN)[dt.getDay()]}</span>
              <span className="text-sm font-semibold">{dt.getMonth() + 1}/{dt.getDate()}</span>
              <span className={`h-2 w-2 rounded-full ${DOT[st]}`} />
            </button>
          )
        })}
      </div>

      {/* 选中日动作 */}
      {selectedDay && (
        <div className="space-y-3">
          {selectedDay.exercises.map((te) => {
            const ex = te.exercise
            const name = getExerciseName(ex, i18n.language)
            const reps = getSetsReps(te.reps, null, i18n.language)
            return (
              <div
                key={te.id}
                onClick={() => setGuideExercise?.({
                  exerciseName: name,
                  reps,
                  description: isZh ? ex.descriptionZh : ex.descriptionEn,
                  videoUrl: ex.videoUrl,
                  mediaUrl: ex.mediaUrl,
                  lottieUrl: ex.lottieUrl,
                  aiCoachConfigId: ex.aiCoachConfigId,
                })}
                className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white p-2.5 shadow-soft transition-transform active:scale-[0.99]"
              >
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
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-[#34322E]">{name}</p>
                  {isZh && <p className="truncate text-xs text-gray-400">{ex.nameEn}</p>}
                  {reps && <p className="mt-1 truncate text-xs text-gray-500">💪 {reps}</p>}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})
AllTrainingView.displayName = 'AllTrainingView'

export default AllTrainingView
