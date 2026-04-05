import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useRecoveryOverview, useCreateOrUpdateRecoveryLevel } from '@/hooks/useRecoveryLevels'
import { StatsCardSkeleton, CardListSkeleton } from '@/components/skeletons'
import { getExerciseName } from '@/lib/localization'

export default function RecoveryEffectPage() {
  const { t, i18n } = useTranslation()

  // React Query hooks
  const { data: overview, isLoading } = useRecoveryOverview()
  const createOrUpdateRecoveryLevel = useCreateOrUpdateRecoveryLevel()

  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending')
  const [savingRecovery, setSavingRecovery] = useState<string | null>(null)
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null)
  const [recoveryForms, setRecoveryForms] = useState<Record<string, { recoveryLevel: string; notes: string }>>({})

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

  const handleSaveRecovery = async (planId: string) => {
    setSavingRecovery(planId)
    try {
      const form = recoveryForms[planId] || { recoveryLevel: '', notes: '' }
      await createOrUpdateRecoveryLevel.mutateAsync({
        userRehabPlanId: planId,
        recoveryLevel: parseFloat(form.recoveryLevel),
        notes: form.notes || undefined,
      })
      alert(t('recovery.recoveryLevelSaved'))
      setRecoveryForms(prev => ({ ...prev, [planId]: { recoveryLevel: '', notes: '' } }))
      setExpandedPlanId(null)
    } catch (err) {
      alert(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSavingRecovery(null)
    }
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
                        <span className="text-sm text-blue-600 font-medium">
                          {t('myPlans.week')} {plan.currentWeek} {t('myPlans.of')} {plan.totalWeeks} {t('myPlans.weeks')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{t('myPlans.expectedEnd')}: {new Date(plan.expectedEndDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}</span>
                        <div className="w-2/3 bg-muted rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-indigo-500 h-2 rounded-full transition-all"
                            style={{ width: `${(plan.currentWeek / plan.totalWeeks) * 100}%` }}
                          />
                        </div>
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

          {/* Tab 切换器 - 待输入和已完成历史 */}
          {(overview.status === 'HAS_PENDING' || (overview.status === 'ALL_COMPLETED' && overview.pendingPlans.length > 0) || overview.completedWithRecovery.length > 0) && (
            <div className="mb-6">
              <div className="flex p-1 bg-gray-200 rounded-xl shadow-inner">
                <button
                  onClick={() => setActiveTab('pending')}
                  className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                    activeTab === 'pending'
                      ? 'bg-orange-600 text-white shadow-md'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-300/50'
                  }`}
                >
                  ✏️ 待输入恢复等级
                </button>
                <button
                  onClick={() => setActiveTab('history')}
                  className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                    activeTab === 'history'
                      ? 'bg-purple-600 text-white shadow-md'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-300/50'
                  }`}
                >
                  📊 已完成对比历史
                </button>
              </div>
            </div>
          )}

          {/* 待输入恢复等级 - 只在激活时渲染 */}
          {activeTab === 'pending' && (overview.status === 'HAS_PENDING' || (overview.status === 'ALL_COMPLETED' && overview.pendingPlans.length > 0)) && (
            <Card className="mb-8 bg-gradient-to-br from-orange-50 to-yellow-100 border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">✏️</span>
                  <div>
                    <CardTitle>{t('recovery.pendingInput')}</CardTitle>
                    <CardDescription className="text-muted-foreground">
                      {t('recovery.pendingInputDesc', { count: overview.pendingPlans.length })}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {overview.pendingPlans.map((plan) => {
                    const isExpanded = expandedPlanId === plan.planId
                    const form = recoveryForms[plan.planId] || { recoveryLevel: '', notes: '' }
                    return (
                      <div key={plan.planId} className="bg-background rounded-lg p-4 border border-gray-200">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="font-medium text-lg text-foreground">{getExerciseName(plan, i18n.language)}</h3>
                            <p className="text-sm text-muted-foreground">
                              {t('recovery.completedAt')}: {plan.completedAt ? new Date(plan.completedAt).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US') : t('common.error')}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {t('recovery.industryAverage')}: {plan.templateRecoveryLevel}
                            </p>
                          </div>
                          <Button
                            onClick={() => {
                              if (isExpanded) {
                                setExpandedPlanId(null)
                              } else {
                                setExpandedPlanId(plan.planId)
                                if (!recoveryForms[plan.planId]) {
                                  setRecoveryForms(prev => ({ ...prev, [plan.planId]: { recoveryLevel: '', notes: '' } }))
                                }
                              }
                            }}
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
                                value={form.recoveryLevel}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [plan.planId]: { ...form, recoveryLevel: e.target.value } }))}
                                placeholder="e.g. 75.5"
                                className="bg-background border-gray-200 text-foreground"
                              />
                              <p className="text-xs text-muted-foreground mt-1">{t('recovery.recoveryLevelDesc')}</p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1 text-foreground">{t('recovery.notes')}</label>
                              <textarea
                                value={form.notes}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [plan.planId]: { ...form, notes: e.target.value } }))}
                                rows={3}
                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                                placeholder={t('recovery.notesPlaceholder')}
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveRecovery(plan.planId)}
                                disabled={savingRecovery === plan.planId || !form.recoveryLevel || createOrUpdateRecoveryLevel.isPending}
                                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
                              >
                                {savingRecovery === plan.planId || createOrUpdateRecoveryLevel.isPending ? t('common.saving') : t('common.save')}
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => setExpandedPlanId(null)}
                              >
                                {t('common.cancel')}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 已完成对比历史 - 只在激活时渲染 */}
          {activeTab === 'history' && overview.completedWithRecovery.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-primary">{t('recovery.history')}</h2>
                {overview.stats.totalRecorded > 0 && (
                  <div className="text-sm text-muted-foreground">
                    {t('recovery.totalRecorded', { count: overview.stats.totalRecorded })}
                    {overview.stats.avgDifference !== 0 && (
                      <span className="ml-3">
                        {t('recovery.avgDifference')}{' '}
                        <span className={`font-medium ${overview.stats.avgDifference > 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {overview.stats.avgDifference > 0 ? '+' : ''}{overview.stats.avgDifference}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {overview.completedWithRecovery.map((item) => {
                  const isExpanded = expandedPlanId === item.planId
                  const form = recoveryForms[item.planId] || { recoveryLevel: item.userRecoveryLevel?.toString() || '', notes: '' }
                  return (
                    <Card key={item.planId} className="bg-white border-gray-200 card-hover">
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="font-medium text-lg text-foreground">{getExerciseName(item, i18n.language)}</h3>
                            <p className="text-sm text-muted-foreground">
                              {t('recovery.completedAt')} {new Date(item.completedAt).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')} | {item.totalWeeks} {t('planDetail.weeks')}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (isExpanded) {
                                setExpandedPlanId(null)
                              } else {
                                setExpandedPlanId(item.planId)
                                setRecoveryForms(prev => ({ ...prev, [item.planId]: { recoveryLevel: item.userRecoveryLevel?.toString() || '', notes: '' } }))
                              }
                            }}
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
                                value={form.recoveryLevel}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [item.planId]: { ...form, recoveryLevel: e.target.value } }))}
                                placeholder="e.g. 75.5"
                                className="bg-background border-gray-200 text-foreground"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1 text-foreground">{t('recovery.notes')}</label>
                              <textarea
                                value={form.notes}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [item.planId]: { ...form, notes: e.target.value } }))}
                                rows={3}
                                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                                placeholder={t('recovery.notesPlaceholder')}
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveRecovery(item.planId)}
                                disabled={savingRecovery === item.planId || !form.recoveryLevel || createOrUpdateRecoveryLevel.isPending}
                                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
                              >
                                {savingRecovery === item.planId || createOrUpdateRecoveryLevel.isPending ? t('common.saving') : t('common.save')}
                              </Button>
                              <Button
                                variant="outline"
                                onClick={() => setExpandedPlanId(null)}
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
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
