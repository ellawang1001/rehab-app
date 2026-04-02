import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { LoadingPage } from '@/components/ui/Loading'
import {
  getRecoveryOverview,
  createOrUpdateRecoveryLevel,
  type RecoveryOverview,
  type ActivePlan,
  type PendingPlan,
} from '@/lib/recovery-level.api'
import { getExerciseName } from '@/lib/localization'

export default function RecoveryEffectPage() {
  const { t, i18n } = useTranslation()
  const [overview, setOverview] = useState<RecoveryOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [savingRecovery, setSavingRecovery] = useState<string | null>(null)
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null)
  const [recoveryForms, setRecoveryForms] = useState<Record<string, { recoveryLevel: string; notes: string }>>({})

  useEffect(() => {
    loadOverview()
  }, [])

  const loadOverview = async () => {
    setLoading(true)
    try {
      const data = await getRecoveryOverview()
      setOverview(data)
    } catch (err) {
      console.error('加载康复效果数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveRecovery = async (planId: string) => {
    setSavingRecovery(planId)
    try {
      const form = recoveryForms[planId] || { recoveryLevel: '', notes: '' }
      await createOrUpdateRecoveryLevel({
        userRehabPlanId: planId,
        recoveryLevel: parseFloat(form.recoveryLevel),
        notes: form.notes || undefined,
      })
      alert(t('recovery.recoveryLevelSaved'))
      setRecoveryForms(prev => ({ ...prev, [planId]: { recoveryLevel: '', notes: '' } }))
      setExpandedPlanId(null)
      loadOverview()
    } catch (err) {
      alert(err instanceof Error ? err.message : t('common.saveFailed'))
    } finally {
      setSavingRecovery(null)
    }
  }

  if (loading) {
    return <LoadingPage text={t('recovery.loading')} />
  }

  if (!overview) {
    return (
      <div className="min-h-screen gradient-bg">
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
                  <h1 className="text-2xl font-bold text-gradient">{t('app.name')}</h1>
                  <p className="text-sm text-gray-600">{t('recovery.title')}</p>
                </div>
              </div>
              <nav>
                <Link to="/dashboard">
                  <Button variant="outline" className="bg-white/80 backdrop-blur">
                    {t('common.backToHome')}
                  </Button>
                </Link>
              </nav>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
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
                <h1 className="text-2xl font-bold text-gradient">{t('app.name')}</h1>
                <p className="text-sm text-gray-600">{t('recovery.title')}</p>
              </div>
            </div>
            <nav>
              <Link to="/dashboard">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  {t('common.backToHome')}
                </Button>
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
                <h2 className="text-xl font-semibold mb-2">{t('recovery.noPlans')}</h2>
                <p className="text-gray-600 mb-6">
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
                    <CardDescription>
                      {t('recovery.inProgressDesc', { count: overview.activePlans.length })}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {overview.activePlans.map((plan: ActivePlan) => (
                    <div key={plan.planId} className="bg-white/80 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-lg">{getExerciseName(plan, i18n.language)}</h3>
                        <span className="text-sm text-blue-600 font-medium">
                          {t('myPlans.week')} {plan.currentWeek} {t('myPlans.of')} {plan.totalWeeks} {t('myPlans.weeks')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm text-gray-600">
                        <span>{t('myPlans.expectedEnd')}: {new Date(plan.expectedEndDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}</span>
                        <div className="w-2/3 bg-gray-200 rounded-full h-2">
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

          {overview.status === 'HAS_PENDING' && (
            <Card className="mb-8 bg-gradient-to-br from-orange-50 to-yellow-100 border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">✏️</span>
                  <div>
                    <CardTitle>{t('recovery.pendingInput')}</CardTitle>
                    <CardDescription>
                      {t('recovery.pendingInputDesc', { count: overview.pendingPlans.length })}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {overview.pendingPlans.map((plan: PendingPlan) => {
                    const isExpanded = expandedPlanId === plan.planId
                    const form = recoveryForms[plan.planId] || { recoveryLevel: '', notes: '' }
                    return (
                      <div key={plan.planId} className="bg-white/80 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="font-medium text-lg">{getExerciseName(plan, i18n.language)}</h3>
                            <p className="text-sm text-gray-600">
                              {t('recovery.completedAt')}: {plan.completedAt ? new Date(plan.completedAt).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US') : t('common.error')}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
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
                              <label className="block text-sm font-medium mb-1">{t('recovery.recoveryLevel')}</label>
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="100"
                                value={form.recoveryLevel}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [plan.planId]: { ...form, recoveryLevel: e.target.value } }))}
                                placeholder="e.g. 75.5"
                                className="bg-white/80"
                              />
                              <p className="text-xs text-gray-500 mt-1">{t('recovery.recoveryLevelDesc')}</p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">{t('recovery.notes')}</label>
                              <textarea
                                value={form.notes}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [plan.planId]: { ...form, notes: e.target.value } }))}
                                rows={3}
                                className="w-full rounded-md border border-input bg-white/80 px-3 py-2 text-sm"
                                placeholder={t('recovery.notesPlaceholder')}
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveRecovery(plan.planId)}
                                disabled={savingRecovery === plan.planId || !form.recoveryLevel}
                                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
                              >
                                {savingRecovery === plan.planId ? t('common.saving') : t('common.save')}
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

          {/* 编辑/输入对话框 - 已移除，改为内联展开 */}

          {overview.status === 'ALL_COMPLETED' && overview.pendingPlans.length > 0 && (
            <Card className="mb-8 bg-gradient-to-br from-orange-50 to-yellow-100 border-0">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="text-3xl">✏️</span>
                  <div>
                    <CardTitle>{t('recovery.pendingInput')}</CardTitle>
                    <CardDescription>
                      {t('recovery.pendingInputDesc', { count: overview.pendingPlans.length })}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {overview.pendingPlans.map((plan: PendingPlan) => {
                    const isExpanded = expandedPlanId === plan.planId
                    const form = recoveryForms[plan.planId] || { recoveryLevel: '', notes: '' }
                    return (
                      <div key={plan.planId} className="bg-white/80 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1">
                            <h3 className="font-medium text-lg">{getExerciseName(plan, i18n.language)}</h3>
                            <p className="text-sm text-gray-600">
                              {t('recovery.completedAt')}: {plan.completedAt ? new Date(plan.completedAt).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US') : t('common.error')}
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
                              <label className="block text-sm font-medium mb-1">{t('recovery.recoveryLevel')}</label>
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="100"
                                value={form.recoveryLevel}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [plan.planId]: { ...form, recoveryLevel: e.target.value } }))}
                                placeholder="e.g. 75.5"
                                className="bg-white/80"
                              />
                              <p className="text-xs text-gray-500 mt-1">{t('recovery.recoveryLevelDesc')}</p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">{t('recovery.notes')}</label>
                              <textarea
                                value={form.notes}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [plan.planId]: { ...form, notes: e.target.value } }))}
                                rows={3}
                                className="w-full rounded-md border border-input bg-white/80 px-3 py-2 text-sm"
                                placeholder={t('recovery.notesPlaceholder')}
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveRecovery(plan.planId)}
                                disabled={savingRecovery === plan.planId || !form.recoveryLevel}
                                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
                              >
                                {savingRecovery === plan.planId ? t('common.saving') : t('common.save')}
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

          {/* 下部对比列表 */}
          {overview.completedWithRecovery.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold">{t('recovery.history')}</h2>
                {overview.stats.totalRecorded > 0 && (
                  <div className="text-sm text-gray-600">
                    {t('recovery.totalRecorded', { count: overview.stats.totalRecorded })}
                    {overview.stats.avgDifference !== 0 && (
                      <span className="ml-3">
                        {t('recovery.avgDifference')}{' '}
                        <span className={`font-medium ${overview.stats.avgDifference > 0 ? 'text-green-600' : 'text-red-600'}`}>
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
                  const form = recoveryForms[item.planId] || { recoveryLevel: '', notes: '' }
                  return (
                    <Card key={item.planId} className="bg-white/80 backdrop-blur card-hover">
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="font-medium text-lg">{getExerciseName(item, i18n.language)}</h3>
                            <p className="text-sm text-gray-600">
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
                              <label className="block text-sm font-medium mb-1">{t('recovery.recoveryLevel')}</label>
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="100"
                                value={form.recoveryLevel}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [item.planId]: { ...form, recoveryLevel: e.target.value } }))}
                                placeholder="e.g. 75.5"
                                className="bg-white/80"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">{t('recovery.notes')}</label>
                              <textarea
                                value={form.notes}
                                onChange={(e) => setRecoveryForms(prev => ({ ...prev, [item.planId]: { ...form, notes: e.target.value } }))}
                                rows={3}
                                className="w-full rounded-md border border-input bg-white/80 px-3 py-2 text-sm"
                                placeholder={t('recovery.notesPlaceholder')}
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleSaveRecovery(item.planId)}
                                disabled={savingRecovery === item.planId || !form.recoveryLevel}
                                className="bg-gradient-to-r from-orange-500 to-pink-500 text-white"
                              >
                                {savingRecovery === item.planId ? t('common.saving') : t('common.save')}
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
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="text-center p-3 bg-purple-50 rounded-lg">
                          <p className="text-xs text-gray-500 mb-2">{t('recovery.yourRecovery')}</p>
                          <p className={`text-2xl font-bold ${item.userRecoveryLevel !== null ? 'text-purple-600' : 'text-gray-400'}`}>
                            {item.userRecoveryLevel !== null ? item.userRecoveryLevel.toFixed(1) : '-'}
                          </p>
                          <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all"
                              style={{ width: `${item.userRecoveryLevel !== null ? item.userRecoveryLevel : 0}%` }}
                            />
                          </div>
                        </div>
                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                          <p className="text-xs text-gray-500 mb-2">{t('recovery.industryAverage')}</p>
                          <p className="text-2xl font-bold text-blue-600">{item.templateRecoveryLevel.toFixed(1)}</p>
                          <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all"
                              style={{ width: `${(item.templateRecoveryLevel / 100) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* 等级和差异 */}
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-sm">{item.gradeIcon}</span>
                          <span className="ml-2 text-sm font-medium text-gray-700">{item.recoveryGrade}</span>
                        </div>
                        <div className={`text-lg font-bold ${
                          item.difference === null ? 'text-gray-400' :
                          item.difference > 0 ? 'text-green-600' :
                          item.difference < 0 ? 'text-red-600' : 'text-gray-600'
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
                )})}
              </div>
            </div>
          )}

          {/* 空状态 - 已完成的都输入了但没有记录 */}
          {overview.completedWithRecovery.length === 0 && overview.status !== 'NO_PLANS' && (
            <Card>
              <CardContent className="py-12 text-center text-gray-500">
                <div className="text-4xl mb-4">📊</div>
                <p>{t('recovery.noHistory')}</p>
                <p className="text-sm mt-2">{t('recovery.title')}</p>
              </CardContent>
            </Card>
          )}

        </div>
      </main>
    </div>
  )
}
