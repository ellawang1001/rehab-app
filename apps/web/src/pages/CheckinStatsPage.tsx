import { useState, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { useCheckinStatsByPlan } from '@/hooks/useCheckins'
import { useUserPlans } from '@/hooks/useUserPlans'
import { getExerciseName } from '@/lib/localization'
import { useQueryClient } from '@tanstack/react-query'

export default function CheckinStatsPage() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()

  // 获取所有计划列表（康复 + 健身合并）
  const { data: allPlans = [], isLoading: plansLoading, error: plansError } = useUserPlans({ status: 'all', planType: 'all' })

  // 选中的计划 ID（用户在下拉框中选择的）
  const [selectedPlanId, setSelectedPlanId] = useState<string>('')

  // 已确认的计划 ID（用户点击确定按钮后）
  const [confirmedPlanId, setConfirmedPlanId] = useState<string>('')

  // 排序后的计划列表：未完成优先 > 康复计划优先 > 创建时间倒序
  const sortedPlans = useMemo(() => {
    return [...allPlans].sort((a, b) => {
      // 1. 未完成优先（ACTIVE < COMPLETED）
      if (a.status !== b.status) {
        return a.status === 'ACTIVE' ? -1 : 1
      }
      // 2. 康复计划优先（REHAB < FITNESS）
      if (a.planType !== b.planType) {
        return a.planType === 'REHAB' ? -1 : 1
      }
      // 3. 创建时间倒序（新的在前）
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [allPlans])

  // 获取选中计划的打卡统计（只有点击确定后才加载）
  const { data: stats, isLoading: statsLoading, error: statsError } = useCheckinStatsByPlan(
    confirmedPlanId || null,
    confirmedPlanId ? sortedPlans.find(p => p.id === confirmedPlanId)?.planType || null : null
  )

  // 获取选中的计划详情
  const selectedPlan = useMemo(() => {
    return sortedPlans.find(p => p.id === confirmedPlanId)
  }, [sortedPlans, confirmedPlanId])

  // 调试日志
  console.log('[CheckinStats] allPlans:', allPlans)
  console.log('[CheckinStats] sortedPlans:', sortedPlans)
  console.log('[CheckinStats] confirmedPlanId:', confirmedPlanId)
  console.log('[CheckinStats] stats:', stats)
  console.log('[CheckinStats] plansError:', plansError)
  console.log('[CheckinStats] statsError:', statsError)

  // 格式化日期 - 使用 useCallback 缓存函数引用
  const formatDate = useCallback((dateString: string) => {
    const date = new Date(dateString)
    return i18n.language === 'zh'
      ? date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
      : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  }, [i18n.language])

  // 处理确定按钮
  const handleConfirm = () => {
    setConfirmedPlanId(selectedPlanId)
    // 强制刷新该计划的统计数据
    const selectedPlan = sortedPlans.find(p => p.id === selectedPlanId)
    if (selectedPlan) {
      queryClient.invalidateQueries({
        queryKey: ['checkins', 'stats', 'plan', selectedPlan.id, selectedPlan.planType]
      })
    }
  }

  const isLoading = plansLoading || statsLoading

  // 显示错误信息
  if (plansError || statsError) {
    const errorMessage = plansError?.message || statsError?.message || t('common.error')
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
        <main className="container mx-auto px-4 pt-6 pb-8">
          <div className="max-w-5xl mx-auto">
            <Card className="bg-red-50 border-red-200">
              <CardContent className="py-8 text-center">
                <p className="text-red-600 mb-4">{errorMessage}</p>
                <p className="text-sm text-muted-foreground">
                  {t('checkins.statsPage.loginRequired')}
                </p>
                <Link to="/login">
                  <Button className="mt-4">{t('auth.login')}</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    )
  }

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
        <main className="container mx-auto px-4 pt-6 pb-8">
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
      <main className="container mx-auto px-4 pt-6 pb-8">
        <div className="max-w-5xl mx-auto">

          {/* 计划选择器卡片 */}
          {sortedPlans.length === 0 ? (
            <Card className="mb-6 bg-white/80 backdrop-blur">
              <CardContent className="py-12 text-center text-muted-foreground">
                {t('checkins.statsPage.noPlans')}
              </CardContent>
            </Card>
          ) : (
            <>
              {/* 选择器卡片 */}
              <Card className="mb-6 bg-white/80 backdrop-blur">
                <CardContent className="py-6">
                  <div className="space-y-4">
                    {/* 第一行：标题（加粗） */}
                    <div className="text-base font-bold text-foreground">
                      {t('checkins.statsPage.selectPlan')}
                    </div>

                    {/* 第二行：计划选择器 */}
                    <Select
                      value={selectedPlanId}
                      onValueChange={setSelectedPlanId}
                    >
                      <SelectTrigger className="w-full bg-white border-gray-200">
                        <SelectValue placeholder={t('checkins.statsPage.selectPlanPlaceholder')} />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {sortedPlans.map((plan) => (
                          <SelectItem key={plan.id} value={plan.id}>
                            {getExerciseName(plan.template, i18n.language)} - {formatDate(plan.startDate)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* 第三行：确定按钮 */}
                    <Button
                      onClick={handleConfirm}
                      disabled={!selectedPlanId}
                      className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                    >
                      {t('common.confirm')}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* 只有点击确定后才显示下面的内容 */}
              {confirmedPlanId && selectedPlan && (
                <>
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
            </>
          )}
        </div>
      </main>
    </div>
  )
}
