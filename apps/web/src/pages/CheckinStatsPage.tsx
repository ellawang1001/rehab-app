import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Flame, CheckCircle2, XCircle } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useCheckinStatsByPlan } from '@/hooks/useCheckins'
import { useUserPlans } from '@/hooks/useUserPlans'
import { getExerciseName } from '@/lib/localization'
import PageHeader from '@/components/PageHeader'

export default function CheckinStatsPage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')

  const { data: allPlans = [], isLoading: plansLoading, error: plansError } = useUserPlans({ status: 'all', planType: 'all' })

  const sortedPlans = useMemo(() => {
    return [...allPlans].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'ACTIVE' ? -1 : 1
      if (a.planType !== b.planType) return a.planType === 'REHAB' ? -1 : 1
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [allPlans])

  const [planId, setPlanId] = useState<string>('')
  useEffect(() => {
    if (!planId && sortedPlans.length) setPlanId(sortedPlans[0].id)
  }, [sortedPlans, planId])

  const planType = sortedPlans.find((p) => p.id === planId)?.planType || null
  const { data: stats, isLoading: statsLoading } = useCheckinStatsByPlan(planId || null, planType)

  if (plansError) {
    return (
      <div className="px-4 pt-16 text-center fade-in">
        <p className="mb-3 text-sm text-gray-400">{t('checkins.statsPage.loginRequired')}</p>
        <Link to="/profile" className="text-sm font-semibold text-blue-600">{t('auth.login')}</Link>
      </div>
    )
  }

  return (
    <div className="px-4 pb-2 fade-in">
      <PageHeader back backTo="/profile" title={t('checkins.statsPage.title')} />

      {plansLoading ? (
        <div className="space-y-4">
          <div className="h-11 animate-pulse rounded-xl bg-gray-100" />
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />)}
          </div>
          <div className="h-56 animate-pulse rounded-2xl bg-gray-100" />
        </div>
      ) : sortedPlans.length === 0 ? (
        <div className="rounded-2xl bg-white py-12 text-center text-sm text-gray-400 shadow-soft">
          {t('checkins.statsPage.noPlans')}
        </div>
      ) : (
        <>
          {/* 计划选择 */}
          <Select value={planId} onValueChange={setPlanId}>
            <SelectTrigger className="mb-5 w-full rounded-xl border-gray-200 bg-white">
              <SelectValue placeholder={t('checkins.statsPage.selectPlanPlaceholder')} />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {sortedPlans.map((plan) => (
                <SelectItem key={plan.id} value={plan.id}>
                  {getExerciseName(plan.template, i18n.language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {statsLoading ? (
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />)}
            </div>
          ) : (
            <>
              {/* 三个统计 */}
              <div className="grid grid-cols-3 gap-3">
                <StatCard icon={<Flame className="h-5 w-5" />} tint="text-orange-500 bg-orange-50" value={stats?.streak || 0} label={t('checkins.statsPage.consecutiveDays')} />
                <StatCard icon={<CheckCircle2 className="h-5 w-5" />} tint="text-emerald-500 bg-emerald-50" value={stats?.completedCheckins || 0} label={t('checkins.statsPage.completedCheckins')} />
                <StatCard icon={<XCircle className="h-5 w-5" />} tint="text-red-500 bg-red-50" value={stats?.missedCheckins || 0} label={t('checkins.statsPage.missedCheckins')} />
              </div>

              {/* 完成率 */}
              <div className="mt-4 rounded-2xl bg-white p-5 shadow-soft">
                <div className="mb-2 flex items-end justify-between">
                  <span className="text-sm font-bold text-[#34322E]">{t('checkins.statsPage.completionRate')}</span>
                  <span className="text-3xl font-bold text-[#34322E]">{(stats?.completionRate || 0).toFixed(0)}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500" style={{ width: `${stats?.completionRate || 0}%` }} />
                </div>
                <div className="mt-2 flex justify-between text-xs text-gray-400">
                  <span>{t('checkins.stats.completed')} {stats?.completedCheckins || 0}</span>
                  <span>{t('checkins.stats.missed')} {stats?.missedCheckins || 0}</span>
                  <span>{t('checkins.stats.skipped')} {stats?.skippedCheckins || 0}</span>
                </div>
              </div>

              {/* 近8周趋势 */}
              <div className="mt-4 rounded-2xl bg-white p-5 shadow-soft">
                <p className="mb-4 text-sm font-bold text-[#34322E]">{t('checkins.statsPage.weeklyTrend')}</p>
                {stats?.weeklyCompletionRates && stats.weeklyCompletionRates.length > 0 ? (
                  <div className="flex h-40 items-stretch justify-between gap-2">
                    {stats.weeklyCompletionRates.map((item, index) => (
                      <div key={index} className="flex flex-1 flex-col items-center gap-1.5">
                        <span className="text-[10px] font-medium text-gray-400">{Math.round(item.rate * 100)}%</span>
                        <div className="flex w-full flex-1 items-end">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-blue-500 to-indigo-500"
                            style={{ height: `${Math.max(item.rate * 100, item.rate > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-400">{item.week}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm text-gray-400">{t('checkins.statsPage.noData')}</p>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

function StatCard({ icon, tint, value, label }: { icon: React.ReactNode; tint: string; value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 text-center shadow-soft">
      <span className={`mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-full ${tint}`}>{icon}</span>
      <div className="text-2xl font-bold text-[#34322E]">{value}</div>
      <div className="mt-0.5 text-[11px] leading-tight text-gray-500">{label}</div>
    </div>
  )
}
