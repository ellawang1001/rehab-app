import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BODY_PARTS } from '@/lib/body-parts'
import BodyPartIcon from '@/components/BodyPartIcon'
import PageHeader from '@/components/PageHeader'

/** 动作 (Exercises) landing tab — body-part banner cards. */
export default function ExerciseLibraryPage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')

  return (
    <div className="px-4 pb-2 fade-in">
      <PageHeader title={t('nav.tabExercises')} subtitle={t('library.subtitle')} />

      <div className="space-y-3">
        {BODY_PARTS.map((bp) => (
          <Link
            key={bp.key}
            to={`/library/${bp.key}`}
            className="flex h-24 items-stretch overflow-hidden rounded-2xl bg-white shadow-soft transition-transform active:scale-[0.98]"
          >
            <div className="flex min-w-0 flex-1 flex-col justify-center pl-5">
              <p className="text-xl font-bold text-[#34322E]">{isZh ? bp.zh : bp.en}</p>
              {isZh && <p className="mt-0.5 text-sm text-gray-400">{bp.en}</p>}
            </div>
            <div className={`flex w-28 shrink-0 items-center justify-center ${bp.tint}`}>
              <BodyPartIcon part={bp.key} className="h-[5.25rem] w-[5.25rem] object-contain" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
