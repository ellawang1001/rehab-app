import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useUserRehabPlans } from '@/hooks/useRehabPlans'
import { useUserFitnessPlans } from '@/hooks/useFitnessPlans'
import { getExerciseName } from '@/lib/localization'
import { PlanListSkeleton } from '@/components/skeletons'
import { type RehabPlan } from '@/lib/rehab-plans.api'
import { type FitnessPlan } from '@/lib/fitness-plans.api'
import { useQueryClient } from '@tanstack/react-query'
import { prefetchPlanDetail } from '@/hooks/usePlanDetail'

export default function MyPlansPage() {
  const { t, i18n } = useTranslation()
  const [searchParams] = useSearchParams()
  const { user, isAuthenticated: authIsAuthenticated, loading: authLoading } = useAuth()
  const queryClient = useQueryClient()
  // 使用同步 token 检查，避免 useAuth 异步初始化导致的误判
  const token = getAuthToken()
  const hasToken = token !== null

  // Tab 状态 - 支持 URL 参数设置默认激活的 Tab
  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE')
  const [activeTab, setActiveTab] = useState<'rehab' | 'fitness'>(
    (searchParams.get('tab') as 'rehab' | 'fitness') || 'rehab'
  )

  // React Query hooks - 按需加载对应类型的数据
  const { data: rehabPlans = [], isLoading: rehabLoading } = useUserRehabPlans(
    undefined,
    { enabled: activeTab === 'rehab' }
  )
  const { data: fitnessPlans = [], isLoading: fitnessLoading } = useUserFitnessPlans(
    undefined,
    { enabled: activeTab === 'fitness' }
  )

  // 预取计划详情（鼠标悬停时）
  const handleMouseEnterCard = (planId: string) => {
    prefetchPlanDetail(queryClient, planId)
  }

  // 数据加载中（只检查当前 Tab 的数据）
  const isDataLoading = activeTab === 'rehab' ? rehabLoading : fitnessLoading

  // 使用 useMemo 缓存过滤逻辑（移到 early return 之前）
  const filteredRehabPlans = useMemo(() =>
    rehabPlans.filter(p => p.status === statusFilter),
    [rehabPlans, statusFilter]
  )
  const filteredFitnessPlans = useMemo(() =>
    fitnessPlans.filter(p => p.status === statusFilter),
    [fitnessPlans, statusFilter]
  )

  // 认证加载中显示全局 loading（使用同步 token 检查，避免异步状态不同步）
  const isLoading = authLoading || (!hasToken && authIsAuthenticated === false)

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-lg text-muted-foreground">{t('myPlans.loading')}</div>
      </div>
    )
  }

  // 使用同步 token 检查优先，避免 useAuth 异步初始化导致的"请先登录"误判
  if (!hasToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('myPlans.loginRequired')}</CardTitle>
            <CardDescription className="text-muted-foreground">{t('myPlans.loginRequiredDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login" className="text-primary hover:underline">
              {t('common.login')}
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    if (i18n.language === 'zh') {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      ACTIVE: t('common.active'),
      COMPLETED: t('common.completed'),
    }
    return labels[status] || status
  }

  const getStatusClass = (status: string) => {
    const classes: Record<string, string> = {
      ACTIVE: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      COMPLETED: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    }
    return classes[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
  }

  if (isDataLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
                </svg>
                <div>
                  <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                  <p className="text-sm text-muted-foreground">{t('nav.myPlans')}</p>
                </div>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <PlanListSkeleton count={6} />
        </main>
      </div>
    )
  }

  const statusTabs = [
    { value: 'ACTIVE', label: t('common.active') },
    { value: 'COMPLETED', label: t('common.completed') },
  ]

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b">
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
                <p className="text-sm text-muted-foreground">{t('nav.myPlans')}</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="outline">
                  {t('common.backToHome')}
                </Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Tab 切换器 - 分段控制器 */}
        <div className="mb-8">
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

        {/* 状态筛选器 - 简约文本 Tab */}
        <div className="mb-6">
          <div className="flex gap-6 border-b border-gray-200 px-1">
            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`pb-3 text-sm font-medium transition-all duration-200 relative ${
                  statusFilter === tab.value
                    ? 'text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {statusFilter === tab.value && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* 康复计划区域 - 只在激活时渲染 */}
        {activeTab === 'rehab' && (
          <section className="slide-up">
            {filteredRehabPlans.length === 0 ? (
              <Card className="bg-white border-gray-200">
                <CardContent className="py-8 text-center text-muted-foreground">
                  {statusFilter === 'ACTIVE' ? t('myPlans.noActivePlans') : t('myPlans.noPlans', { status: getStatusLabel(statusFilter) })}
                  {statusFilter !== 'ACTIVE' && (
                    <div className="mt-2">
                      <button
                        onClick={() => setStatusFilter('ACTIVE')}
                        className="text-primary hover:underline"
                      >
                        {t('myPlans.viewActivePlans')}
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredRehabPlans.map((plan) => (
                  <Card
                    key={plan.id}
                    className="bg-white border-gray-200 card-hover"
                    onMouseEnter={() => handleMouseEnterCard(plan.id)}
                  >
                    <CardHeader>
                      <CardTitle className="text-lg">{getExerciseName(plan.template, i18n.language)}</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        {plan.template.surgeryType || t('myPlans.rehabPlan')} - {formatDate(plan.startDate)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-4">
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs ${getStatusClass(plan.status)}`}
                        >
                          {getStatusLabel(plan.status)}
                        </span>
                        <span className="text-sm text-muted-foreground ml-2">
                          {t('myPlans.week')} {plan.currentWeek}/{plan.totalWeeks}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground mb-4">
                        {t('myPlans.expectedEnd')}: {formatDate(plan.expectedEndDate)}
                      </div>
                      <Link to={`/my-plans/${plan.id}?tab=rehab`} className="block">
                        <Button className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md">{t('myPlans.viewDetails')}</Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 锻炼计划区域 - 只在激活时渲染 */}
        {activeTab === 'fitness' && (
          <section className="slide-up">
            {filteredFitnessPlans.length === 0 ? (
              <Card className="bg-white border-gray-200">
                <CardContent className="py-8 text-center text-muted-foreground">
                  {statusFilter === 'ACTIVE' ? t('myPlans.noActivePlans') : t('myPlans.noPlans', { status: getStatusLabel(statusFilter) })}
                  {statusFilter !== 'ACTIVE' && (
                    <div className="mt-2">
                      <button
                        onClick={() => setStatusFilter('ACTIVE')}
                        className="text-primary hover:underline"
                      >
                        {t('myPlans.viewActivePlans')}
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredFitnessPlans.map((plan) => (
                  <Card
                    key={plan.id}
                    className="bg-white border-gray-200 card-hover"
                    onMouseEnter={() => handleMouseEnterCard(plan.id)}
                  >
                    <CardHeader>
                      <CardTitle className="text-lg">{getExerciseName(plan.template, i18n.language)}</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        {t('myPlans.fitness')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="mb-4">
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs ${getStatusClass(plan.status)}`}
                        >
                          {getStatusLabel(plan.status)}
                        </span>
                        <span className="text-sm text-muted-foreground ml-2">
                          {t('myPlans.week')} {plan.currentWeek}/{plan.totalWeeks}
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground mb-4">
                        {t('myPlans.expectedEnd')}: {formatDate(plan.expectedEndDate)}
                      </div>
                      <Link to={`/my-plans/${plan.id}?tab=fitness`} className="block">
                        <Button className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white">{t('myPlans.viewDetails')}</Button>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
