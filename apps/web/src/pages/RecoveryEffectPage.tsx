import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { StatsCardSkeleton, CardListSkeleton } from '@/components/skeletons'
import { getExerciseName } from '@/lib/localization'
import { useToast } from '@/components/ui/Toast'
import { useRecoveryOverview, useCreateOrUpdateRecoveryLevel } from '@/hooks/useRecoveryLevels'
import type { PendingPlan, CompletedWithRecovery } from '@/lib/recovery-level.api'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'

// 独立的表单卡片组件 - 待输入恢复等级
interface PendingPlanCardProps {
  plan: {
    planId: string
    nameZh: string
    nameEn?: string | null
    completedAt: string
    templateRecoveryLevel: number
  }
  isExpanded: boolean
  isSaving: boolean
  onSave: (planId: string, recoveryLevel: string, notes: string) => Promise<void>
  onToggle: (planId: string) => void
  t: (key: string) => string
  i18n: { language: string }
}

const PendingPlanCard = ({
  plan,
  isExpanded,
  isSaving,
  onSave,
  onToggle,
  t,
  i18n,
}: PendingPlanCardProps) => {
  // 每个卡片内部管理自己的表单状态
  const [recoveryLevel, setRecoveryLevel] = useState('')
  const [notes, setNotes] = useState('')
  const prevExpandedRef = useRef(isExpanded)

  // 收起时清空表单
  useEffect(() => {
    if (!isExpanded && prevExpandedRef.current) {
      setRecoveryLevel('')
      setNotes('')
    }
    prevExpandedRef.current = isExpanded
  }, [isExpanded])

  const handleSave = useCallback(() => {
    onSave(plan.planId, recoveryLevel, notes)
  }, [plan.planId, recoveryLevel, notes, onSave])

  return (
    <div className="bg-background rounded-lg p-4 border border-gray-200">
      <div className="flex items-center justify-between mb-2">
        <div className="flex-1">
          <h3 className="font-medium text-lg text-foreground">{getExerciseName(plan, i18n.language)}</h3>
          <p className="text-sm text-muted-foreground">
            {t('recovery.completedAt')}: {new Date(plan.completedAt).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {t('recovery.industryAverage')}: {plan.templateRecoveryLevel}
          </p>
        </div>
        <Button
          onClick={() => onToggle(plan.planId)}
          className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
        >
          {isExpanded ? t('common.cancel') : t('recovery.saveRecovery')}
        </Button>
      </div>

      {/* 展开的输入框 */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-orange-100 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('recovery.recoveryLevel')}</label>
            <Input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={recoveryLevel}
              onChange={(e) => setRecoveryLevel(e.target.value)}
              placeholder="e.g. 75.5"
              className="bg-white border-gray-300 text-foreground"
            />
            <p className="text-xs text-muted-foreground mt-1">{t('recovery.recoveryLevelDesc')}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('recovery.notes')}</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
              placeholder={t('recovery.notesPlaceholder')}
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleSave}
              disabled={isSaving || !recoveryLevel}
              className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
            >
              {isSaving ? t('common.saving') : t('common.save')}
            </Button>
            <Button
              variant="outline"
              onClick={() => onToggle(plan.planId)}
            >
              {t('common.cancel')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

// 使用 React.memo 避免不必要的重渲染
const MemoizedPendingPlanCard = React.memo(PendingPlanCard)

// 独立的表单卡片组件 - 已完成对比历史
interface CompletedPlanCardProps {
  item: CompletedWithRecovery
  isExpanded: boolean
  isSaving: boolean
  onSave: (planId: string, recoveryLevel: string, notes: string) => Promise<void>
  onToggle: (planId: string) => void
  initialRecoveryLevel: string
  t: (key: string) => string
  i18n: { language: string }
}

const CompletedPlanCard = ({
  item,
  isExpanded,
  isSaving,
  onSave,
  onToggle,
  initialRecoveryLevel,
  t,
  i18n,
}: CompletedPlanCardProps) => {
  // 每个卡片内部管理自己的表单状态
  const [recoveryLevel, setRecoveryLevel] = useState(initialRecoveryLevel)
  const [notes, setNotes] = useState('')

  // 同步初始值变化
  React.useEffect(() => {
    if (!isExpanded) {
      setRecoveryLevel(initialRecoveryLevel)
      setNotes('')
    }
  }, [isExpanded, initialRecoveryLevel])

  const handleSave = useCallback(() => {
    onSave(item.planId, recoveryLevel, notes)
  }, [item.planId, recoveryLevel, notes, onSave])

  return (
    <Card className="bg-white border-gray-200 card-hover">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
            <h3 className="font-medium text-lg text-foreground">{getExerciseName(item, i18n.language)}</h3>
            <p className="text-sm text-muted-foreground">
              {t('recovery.completedAt')} {new Date(item.completedAt).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onToggle(item.planId)}
          >
            {isExpanded ? t('common.cancel') : t('common.edit')}
          </Button>
        </div>

        {/* 展开的编辑框 */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t space-y-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('recovery.recoveryLevel')}</label>
              <Input
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={recoveryLevel}
                onChange={(e) => setRecoveryLevel(e.target.value)}
                placeholder="e.g. 75.5"
                className="bg-white border-gray-300 text-foreground"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('recovery.notes')}</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                placeholder={t('recovery.notesPlaceholder')}
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleSave}
                disabled={isSaving || !recoveryLevel}
                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
              >
                {isSaving ? t('common.saving') : t('common.save')}
              </Button>
              <Button
                variant="outline"
                onClick={() => onToggle(item.planId)}
              >
                {t('common.cancel')}
              </Button>
            </div>
          </div>
        )}

        {/* 进度条对比 */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
            <p className="text-xs text-muted-foreground mb-2">{t('recovery.yourRecovery')}</p>
            <p className={`text-2xl font-bold ${item.userRecoveryLevel !== null ? 'text-purple-600 dark:text-purple-400' : 'text-muted-foreground'}`}>
              {item.userRecoveryLevel !== null ? item.userRecoveryLevel.toFixed(1) : '-'}
            </p>
            <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all"
                style={{ width: `${item.userRecoveryLevel !== null ? item.userRecoveryLevel : 0}%` }}
              />
            </div>
          </div>
          <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-xs text-muted-foreground mb-2">{t('recovery.industryAverage')}</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{item.templateRecoveryLevel.toFixed(1)}</p>
            <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all"
                style={{ width: `${(item.templateRecoveryLevel / 100) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* 等级和差异 */}
        <div className="flex items-center justify-between mt-4">
          <div>
            <span className="text-sm">{item.gradeIcon}</span>
            <span className="ml-2 text-sm font-medium text-foreground">{item.recoveryGrade}</span>
          </div>
          <div className={`text-lg font-bold ${
            item.difference === null ? 'text-muted-foreground' :
            item.difference > 0 ? 'text-green-600 dark:text-green-400' :
            item.difference < 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'
          }`}>
            {item.difference === null ? '-' :
              item.difference > 0 ? `+${item.difference.toFixed(1)} ${t('recovery.higherThanAverage')}` :
              item.difference < 0 ? `${item.difference.toFixed(1)} ${t('recovery.lowerThanAverage')}` :
              `±0.0 ${t('recovery.equalAverage')}`
            }
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// 使用 React.memo 避免不必要的重渲染
const MemoizedCompletedPlanCard = React.memo(CompletedPlanCard)

export default function RecoveryEffectPage() {
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // React Query hooks
  const { data: overview, isLoading } = useRecoveryOverview()
  const createOrUpdateRecoveryLevel = useCreateOrUpdateRecoveryLevel()

  const [filterType, setFilterType] = useState<'all' | 'pending' | 'completed'>('all')
  const [tempFilterType, setTempFilterType] = useState<'all' | 'pending' | 'completed'>('all')
  const [savingRecovery, setSavingRecovery] = useState<string | null>(null)
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null)

  // 使用后端返回的已排序合并列表
  const allPlans = overview?.allPlans ?? []

  // 根据筛选条件过滤计划
  const filteredPlans = useMemo(() => {
    if (filterType === 'all') {
      return allPlans
    }
    return allPlans.filter((plan) => plan.type === filterType)
  }, [allPlans, filterType])

  // 统一的保存处理函数
  const handleSaveRecovery = useCallback(async (planId: string, recoveryLevel: string, notes: string) => {
    setSavingRecovery(planId)
    try {
      await createOrUpdateRecoveryLevel.mutateAsync({
        userPlanId: planId,
        recoveryLevel: parseFloat(recoveryLevel),
        notes: notes || undefined,
      })
      showToast(t('recovery.recoveryLevelSaved'), 'success')
      setExpandedPlanId(null)
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('common.saveFailed'), 'error')
    } finally {
      setSavingRecovery(null)
    }
  }, [createOrUpdateRecoveryLevel, t, showToast])

  const handleToggleExpanded = useCallback((planId: string) => {
    setExpandedPlanId(prev => prev === planId ? null : planId)
  }, [])

  // 处理筛选器变化（临时状态）
  const handleFilterChange = useCallback((value: string) => {
    setTempFilterType(value as 'all' | 'pending' | 'completed')
  }, [])

  // 应用筛选（点击确定按钮）
  const handleApplyFilter = useCallback(() => {
    setFilterType(tempFilterType)
    setExpandedPlanId(null) // 切换筛选时收起展开的卡片
  }, [tempFilterType])

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
                <div className="h-4 w-20 bg-muted animate-pulse rounded-md" />
              </div>
              <div className="h-10 w-24 bg-muted animate-pulse rounded-md" />
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="mb-6">
            <div className="h-24 rounded-2xl bg-muted animate-pulse" />
          </div>
          <StatsCardSkeleton count={3} />
          <div className="space-y-4 mt-6">
            <Card className="bg-white/80 backdrop-blur"><CardContent className="py-6"><CardListSkeleton count={3} /></CardContent></Card>
          </div>
        </main>
      </div>
    )
  }

  if (!overview) {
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
                  <p className="text-sm text-muted-foreground">{t('recovery.title')}</p>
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
          <Card className="bg-white border-gray-200">
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('common.error')}
            </CardContent>
          </Card>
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
                <p className="text-sm text-muted-foreground">{t('recovery.title')}</p>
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
        <div className="max-w-4xl mx-auto">
          {/* 上部状态区 */}
          {overview.status === 'NO_PLANS' && (
            <Card className="mb-8 bg-gradient-to-br from-gray-100 to-gray-200 border-0">
              <CardContent className="py-12 text-center">
                <div className="text-6xl mb-4">📋</div>
                <h2 className="text-xl font-semibold mb-2 text-foreground">{t('recovery.noPlans')}</h2>
                <p className="text-muted-foreground mb-6">
                  {t('recovery.noPlansDesc')}
                </p>
                <Link to="/exercises">
                  <Button className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                    {t('recovery.browseExercises')}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {overview.status === 'HAS_ACTIVE' && (
            <Card className="mb-8 bg-gradient-to-br from-blue-50 to-indigo-100 border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">💪</span>
                  <div>
                    <CardTitle>{t('recovery.inProgress')}</CardTitle>
                    <CardDescription className="text-muted-foreground">
                      {t('recovery.inProgressDesc', { count: overview.activePlans.length })}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {overview.activePlans.map((plan) => (
                    <div key={plan.planId} className="bg-background rounded-lg p-4 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-lg text-foreground">{getExerciseName(plan, i18n.language)}</h3>
                      </div>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{t('myPlans.expectedEnd')}: {new Date(plan.expectedEndDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 p-4 bg-blue-100/50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    💡 {t('recovery.title')}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 筛选器 */}
          {(overview.pendingPlans.length > 0 || overview.completedWithRecovery.length > 0) && (
            <Card className="mb-8 bg-white border-gray-200">
              <CardContent className="py-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <Select value={tempFilterType} onValueChange={handleFilterChange}>
                      <SelectTrigger className="bg-white border-gray-300">
                        <SelectValue placeholder={t('recovery.filterAll')} />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="all">{t('recovery.filterAll')}</SelectItem>
                        <SelectItem value="pending">{t('recovery.filterPending')}</SelectItem>
                        <SelectItem value="completed">{t('recovery.filterCompleted')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleApplyFilter} className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                    {t('common.confirm')}
                  </Button>
                </div>
                <div className="mt-3 text-sm text-muted-foreground">
                  {t('recovery.totalCount', { count: filteredPlans.length })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 计划列表 - 按创建时间倒序 */}
          {filteredPlans.length > 0 ? (
            <div className="space-y-4">
              {filteredPlans.map((plan) => {
                if (plan.type === 'pending') {
                  return (
                    <MemoizedPendingPlanCard
                      key={plan.planId}
                      plan={plan}
                      isExpanded={expandedPlanId === plan.planId}
                      isSaving={savingRecovery === plan.planId}
                      onSave={handleSaveRecovery}
                      onToggle={handleToggleExpanded}
                      t={t}
                      i18n={i18n}
                    />
                  )
                } else {
                  return (
                    <MemoizedCompletedPlanCard
                      key={plan.planId}
                      item={plan}
                      isExpanded={expandedPlanId === plan.planId}
                      isSaving={savingRecovery === plan.planId}
                      onSave={handleSaveRecovery}
                      onToggle={handleToggleExpanded}
                      initialRecoveryLevel={plan.userRecoveryLevel?.toString() || ''}
                      t={t}
                      i18n={i18n}
                    />
                  )
                }
              })}
            </div>
          ) : (
            <Card className="bg-white border-gray-200">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">
                  {filterType === 'all'
                    ? t('recovery.noPlansToShow')
                    : filterType === 'pending'
                    ? t('recovery.noPendingPlans')
                    : t('recovery.noCompletedPlans')}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Toast 通知 */}
      {ToastComponent}
    </div>
  )
}
