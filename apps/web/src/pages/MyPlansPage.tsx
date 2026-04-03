import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useUserRehabPlans, useUpdateRehabPlanStatus } from '@/hooks/useRehabPlans'
import { useUserFitnessPlans, useUpdateFitnessPlanStatus } from '@/hooks/useFitnessPlans'
import { ConfirmModal } from '@/components/ConfirmModal'
import { getExerciseName } from '@/lib/localization'
import { PlanListSkeleton } from '@/components/skeletons'
import { type RehabPlan } from '@/lib/rehab-plans.api'
import { type FitnessPlan } from '@/lib/fitness-plans.api'

export default function MyPlansPage() {
  const { t, i18n } = useTranslation()
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  // React Query hooks
  const { data: rehabPlans = [], isLoading: rehabLoading } = useUserRehabPlans()
  const { data: fitnessPlans = [], isLoading: fitnessLoading } = useUserFitnessPlans()
  const updateRehabPlanStatus = useUpdateRehabPlanStatus()
  const updateFitnessPlanStatus = useUpdateFitnessPlanStatus()

  const [statusFilter, setStatusFilter] = useState<string>('ACTIVE')
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null)
  const [pendingPlan, setPendingPlan] = useState<{ id: string; type: 'rehab' | 'fitness' } | null>(null)

  // 认证加载中显示全局 loading
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-lg text-muted-foreground">{t('myPlans.loading')}</div>
      </div>
    )
  }

  if (!isAuthenticated) {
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

  const handleCompleteRehab = (plan: RehabPlan, e: React.MouseEvent) => {
    e.stopPropagation()
    setPendingPlan({ id: plan.id, type: 'rehab' })
    setShowConfirmModal(true)
  }

  const executeRehabComplete = async (plan: RehabPlan) => {
    await updateRehabPlanStatus.mutateAsync({ id: plan.id, data: { status: 'COMPLETED' } })
  }

  const handleCompleteFitness = (plan: FitnessPlan, e: React.MouseEvent) => {
    e.stopPropagation()
    setPendingPlan({ id: plan.id, type: 'fitness' })
    setShowConfirmModal(true)
  }

  const executeFitnessComplete = async (plan: FitnessPlan) => {
    await updateFitnessPlanStatus.mutateAsync({ id: plan.id, data: { status: 'COMPLETED' } })
  }

  const isLoading = rehabLoading || fitnessLoading

  if (isLoading) {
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

  const filteredRehabPlans = rehabPlans.filter(p => p.status === statusFilter)
  const filteredFitnessPlans = fitnessPlans.filter(p => p.status === statusFilter)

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
        {/* 状态切换器 */}
        <div className="mb-6 slide-up">
          <div className="flex gap-2 flex-wrap">
            {statusTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  statusFilter === tab.value
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-md'
                    : 'bg-white text-muted-foreground hover:bg-accent/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 康复计划 */}
        <section className="mb-12 slide-up">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gradient-to-b from-blue-400 to-blue-600 rounded-full"></span>
            <span className="text-foreground font-semibold">{t('myPlans.rehabPlans')}</span>
          </h3>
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
                <Card key={plan.id} className="bg-white border-gray-200 card-hover">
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
                      {t('myPlans.expectedEnd')}：{formatDate(plan.expectedEndDate)}
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/my-plans/${plan.id}`} className="flex-1">
                        <Button className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md">{t('myPlans.viewDetails')}</Button>
                      </Link>
                      {plan.status === 'ACTIVE' && (
                        <Button
                          variant="outline"
                          onClick={(e) => handleCompleteRehab(plan, e)}
                          className="border-green-300 text-green-700 hover:bg-green-50 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/20"
                        >
                          {t('myPlans.endEarly')}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 锻炼计划 */}
        <section className="slide-up">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gradient-to-b from-purple-400 to-indigo-600 rounded-full"></span>
            <span className="text-foreground font-semibold">{t('myPlans.fitnessPlans')}</span>
          </h3>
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
                <Card key={plan.id} className="bg-white border-gray-200 card-hover">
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
                      {t('myPlans.expectedEnd')}：{formatDate(plan.expectedEndDate)}
                    </div>
                    <div className="flex gap-2">
                      <Link to={`/my-plans/${plan.id}`} className="flex-1">
                        <Button className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white">{t('myPlans.viewDetails')}</Button>
                      </Link>
                      {plan.status === 'ACTIVE' && (
                        <Button
                          variant="outline"
                          onClick={(e) => handleCompleteFitness(plan, e)}
                          className="border-green-300 text-green-700 hover:bg-green-50 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/20"
                        >
                          {t('myPlans.endEarly')}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* 确认对话框 */}
      <ConfirmModal
        isOpen={showConfirmModal}
        title={t('myPlans.confirmEndEarly')}
        description={t('myPlans.confirmComplete')}
        confirmText={t('myPlans.endEarly')}
        cancelText={t('common.cancel')}
        variant="destructive"
        onConfirm={() => {
          setShowConfirmModal(false)
          if (pendingPlan?.type === 'rehab') {
            const plan = rehabPlans.find(p => p.id === pendingPlan.id)
            if (plan) executeRehabComplete(plan)
          } else if (pendingPlan?.type === 'fitness') {
            const plan = fitnessPlans.find(p => p.id === pendingPlan.id)
            if (plan) executeFitnessComplete(plan)
          }
          setPendingPlan(null)
        }}
        onCancel={() => {
          setShowConfirmModal(false)
          setPendingPlan(null)
        }}
      />
    </div>
  )
}
