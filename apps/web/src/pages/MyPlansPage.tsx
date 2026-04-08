import { useState, memo, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useUserPlans } from '@/hooks/useUserPlans'
import { getExerciseName } from '@/lib/localization'
import { PlanListSkeleton } from '@/components/skeletons'
import { useToast } from '@/components/ui/Toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import type { UserPlanListItem } from '@/lib/user-plans.api'

// 计划卡片组件
const PlanCard = memo(function PlanCard({
  plan,
  language,
  t,
}: {
  plan: UserPlanListItem
  language: string
  t: (key: string) => string
}) {
  const isFitness = plan.planType === 'FITNESS'
  const isActive = plan.status === 'ACTIVE'

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <Card className="bg-white border-gray-200 card-hover">
      <CardHeader>
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">{getExerciseName(plan.template, language)}</CardTitle>
          <span className={`inline-block px-2 py-1 rounded text-xs ${
            isActive
              ? 'bg-green-100 text-green-800'
              : 'bg-blue-100 text-blue-800'
          }`}>
            {isActive ? t('common.active') : t('common.completed')}
          </span>
        </div>
        <CardDescription className="text-muted-foreground">
          {isFitness ? t('myPlans.fitness') : t('myPlans.rehabPlan')}
          {isFitness && plan.startDate && ` - ${formatDate(plan.startDate)}`}
          {!isFitness && plan.surgeryDate && ` - ${formatDate(plan.surgeryDate)}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-sm text-muted-foreground mb-4">
          {t('myPlans.expectedEnd')}: {formatDate(plan.expectedEndDate)}
        </div>
        <Link to={`/my-plans/${plan.id}`} className="block">
          <Button className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md">
            {t('myPlans.viewDetails')}
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
})

// Header 组件
const Header = memo(() => {
  const { t } = useTranslation()
  return (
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
              <p className="text-sm text-muted-foreground">{t('nav.myPlans')}</p>
            </div>
          </div>
          <nav className="flex items-center gap-4">
            <Link to="/dashboard">
              <Button variant="outline">{t('common.backToHome')}</Button>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
})

export default function MyPlansPage() {
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // 筛选状态
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'ACTIVE' | 'COMPLETED'>('ACTIVE')
  const [selectedPlanType, setSelectedPlanType] = useState<'all' | 'REHAB' | 'FITNESS'>('all')

  // 已确认的筛选条件
  const [confirmedStatus, setConfirmedStatus] = useState<'all' | 'ACTIVE' | 'COMPLETED'>('ACTIVE')
  const [confirmedPlanType, setConfirmedPlanType] = useState<'all' | 'REHAB' | 'FITNESS'>('all')

  // 获取计划列表
  const { data: plans = [], isLoading, refetch } = useUserPlans({
    status: confirmedStatus,
    planType: confirmedPlanType,
  })

  // 处理筛选确认
  const handleFilterConfirm = useCallback(() => {
    setConfirmedStatus(selectedStatus)
    setConfirmedPlanType(selectedPlanType)
  }, [selectedStatus, selectedPlanType])

  // 筛选条件变化时强制刷新缓存
  useEffect(() => {
    refetch()
  }, [confirmedStatus, confirmedPlanType, refetch])

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <Header />
        <main className="container mx-auto px-4 pt-8 pb-8">
          <PlanListSkeleton count={6} />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      <Header />

      <main className="container mx-auto px-4 pt-8 pb-8">
        {/* 筛选器 */}
        <div className="mb-8">
          <div className="flex flex-col gap-3">
            {/* 第一行：筛选计划标题 */}
            <div>
              <label className="text-base font-bold text-foreground">
                {t('myPlans.filterLabel')}
              </label>
            </div>

            {/* 第二行：两个筛选器 + 确定按钮 */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* 类型筛选 */}
              <Select value={selectedPlanType} onValueChange={(v) => setSelectedPlanType(v as 'all' | 'REHAB' | 'FITNESS')}>
                <SelectTrigger className="w-full sm:w-[140px] bg-white dark:bg-gray-800">
                  <SelectValue placeholder={t('myPlans.allTypes')} />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-800">
                  <SelectItem value="all">{t('myPlans.allTypes')}</SelectItem>
                  <SelectItem value="REHAB">{t('myPlans.rehabPlan')}</SelectItem>
                  <SelectItem value="FITNESS">{t('myPlans.fitness')}</SelectItem>
                </SelectContent>
              </Select>

              {/* 状态筛选 */}
              <Select value={selectedStatus} onValueChange={(v) => setSelectedStatus(v as 'all' | 'ACTIVE' | 'COMPLETED')}>
                <SelectTrigger className="w-full sm:w-[140px] bg-white dark:bg-gray-800">
                  <SelectValue placeholder={t('myPlans.allStatus')} />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-800">
                  <SelectItem value="all">{t('myPlans.allStatus')}</SelectItem>
                  <SelectItem value="ACTIVE">{t('common.active')}</SelectItem>
                  <SelectItem value="COMPLETED">{t('common.completed')}</SelectItem>
                </SelectContent>
              </Select>

              <Button onClick={handleFilterConfirm} variant="default" className="w-full sm:w-auto">
                {t('myPlans.confirmFilter')}
              </Button>
            </div>
          </div>
        </div>

        {/* 计划列表 */}
        {plans.length === 0 ? (
          <Card className="bg-white border-gray-200">
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('myPlans.noPlans')}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                language={i18n.language}
                t={t}
              />
            ))}
          </div>
        )}
      </main>

      {ToastComponent}
    </div>
  )
}
