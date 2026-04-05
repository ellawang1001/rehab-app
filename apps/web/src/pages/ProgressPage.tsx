import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatsCardSkeleton, CardListSkeleton } from '@/components/skeletons'
import { getExerciseName } from '@/lib/localization'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

function getOptions(includeAuth = false): RequestInit {
  const options: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
  }

  if (includeAuth) {
    const token = localStorage.getItem('auth_token')
    if (token) {
      (options.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
  }

  return options
}

interface CheckinStats {
  totalCheckins: number
  completedCheckins: number
  missedCheckins: number
  completionRate: number
  currentStreak: number
  longestStreak: number
  weeklyCompletionRates: {
    week: string
    rate: number
  }[]
}

interface RehabPlan {
  id: string
  status: string
  currentWeek: number
  template: {
    nameZh: string
    nameEn?: string | null
    totalWeeks: number
  }
  startDate: string
}

export default function ProgressPage() {
  const { t, i18n } = useTranslation()
  const [checkinStats, setCheckinStats] = useState<CheckinStats | null>(null)
  const [rehabPlans, setRehabPlans] = useState<RehabPlan[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [checkinsRes, plansRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/user/checkins/stats`, getOptions(true)),
        fetch(`${API_BASE_URL}/api/rehab-plans`, getOptions(true)),
      ])

      const checkinsData = await checkinsRes.json()
      const plansData = await plansRes.json()

      if (checkinsRes.ok) {
        setCheckinStats(checkinsData.stats)
      }
      if (plansRes.ok) {
        setRehabPlans(plansData.plans || [])
      }
    } catch (err) {
      console.error('加载进度数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
                <div className="h-4 w-20 bg-muted animate-pulse rounded-md mt-2" />
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <div className="h-24 rounded-2xl bg-muted animate-pulse" />
          </div>
          <StatsCardSkeleton count={4} />
          <div className="grid gap-6 md:grid-cols-2 mt-6">
            <Card className="bg-white/80 backdrop-blur"><CardContent className="py-6"><CardListSkeleton count={3} /></CardContent></Card>
            <Card className="bg-white/80 backdrop-blur"><CardContent className="py-6"><CardListSkeleton count={3} /></CardContent></Card>
          </div>
        </main>
      </div>
    )
  }

  const activePlans = rehabPlans.filter((p) => p.status === 'ACTIVE')
  const completedPlans = rehabPlans.filter((p) => p.status === 'COMPLETED')

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary">康复助手</h1>
              <p className="text-sm text-gray-600">进度可视化</p>
            </div>
            <nav className="flex items-center gap-2">
              <a href="/checkins">
                <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur">打卡</Button>
              </a>
              <a href="/rehab-plans">
                <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur">康复计划</Button>
              </a>
              <a href="/profile?tab=body-measurements">
                <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur">身体数据</Button>
              </a>
              <a href="/">
                <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur">返回主页</Button>
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* 标题卡片 */}
        <div className="mb-6 fade-in">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl p-6 text-white shadow-lg">
            <h2 className="text-2xl font-bold mb-1">康复进度总览</h2>
            <p className="text-sm opacity-90">追踪您的康复进展和打卡情况</p>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-4 mb-6 slide-up">
          <Card className="bg-gradient-to-br from-blue-400 to-blue-500 border-0 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-blue-100">总打卡次数</CardDescription>
              <CardTitle className="text-3xl">{checkinStats?.totalCheckins || 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-blue-100">累计完成打卡</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-green-400 to-green-500 border-0 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-green-100">完成率</CardDescription>
              <CardTitle className="text-3xl">
                {checkinStats?.completionRate ? (checkinStats.completionRate * 100).toFixed(1) : 0}%
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-green-100">平均完成率</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-orange-400 to-orange-500 border-0 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-orange-100">{t('checkins.stats.streak')}</CardDescription>
              <CardTitle className="text-3xl">{checkinStats?.currentStreak || 0} {t('planDetail.days', { defaultValue: '天' })}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-orange-100">{t('progress.currentStreak', { defaultValue: '当前连续天数' })}</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-400 to-purple-500 border-0 text-white">
            <CardHeader className="pb-3">
              <CardDescription className="text-purple-100">{t('checkins.stats.longestStreak', { defaultValue: '最长连续' })}</CardDescription>
              <CardTitle className="text-3xl">{checkinStats?.longestStreak || 0} {t('planDetail.days', { defaultValue: '天' })}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-purple-100">{t('progress.longestStreak', { defaultValue: '历史最高记录' })}</p>
            </CardContent>
          </Card>
        </div>

        {/* Progress Section */}
        <div className="grid gap-6 md:grid-cols-2 mb-6 slide-up">
          {/* Active Plans */}
          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-primary">{t('progress.activePlans', { defaultValue: '进行中的计划' })}</CardTitle>
              <CardDescription>{t('progress.activePlansDesc', { defaultValue: '当前正在进行的康复计划' })}</CardDescription>
            </CardHeader>
            <CardContent>
              {activePlans.length === 0 ? (
                <p className="text-gray-500 text-center py-8">{t('progress.noActivePlans', { defaultValue: '暂无进行中的计划' })}</p>
              ) : (
                <div className="space-y-4">
                  {activePlans.map((plan) => {
                    const progress = (plan.currentWeek / plan.template.totalWeeks) * 100
                    return (
                      <div key={plan.id} className="border rounded-lg p-4 bg-white/50">
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium">{getExerciseName(plan.template, i18n.language)}</p>
                          <span className="text-sm text-gray-500">
                            {t('planDetail.week')} {plan.currentWeek}/{plan.template.totalWeeks}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          {t('planDetail.startDate')}: {new Date(plan.startDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Completed Plans */}
          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-primary">{t('checkins.stats.completed')}</CardTitle>
              <CardDescription>{t('progress.completedPlansDesc', { defaultValue: '已完成的康复计划' })}</CardDescription>
            </CardHeader>
            <CardContent>
              {completedPlans.length === 0 ? (
                <p className="text-gray-500 text-center py-8">{t('progress.noCompletedPlans', { defaultValue: '暂无完成的计划' })}</p>
              ) : (
                <div className="space-y-4">
                  {completedPlans.map((plan) => (
                    <div key={plan.id} className="border rounded-lg p-4 bg-gradient-to-r from-green-50 to-emerald-50">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{getExerciseName(plan.template, i18n.language)}</p>
                          <p className="text-sm text-gray-500">
                            {plan.template.totalWeeks} {t('planDetail.weeks')}
                          </p>
                        </div>
                        <span className="px-3 py-1 bg-gradient-to-r from-green-400 to-green-500 text-white rounded-full text-sm font-medium shadow">
                          {t('common.completed')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Weekly Chart */}
        {checkinStats && checkinStats.weeklyCompletionRates.length > 0 && (
          <Card className="bg-white/80 backdrop-blur slide-up">
            <CardHeader>
              <CardTitle className="text-primary">每周打卡完成率</CardTitle>
              <CardDescription>过去 8 周的打卡完成情况</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2 h-48">
                {checkinStats.weeklyCompletionRates.map((week) => (
                  <div key={week.week} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full bg-gray-200 rounded-t-md relative" style={{ flex: 1 }}>
                      <div
                        className="absolute bottom-0 w-full bg-gradient-to-t from-purple-500 to-indigo-500 rounded-t-md transition-all hover:from-purple-600 hover:to-indigo-600"
                        style={{ height: `${week.rate * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500">{week.week}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tips Card */}
        <Card className="mt-6 bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200 slide-up">
          <CardHeader>
            <CardTitle className="text-amber-800">💡 康复小贴士</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-amber-900/80">
            <p>• 保持规律的康复训练，每天按时完成打卡</p>
            <p>• 如感到异常疼痛或不适，请及时咨询医生</p>
            <p>• 记录身体数据变化，追踪康复进展</p>
            <p>• 充足的休息和营养同样重要</p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
