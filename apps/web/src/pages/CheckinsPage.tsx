import { LoadError } from '@/components/LoadError'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Circle, CheckCircle2, ChevronRight } from 'lucide-react'
import { getAuthToken } from '@/lib/api'
import { useTodayCheckinsAll } from '@/hooks/useCheckins'
import { getExerciseName } from '@/lib/localization'
import PageHeader from '@/components/PageHeader'

export default function CheckinsPage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const hasToken = getAuthToken() !== null

  const { data: todayData, isLoading, error, refetch } = useTodayCheckinsAll()
  const pendingTasks = todayData?.pendingTasks ?? []
  const completedTasks = todayData?.completedTasks ?? []

  const formattedDate = useMemo(() => {
    const today = new Date()
    const wkZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    const wkEN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return isZh
      ? `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日 · ${wkZH[today.getDay()]}`
      : `${today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} · ${wkEN[today.getDay()]}`
  }, [isZh])

  if (!hasToken) {
    return (
      <div className="px-4 pb-2 fade-in">
        <PageHeader title={t('checkins.title')} subtitle={formattedDate} />
        <div className="rounded-2xl bg-white px-6 py-12 text-center shadow-soft">
          <p className="mb-2 text-base font-semibold text-[#34322E]">{t('checkins.loginRequired')}</p>
          <p className="mb-5 text-sm text-gray-500">{t('checkins.loginRequiredDesc')}</p>
          <Link
            to="/profile"
            className="inline-block rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 px-6 py-2 text-sm font-semibold text-white"
          >
            {t('common.login')}
          </Link>
        </div>
      </div>
    )
  }

  if (error) return <LoadError onRetry={refetch} />

  return (
    <div className="px-4 pb-2 fade-in">
      <PageHeader title={t('checkins.title')} subtitle={formattedDate} />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-[68px] animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : (
        <>
          {/* 今日待打卡 */}
          <section className="mb-7">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#34322E]">
              {isZh ? '今日待打卡' : 'To check in today'}
              <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-600">
                {pendingTasks.length}
              </span>
            </h2>

            {pendingTasks.length === 0 ? (
              <div className="rounded-2xl bg-white py-10 text-center shadow-soft">
                <div className="mb-2 text-4xl">🎉</div>
                <p className="text-sm text-gray-400">{t('checkins.allCompleted')}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingTasks.map((task) => (
                  <Link
                    key={task.planId}
                    to={`/my-plans/${task.planId}`}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-soft transition-transform active:scale-[0.99]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                      <Circle className="h-5 w-5" strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-[#34322E]">
                        {getExerciseName(task, i18n.language)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-3.5 py-1.5 text-xs font-semibold text-white">
                      {t('checkins.goToCheckin')}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* 今日已完成 */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#34322E]">
              {isZh ? '今日已完成' : 'Completed today'}
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-600">
                {completedTasks.length}
              </span>
            </h2>

            {completedTasks.length === 0 ? (
              <div className="rounded-2xl bg-white py-10 text-center text-sm text-gray-400 shadow-soft">
                {t('checkins.noCompleted')}
              </div>
            ) : (
              <div className="space-y-3">
                {completedTasks.map((task) => (
                  <Link
                    key={task.planId}
                    to={`/my-plans/${task.planId}`}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-soft transition-transform active:scale-[0.99]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-[#34322E]">
                        {getExerciseName(task, i18n.language)}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-gray-300" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
