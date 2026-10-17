import { normalizeEnglishDosing } from '@/lib/localization'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { X, Play, AlertTriangle, Target, Info } from 'lucide-react'
import { useTemplateDetail } from '@/hooks/useTemplateList'
import { DetailPageSkeleton } from '@/components/skeletons'
import BodyPartIcon from '@/components/BodyPartIcon'
import PageHeader from '@/components/PageHeader'
import LottieBox from '@/components/LottieBox'
import StartTrainingButton from '@/components/StartTrainingButton'
import { getBodyPart } from '@/lib/body-parts'
import { mediaSrc } from '@/lib/user-exercises.api'
import type { TemplateExercise, RehabPhase } from '@/lib/resources.api'

export default function UserRehabTemplateDetailPage() {
  const { i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const { id } = useParams<{ id: string }>()
  const { data: template, isLoading } = useTemplateDetail(id || null)
  const [week, setWeek] = useState(1)
  const [playing, setPlaying] = useState<TemplateExercise | null>(null)

  const exercises = template?.exercises || []

  // 周列表：1 .. 动作覆盖到的最大周
  const weeks = useMemo(() => {
    const maxW = exercises.reduce((m, e) => Math.max(m, e.endWeek || 0), 0)
    const top = maxW || template?.totalWeeks || 1
    return Array.from({ length: top }, (_, i) => i + 1)
  }, [exercises, template?.totalWeeks])

  // 当前周的动作 + 所属阶段
  const weekExercises = useMemo(
    () =>
      exercises
        .filter((e) => (e.startWeek || 0) <= week && week <= (e.endWeek ?? 9999))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [exercises, week],
  )
  const phase: RehabPhase | undefined = useMemo(() => {
    const pid = weekExercises[0]?.phaseId
    return (
      template?.phases?.find((p) => p.id === pid) ||
      template?.phases?.find((p) => (p.startWeek ?? 0) <= week && week <= (p.endWeek ?? 9999))
    )
  }, [template?.phases, weekExercises, week])

  if (isLoading) {
    return (
      <div className="px-4 pt-6">
        <DetailPageSkeleton />
      </div>
    )
  }
  if (!template) {
    return (
      <div className="px-4 pt-10 text-center text-sm text-gray-400">
        {isZh ? '计划不存在' : 'Plan not found.'}
      </div>
    )
  }

  const partLabel = template.bodyPart ? getBodyPart(template.bodyPart.toLowerCase()) : undefined
  const disclaimer = isZh ? template.disclaimerZh : template.disclaimerEn
  const contra = template.contraindications || []

  return (
    <div className="min-h-[80vh] px-4 pb-6 fade-in">
      <PageHeader
        back
        backTo="/plans"
        title={isZh ? template.nameZh : template.nameEn}
        subtitle={isZh ? template.nameEn : undefined}
      />

      {/* ① Hero */}
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F4F2ED] text-gray-400">
          <BodyPartIcon part={template.bodyPart} className="h-full w-full object-contain p-1.5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-500">
            {[partLabel ? (isZh ? partLabel.zh : partLabel.en) : null, template.totalWeeks ? (isZh ? `约 ${template.totalWeeks} 周` : `~${template.totalWeeks} weeks`) : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>

      {/* ② 训练禁忌（安全红线） */}
      {contra.length > 0 && (
        <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 p-4">
          <div className="mb-2 flex items-center gap-1.5 text-sm font-bold text-rose-700">
            <AlertTriangle className="h-4 w-4" />
            {isZh ? '训练禁忌' : 'Precautions'}
          </div>
          <ul className="space-y-2">
            {contra.map((c) => (
              <li key={c.id}>
                <p className="text-sm font-semibold text-rose-800">{isZh ? c.movementZh : c.movementEn}</p>
                {(isZh ? c.noteZh : c.noteEn) && (
                  <p className="mt-0.5 text-xs leading-relaxed text-rose-700/90">{isZh ? c.noteZh : c.noteEn}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ③ 加入我的训练 */}
      <div className="mt-4">
        <StartTrainingButton template={template} className="py-6 text-base" />
      </div>

      {/* ④ 周筛选器 */}
      {weeks.length > 0 && (
        <div className="mt-6">
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {weeks.map((w) => (
              <button
                key={w}
                onClick={() => setWeek(w)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  w === week ? 'bg-[#34322E] text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {isZh ? `第${w}周` : `Wk ${w}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ⑤ 阶段上下文 */}
      {phase && (
        <div className="mt-4 rounded-2xl bg-[#F4F2ED] p-4">
          <p className="text-sm font-bold text-[#34322E]">
            {isZh ? phase.nameZh : phase.nameEn}
            {phase.weekLabel && <span className="ml-2 text-xs font-normal text-gray-500">{phase.weekLabel}</span>}
          </p>
          {(isZh ? phase.goalsZh : phase.goalsEn) && (
            <div className="mt-2 flex gap-1.5 text-xs text-gray-600">
              <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{isZh ? phase.goalsZh : phase.goalsEn}</span>
            </div>
          )}
          {(isZh ? phase.precautionZh : phase.precautionEn) && (
            <div className="mt-1.5 flex gap-1.5 text-xs text-gray-600">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>{isZh ? phase.precautionZh : phase.precautionEn}</span>
            </div>
          )}
        </div>
      )}

      {/* ⑥ 当前周动作列表 */}
      <div className="mt-4 space-y-3">
        {weekExercises.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-400">{isZh ? '本周无具体动作' : 'No exercises this week.'}</p>
        ) : (
          weekExercises.map((te) => <ExerciseWeekRow key={te.id} te={te} isZh={isZh} onPlay={setPlaying} />)
        )}
      </div>

      {/* ⑦ 免责声明 */}
      {disclaimer && (
        <div className="mt-6 flex gap-2 rounded-2xl bg-gray-50 p-4">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
          <p className="text-xs leading-relaxed text-gray-500">{disclaimer}</p>
        </div>
      )}

      {/* 动图弹窗播放 */}
      {playing && <ExercisePlayerModal te={playing} isZh={isZh} onClose={() => setPlaying(null)} />}
    </div>
  )
}

function ExercisePlayerModal({
  te,
  isZh,
  onClose,
}: {
  te: TemplateExercise
  isZh: boolean
  onClose: () => void
}) {
  const ex = te.exercise
  const freq = isZh ? te.dailyFrequencyZh : te.dailyFrequencyEn
  const sets = isZh ? te.setsRepsZh : normalizeEnglishDosing(te.setsRepsEn)
  const hold = isZh ? te.holdZh : normalizeEnglishDosing(te.holdEn)
  const rom = isZh ? te.romTargetZh : te.romTargetEn

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 fade-in"
      onClick={onClose}
    >
      <div className="scale-in w-full max-w-sm rounded-2xl bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-[#34322E]">{isZh ? ex.nameZh : ex.nameEn}</p>
            {isZh && <p className="truncate text-xs text-gray-400">{ex.nameEn}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F4F2ED]">
          {ex.lottieUrl ? (
            <LottieBox src={mediaSrc(ex.lottieUrl)} autoplay loop className="h-full w-full" />
          ) : ex.mediaUrl ? (
            <img src={mediaSrc(ex.mediaUrl)} alt="" className="h-full w-full object-contain" />
          ) : null}
        </div>

        {(freq || sets || hold) && (
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
            {freq && <span>📅 {freq}</span>}
            {sets && <span>💪 {sets}</span>}
            {hold && <span>⏱ {hold}</span>}
          </div>
        )}
        {rom && (
          <p className="mt-1 flex items-start gap-1 text-xs text-gray-600">
            <Target className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
            <span>{rom}</span>
          </p>
        )}
      </div>
    </div>
  )
}

function ExerciseWeekRow({
  te,
  isZh,
  onPlay,
}: {
  te: TemplateExercise
  isZh: boolean
  onPlay: (te: TemplateExercise) => void
}) {
  const ex = te.exercise
  const freq = isZh ? te.dailyFrequencyZh : te.dailyFrequencyEn
  const sets = isZh ? te.setsRepsZh : normalizeEnglishDosing(te.setsRepsEn)
  const hold = isZh ? te.holdZh : normalizeEnglishDosing(te.holdEn)
  const rom = isZh ? te.romTargetZh : te.romTargetEn

  return (
    <button
      type="button"
      onClick={() => onPlay(te)}
      className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left shadow-soft transition-transform active:scale-[0.99]"
    >
      {/* 动图首帧 + 播放角标 */}
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F4F2ED]">
        {ex.lottieUrl ? (
          <LottieBox src={mediaSrc(ex.lottieUrl)} autoplay={false} className="h-full w-full" />
        ) : ex.mediaUrl ? (
          <img src={mediaSrc(ex.mediaUrl)} alt="" className="h-full w-full object-contain" />
        ) : null}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
            <Play className="ml-0.5 h-4 w-4 text-white" fill="currentColor" />
          </span>
        </span>
      </div>

      {/* 名称 + 剂量 + ROM */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold text-[#34322E]">{isZh ? ex.nameZh : ex.nameEn}</p>
        {isZh && <p className="truncate text-xs text-gray-400">{ex.nameEn}</p>}
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500">
          {freq && <span>📅 {freq}</span>}
          {sets && <span>💪 {sets}</span>}
          {hold && <span>⏱ {hold}</span>}
        </div>
        {rom && (
          <p className="mt-0.5 flex items-start gap-1 text-xs text-gray-600">
            <Target className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
            <span className="line-clamp-1">{rom}</span>
          </p>
        )}
      </div>
    </button>
  )
}
