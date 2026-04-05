import { useState, useMemo, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useUserRehabPlans } from '@/hooks/useRehabPlans'
import { useUserFitnessPlans } from '@/hooks/useFitnessPlans'
import { useCheckinStatsByPlan } from '@/hooks/useCheckins'
import { getExerciseName } from '@/lib/localization'

export default function CheckinStatsPage() {
  const { t, i18n } = useTranslation()

  // React Query hooks
  const { data: rehabPlans = [], isLoading: rehabLoading } = useUserRehabPlans()
  const { data: fitnessPlans = [], isLoading: fitnessLoading } = useUserFitnessPlans()

  const [activeTab, setActiveTab] = useState<'rehab' | 'fitness'>('rehab')
  const [selectedPlanId, setSelectedPlanId] = useState<string>('')

  // 获取当前 Tab 对应的计划列表
  const currentPlans = activeTab === 'rehab' ? rehabPlans : fitnessPlans
  const planType = activeTab === 'rehab' ? 'REHAB' : 'FITNESS'

  // 按创建时间排序，最新的排在最前面 - 直接使用原始数据避免额外依赖
  const sortedPlans = useMemo(() => {
    const plans = activeTab === 'rehab' ? rehabPlans : fitnessPlans
    return [...plans].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime()
      const dateB = new Date(b.createdAt).getTime()
      return dateB - dateA
    })
  }, [activeTab, rehabPlans, fitnessPlans])

  // 默认选中第一个计划（最近创建的）
  useEffect(() => {
    if (sortedPlans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(sortedPlans[0].id)
    }
  }, [sortedPlans, selectedPlanId])

  // 获取选中计划的打卡统计
  const { data: stats, isLoading: statsLoading } = useCheckinStatsByPlan(
    selectedPlanId || null,
    selectedPlanId ? planType : null
  )

  // 获取选中的计划详情
  const selectedPlan = useMemo(() => {
    return sortedPlans.find(p => p.id === selectedPlanId)
  }, [sortedPlans, selectedPlanId])

  // 格式化日期 - 使用 useCallback 缓存函数引用
  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString)
    return i18n.language === 'zh'
      ? date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
      : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }, [i18n.language])

  const isLoading = (activeTab === 'rehab' ? rehabLoading : fitnessLoading) || statsLoading

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
                </svg>
                <div>
                  <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                  <p className="text-sm text-muted-foreground">{t('checkins.statsPage.title')}</p>
                </div>
              </div>
              <nav>
                <Link to="/dashboard">
                  <Button variant="outline">{t('common.backToHome')}</Button>
                </Link>
              </nav>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-5xl mx-auto">
            <div className="h-12 rounded-xl bg-muted animate-pulse mb-6" />
            <div className="h-24 rounded-2xl bg-muted animate-pulse mb-6" />
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
            <div className="h-64 rounded-xl bg-muted animate-pulse mb-6" />
            <div className="h-48 rounded-xl bg-muted animate-pulse" />
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg
                className="h-8 w-8"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
              </svg>
              <div>
                <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                <p className="text-sm text-muted-foreground">{t('checkins.statsPage.title')}</p>
              </div>
            </div>
            <nav>
              <Link to="/dashboard">
                <Button variant="outline">{t('common.backToHome')}</Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">

          {/* Tab 切换器 */}
          <div className="mb-6">
            <div className="flex p-1 bg-gray-200 rounded-xl shadow-inner">
              <button
                onClick={() => setActiveTab('rehab')}
                className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                  activeTab === 'rehab'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-300/50'
                }`}
              >
                {t('checkins.statsPage.rehabPlans')}
              </button>
              <button
                onClick={() => setActiveTab('fitness')}
                className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                  activeTab === 'fitness'
                    ? 'bg-purple-600 text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-300/50'
                }`}
              >
                {t('checkins.statsPage.fitnessPlans')}
              </button>
            </div>
          </div>

          {/* 计划选择器 */}
          {sortedPlans.length === 0 ? (
            <Card className="mb-6 bg-white/80 backdrop-blur">
              <CardContent className="py-12 text-center text-muted-foreground">
                {activeTab === 'rehab' ? t('checkins.statsPage.noRehabPlans') : t('checkins.statsPage.noFitnessPlans')}
              </CardContent>
            </Card>
          ) : (
            <>
              {/* 计划选择器 */}
              <Card className="mb-6 bg-white/80 backdrop-blur">
                <CardContent className="py-4">
                  <div className="flex items-center gap-4">
                    <label className="text-sm font-medium text-foreground whitespace-nowrap">
                      {t('checkins.statsPage.selectPlan')}
                    </label>
                    <Select
                      value={selectedPlanId}
                      onValueChange={setSelectedPlanId}
                    >
                      <SelectTrigger className="flex-1 bg-white border-gray-200">
                        <SelectValue placeholder={t('checkins.statsPage.selectPlan')} />
                      </SelectTrigger>
                      <SelectContent>
                        {sortedPlans.map((plan) => (
                          <SelectItem key={plan.id} value={plan.id}>
                            {getExerciseName(plan.template, i18n.language)} - {formatDate(plan.startDate)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* 计划详细信息 */}
              {selectedPlan && (
                <Card className="mb-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-foreground mb-2">
                          {getExerciseName(selectedPlan.template, i18n.language)}
                        </h3>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <span className="text-xs">📅</span>
                            <span>{t('planDetail.startDate')}: {formatDate(selectedPlan.startDate)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs">📆</span>
                            <span>{t('planDetail.expectedEnd')}: {formatDate(selectedPlan.expectedEndDate)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs">📊</span>
                            <span>{t('myPlans.week')} {selectedPlan.currentWeek} / {selectedPlan.totalWeeks}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`inline-block px-2 py-0.5 rounded text-xs ${
                              selectedPlan.status === 'ACTIVE'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}>
                              {selectedPlan.status === 'ACTIVE' ? t('common.active') : t('common.completed')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* 统计卡片 - 3 列 */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                {/* 连续打卡天数 */}
                <Card className="bg-gradient-to-br from-orange-400 to-orange-500 border-0 text-white">
                  <CardContent className="pt-4 text-center">
                    <div className="text-3xl font-bold">{stats?.streak || 0}</div>
                    <div className="text-xs text-orange-100 mt-2">{t('checkins.statsPage.consecutiveDays')}</div>
                  </CardContent>
                </Card>

                {/* 已完成打卡 */}
                <Card className="bg-gradient-to-br from-green-400 to-green-500 border-0 text-white">
                  <CardContent className="pt-4 text-center">
                    <div className="text-3xl font-bold">{stats?.completedCheckins || 0}</div>
                    <div className="text-xs text-green-100 mt-2">{t('checkins.statsPage.completedCheckins')}</div>
                  </CardContent>
                </Card>

                {/* 缺卡次数 */}
                <Card className="bg-gradient-to-br from-red-400 to-red-500 border-0 text-white">
                  <CardContent className="pt-4 text-center">
                    <div className="text-3xl font-bold">{stats?.missedCheckins || 0}</div>
                    <div className="text-xs text-red-100 mt-2">{t('checkins.statsPage.missedCheckins')}</div>
                  </CardContent>
                </Card>
              </div>

              {/* 近 8 周完成率趋势图 */}
              <Card className="mb-6 bg-white/80 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-primary">{t('checkins.statsPage.weeklyTrend')}</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats?.weeklyCompletionRates && stats.weeklyCompletionRates.length > 0 ? (
                    <div className="flex items-end justify-between h-48 gap-2">
                      {stats.weeklyCompletionRates.map((item, index) => {
                        const height = item.rate * 100
                        return (
                          <div key={index} className="flex-1 flex flex-col items-center gap-2">
                            <div className="text-xs text-muted-foreground font-medium">
                              {Math.round(item.rate * 100)}%
                            </div>
                            <div
                              className="w-full bg-gradient-to-t from-purple-500 to-indigo-500 rounded-t transition-all hover:from-purple-600 hover:to-indigo-600"
                              style={{ height: `${height}%`, minHeight: item.rate > 0 ? '8px' : '0' }}
                            />
                            <div className="text-xs text-muted-foreground">{item.week}</div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-12">
                      {t('checkins.statsPage.noData')}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 完成率分析 */}
              <Card className="bg-white/80 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-primary">{t('checkins.statsPage.analysis')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground text-sm">{t('checkins.statsPage.completionRate')}</span>
                      <span className="text-3xl font-bold text-primary">
                        {(stats?.completionRate || 0).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-4 bg-muted rounded-full overflow-hidden shadow-inner">
                      <div
                        className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-500"
                        style={{ width: `${stats?.completionRate || 0}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{t('checkins.stats.completed')}: {stats?.completedCheckins || 0}</span>
                      <span>{t('checkins.stats.missed')}: {stats?.missedCheckins || 0}</span>
                      <span>{t('checkins.stats.skipped')}: {stats?.skippedCheckins || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
