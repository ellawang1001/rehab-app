import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useTemplates } from '@/hooks/useTemplateList'
import { PlanListSkeleton } from '@/components/skeletons'
import BodyPartIcon from '@/components/BodyPartIcon'
import PageHeader from '@/components/PageHeader'
import { BODY_PARTS } from '@/lib/body-parts'

// 与「动作」页同序：按 BODY_PARTS 的解剖顺序（颈→肩→肘→腕→腰→膝→踝）
const PART_ORDER = BODY_PARTS.map((b) => b.key.toUpperCase())
const partRank = (bp?: string | null) => {
  const i = PART_ORDER.indexOf((bp || '').toUpperCase())
  return i === -1 ? 999 : i
}

export default function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const { data: allTemplates = [], isLoading } = useTemplates()
  // 髋(HIP)暂不展示；按部位排序，与「动作」页一致
  const templates = allTemplates
    .filter((tpl) => (tpl.bodyPart || '').toUpperCase() !== 'HIP')
    .slice()
    .sort((a, b) => partRank(a.bodyPart) - partRank(b.bodyPart))

  if (isLoading) {
    return (
      <div className="px-4 pb-2">
        <PageHeader title={t('nav.tabPlans')} subtitle={t('exercises.title')} />
        <PlanListSkeleton count={6} />
      </div>
    )
  }

  return (
    <div className="px-4 pb-2 fade-in">
      <PageHeader title={t('nav.tabPlans')} subtitle={t('exercises.title')} />

      {/* 计划列表：每行一个，整行点击进详情 */}
      {templates.length === 0 ? (
        <div className="rounded-2xl bg-white py-12 text-center text-sm text-muted-foreground shadow-soft">
          {t('exercises.noPlans')}
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((tpl) => {
            const weeks = tpl.totalWeeks
              ? isZh
                ? `约 ${tpl.totalWeeks} 周`
                : `~${tpl.totalWeeks} weeks`
              : null
            return (
              <Link
                key={tpl.id}
                to={`/plans/${tpl.id}`}
                className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-soft transition-transform active:scale-[0.99]"
              >
                {/* 部位小人（橙色高亮对应关节） */}
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F4F2ED] text-gray-400">
                  <BodyPartIcon part={tpl.bodyPart} className="h-full w-full object-contain p-1.5" />
                </div>

                {/* 名称 + 周期 */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-[#34322E]">
                    {isZh ? tpl.nameZh : tpl.nameEn}
                  </p>
                  {isZh && <p className="truncate text-xs text-gray-400">{tpl.nameEn}</p>}
                  {weeks && <p className="mt-1 text-xs text-gray-500">{weeks}</p>}
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
