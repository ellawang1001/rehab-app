import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'
import { Play, Pause, AlertTriangle } from 'lucide-react'
import type { LottieRefCurrentProps } from 'lottie-react'
import LottieBox from '@/components/LottieBox'
import PageHeader from '@/components/PageHeader'
import { getBodyPart } from '@/lib/body-parts'
import { getExerciseById, mediaSrc, type LibraryExercise } from '@/lib/user-exercises.api'

export default function ExerciseDetailPage() {
  const { i18n } = useTranslation()
  const { bodyPart, id } = useParams()
  const isZh = i18n.language.startsWith('zh')

  const [ex, setEx] = useState<LibraryExercise | null>(null)
  const [error, setError] = useState(false)
  const lottieRef = useRef<LottieRefCurrentProps>(null)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    let alive = true
    setEx(null)
    setError(false)
    getExerciseById(id || '')
      .then((r) => alive && setEx(r.exercise))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [id])

  const togglePlay = () => {
    if (!lottieRef.current) return
    if (playing) {
      lottieRef.current.pause()
      setPlaying(false)
    } else {
      lottieRef.current.play()
      setPlaying(true)
    }
  }

  const backTo = bodyPart ? `/library/${bodyPart}` : '/library'
  const partLabel = ex?.bodyPart ? getBodyPart(ex.bodyPart.toLowerCase()) : undefined

  return (
    <div className="min-h-[80vh] px-4 pb-6 fade-in">
      <PageHeader
        back
        backTo={backTo}
        title={ex ? (isZh ? ex.nameZh : ex.nameEn) : isZh ? '动作详情' : 'Exercise'}
        subtitle={ex && isZh ? ex.nameEn : undefined}
      />

      {error && <p className="mt-6 text-sm text-gray-400">{isZh ? '加载失败，请稍后重试' : 'Failed to load.'}</p>}

      {!error && !ex && <div className="mt-4 h-72 animate-pulse rounded-2xl bg-gray-100" />}

      {ex && (
        <div className="mt-4">
          {/* 大图播放器 */}
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'pause' : 'play'}
            className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F4F2ED] shadow-soft"
          >
            {ex.lottieUrl ? (
              <LottieBox
                src={mediaSrc(ex.lottieUrl)}
                autoplay
                loop
                lottieRef={lottieRef}
                className="h-full w-full"
              />
            ) : ex.mediaUrl ? (
              <img src={mediaSrc(ex.mediaUrl)} alt="" className="h-full w-full object-contain" />
            ) : null}

            {/* 播放/暂停控制 */}
            <span className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/45 backdrop-blur-sm">
              {playing ? (
                <Pause className="h-5 w-5 text-white" fill="currentColor" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 text-white" fill="currentColor" />
              )}
            </span>
          </button>


          {/* 部位 / 体位 标签 */}
          <div className="mt-3 flex flex-wrap gap-2">
            {partLabel && <Chip>{isZh ? partLabel.zh : partLabel.en}</Chip>}
            {(isZh ? ex.postureZh : ex.postureEn) && (
              <Chip>{`${isZh ? '体位' : 'Position'} · ${isZh ? ex.postureZh : ex.postureEn}`}</Chip>
            )}
            {(isZh ? ex.workingMuscleZh : ex.workingMuscleEn) && (
              <Chip>{`${isZh ? '发力' : 'Target'} · ${isZh ? ex.workingMuscleZh : ex.workingMuscleEn}`}</Chip>
            )}
          </div>

          {/* 描述 */}
          <Section title={isZh ? '动作描述' : 'How to do it'}>
            {isZh ? ex.descriptionZh : ex.descriptionEn}
          </Section>

          {/* 注意事项 */}
          {(isZh ? ex.precautionZh : ex.precautionEn) && (
            <div className="mt-5 rounded-2xl bg-amber-50 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-amber-700">
                <AlertTriangle className="h-4 w-4" />
                {isZh ? '注意事项' : 'Precautions'}
              </div>
              <p className="text-sm leading-relaxed text-amber-800">
                {isZh ? ex.precautionZh : ex.precautionEn}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">{children}</span>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h2 className="mb-1.5 text-sm font-semibold text-[#34322E]">{title}</h2>
      <p className="text-sm leading-relaxed text-gray-600">{children}</p>
    </div>
  )
}
