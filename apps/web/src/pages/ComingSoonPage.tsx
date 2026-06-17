import { useTranslation } from 'react-i18next'
import { useParams, Link } from 'react-router-dom'
import { Hammer, ChevronLeft } from 'lucide-react'
import { getBodyPart } from '@/lib/body-parts'

/** Branded "under construction" placeholder. Reused for any not-yet-built area. */
export default function ComingSoonPage() {
  const { t, i18n } = useTranslation()
  const { bodyPart } = useParams()
  const bp = getBodyPart(bodyPart)
  const isZh = i18n.language.startsWith('zh')
  const name = bp ? (isZh ? bp.zh : bp.en) : ''

  return (
    <div className="flex min-h-[80vh] flex-col px-4 pt-safe-page fade-in">
      <Link
        to="/library"
        className="inline-flex items-center gap-0.5 text-sm text-gray-500 transition-transform active:scale-95"
      >
        <ChevronLeft className="h-4 w-4" />
        {t('comingSoon.back')}
      </Link>

      <div className="-mt-10 flex flex-1 flex-col items-center justify-center text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FBC22E]/15">
          <Hammer className="h-9 w-9 text-[#E0A111]" />
        </div>
        {name && <p className="mb-2 text-sm font-medium text-[#E0A111]">{name}</p>}
        <h1 className="mb-2 text-2xl font-bold text-[#34322E]">{t('comingSoon.title')}</h1>
        <p className="max-w-xs text-sm text-gray-500">{t('comingSoon.subtitle')}</p>
      </div>
    </div>
  )
}
