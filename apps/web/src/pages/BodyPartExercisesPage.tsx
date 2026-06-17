import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, Link } from 'react-router-dom'
import { ChevronRight, Play } from 'lucide-react'
import LottieBox from '@/components/LottieBox'
import PageHeader from '@/components/PageHeader'
import { getBodyPart } from '@/lib/body-parts'
import { getExercisesByBodyPart, mediaSrc, type LibraryExercise } from '@/lib/user-exercises.api'

/** 某个部位的动作列表：每行一个动作（首帧缩略图 + 名称），点击进详情页。 */
export default function BodyPartExercisesPage() {
  const { t, i18n } = useTranslation()
  const { bodyPart } = useParams()
  const isZh = i18n.language.startsWith('zh')
  const bp = getBodyPart(bodyPart)
  const partName = bp ? (isZh ? bp.zh : bp.en) : ''

  const [list, setList] = useState<LibraryExercise[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let alive = true
    setList(null)
    setError(false)
    getExercisesByBodyPart(bodyPart || '')
      .then((r) => alive && setList(r.exercises))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [bodyPart])

  return (
    <div className="min-h-[80vh] px-4 pb-4 fade-in">
      <PageHeader
        back
        backTo="/library"
        title={partName}
        subtitle={list ? `${list.length} ${isZh ? '个动作' : 'exercises'}` : undefined}
      />

      {error && <p className="text-sm text-gray-400">{isZh ? '加载失败，请稍后重试' : 'Failed to load.'}</p>}

      {!error && list === null && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      )}

      {!error && list && list.length === 0 && (
        <p className="text-sm text-gray-400">{isZh ? '该部位暂无动作' : 'No exercises yet.'}</p>
      )}

      {!error && list && list.length > 0 && (
        <div className="space-y-3">
          {list.map((ex) => (
            <Link
              key={ex.id}
              to={`/library/${bodyPart}/${ex.id}`}
              className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-soft transition-transform active:scale-[0.99]"
            >
              {/* 首帧缩略图 + 播放角标 */}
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

              {/* 名称 + 体位 */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-[#34322E]">
                  {isZh ? ex.nameZh : ex.nameEn}
                </p>
                {isZh && <p className="truncate text-xs text-gray-400">{ex.nameEn}</p>}
                {(isZh ? ex.postureZh : ex.postureEn) && (
                  <p className="mt-1 truncate text-xs text-gray-500">
                    {isZh ? ex.postureZh : ex.postureEn}
                  </p>
                )}
              </div>

              <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
