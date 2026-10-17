import { LoadError } from '@/components/LoadError'
import { parseLocalDate } from '@/lib/timezone'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import BodyPartIcon from '@/components/BodyPartIcon'
import PageHeader from '@/components/PageHeader'
import { useUserPlans } from '@/hooks/useUserPlans'
import { getAuthToken } from '@/lib/api'
import type { UserPlanListItem } from '@/lib/user-plans.api'

export default function MyPlansPage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const hasToken = getAuthToken() !== null
  const { data: plans = [], isLoading, error, refetch } = useUserPlans({ status: 'all', planType: 'all' })

  if (!hasToken) {
    return (
      <div className="px-4 pb-2 fade-in">
        <PageHeader back backTo="/profile" title={t('nav.myPlans')} />
        <div className="rounded-2xl bg-white px-6 py-12 text-center shadow-soft">
          <p className="mb-2 text-base font-semibold text-[#34322E]">{isZh ? '请先登录' : 'Please log in'}</p>
          <p className="mb-5 text-sm text-gray-500">{isZh ? '登录后查看你的训练计划' : 'Log in to see your plans'}</p>
          <Link to="/profile" className="inline-block rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 px-6 py-2 text-sm font-semibold text-white">
            {isZh ? '去登录' : 'Log in'}
          </Link>
        </div>
      </div>
    )
  }

  if (error) return <LoadError onRetry={refetch} />

  const active = plans.filter((p) => p.status === 'ACTIVE')
  const completed = plans.filter((p) => p.status === 'COMPLETED')

  return (
    <div className="px-4 pb-2 fade-in">
      <PageHeader back backTo="/profile" title={t('nav.myPlans')} />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[88px] animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-2xl bg-white py-12 text-center shadow-soft">
          <p className="mb-3 text-sm text-gray-400">{isZh ? '还没有训练计划' : 'No plans yet'}</p>
          <Link
            to="/plans"
            className="inline-block rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white"
          >
            {isZh ? '去添加计划' : 'Add a plan'}
          </Link>
        </div>
      ) : (
        <>
          {/* 进行中 */}
          <section className="mb-7">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#34322E]">
              {isZh ? '进行中' : 'In progress'}
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-600">
                {active.length}
              </span>
            </h2>
            {active.length === 0 ? (
              <div className="rounded-2xl bg-white py-8 text-center text-sm text-gray-400 shadow-soft">
                {isZh ? '暂无进行中的计划' : 'No active plans'}
              </div>
            ) : (
              <div className="space-y-3">
                {active.map((p) => (
                  <PlanRow key={p.id} plan={p} isZh={isZh} t={t} />
                ))}
              </div>
            )}
          </section>

          {/* 已完成 */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#34322E]">
              {isZh ? '已完成' : 'Completed'}
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-600">
                {completed.length}
              </span>
            </h2>
            {completed.length === 0 ? (
              <div className="rounded-2xl bg-white py-8 text-center text-sm text-gray-400 shadow-soft">
                {isZh ? '暂无已完成的计划' : 'No completed plans'}
              </div>
            ) : (
              <div className="space-y-3">
                {completed.map((p) => (
                  <PlanRow key={p.id} plan={p} isZh={isZh} t={t} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function PlanRow({ plan, isZh, t }: { plan: UserPlanListItem; isZh: boolean; t: (k: string) => string }) {
  const fmtDate = (s: string) =>
    parseLocalDate(s.split('T')[0]).toLocaleDateString(isZh ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const sub =
    plan.status === 'ACTIVE'
      ? isZh ? `预计 ${fmtDate(plan.expectedEndDate)} 结束` : `Ends ${fmtDate(plan.expectedEndDate)}`
      : isZh ? '已完成' : 'Completed'

  return (
    <Link
      to={`/my-plans/${plan.id}`}
      className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-soft transition-transform active:scale-[0.99]"
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F4F2ED] text-gray-400">
        <BodyPartIcon part={plan.template.bodyPart} className="h-full w-full object-contain p-1.5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold text-[#34322E]">
          {isZh ? plan.template.nameZh : plan.template.nameEn}
        </p>
        {isZh && <p className="truncate text-xs text-gray-400">{plan.template.nameEn}</p>}
        <p className="mt-1 truncate text-xs text-gray-500">{sub}</p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
    </Link>
  )
}
