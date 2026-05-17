import React, { useState, useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { StatsCardSkeleton, CardListSkeleton } from '@/components/skeletons'
import { useRecoveryOverview } from '@/hooks/useRecoveryLevels'
import { useUserPlans } from '@/hooks/useUserPlans'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useRomWeeks, useRomMeasurements, useBatchUpsertRomMeasurements, useRomCompareData } from '@/hooks/useRomMeasurements'
import RomComparePage from './RomComparePage'
import BaselineSurveyContent from '@/components/BaselineSurveyContent'
import FinalSurveyContent from '@/components/FinalSurveyContent'

// 备案审核期间临时下线，备案号下来后改为 true
const SURVEY_ENABLED = false

interface RomItem {
  item: string
  value: string
  notes?: string
}

// ROM 输入内容组件
function RomInputContent({ planId, bodyPart: planBodyPart }: { planId: string; bodyPart?: string | null }) {
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()
  const isZh = i18n.language === 'zh'

  // ROM 项目名称翻译
  const translateItemName = (name: string) => {
    const labels: Record<string, string> = {
      '前屈': isZh ? '前屈' : 'Flexion',
      '外展': isZh ? '外展' : 'Abduction',
      '外旋': isZh ? '外旋' : 'Ext Rotation',
      '内旋': isZh ? '内旋' : 'Int Rotation',
      '屈曲': isZh ? '屈曲' : 'Flexion',
      '伸直': isZh ? '伸直' : 'Extension',
      '内收': isZh ? '内收' : 'Adduction',
      '背屈': isZh ? '背屈' : 'Dorsiflexion',
      '跖屈': isZh ? '跖屈' : 'Plantarflexion',
      '桡偏': isZh ? '桡偏' : 'Radial Deviation',
      '尺偏': isZh ? '尺偏' : 'Ulnar Deviation',
      '活动度': isZh ? '活动度' : 'ROM',
    }
    return labels[name] || name
  }

  // 获取周数列表
  const { data: weeks, isLoading: weeksLoading } = useRomWeeks(planId)

  // 使用计划的 bodyPart，如果没有则从已有数据中提取
  const bodyParts = useMemo(() => {
    const planPart = planBodyPart ? [planBodyPart] : []
    const existingParts = weeks ? Array.from(new Set(weeks.map(w => w.bodyPart))) : []
    return [...new Set([...planPart, ...existingParts])]
  }, [weeks, planBodyPart])

  // 选中的周和部位
  const [selectedWeek, setSelectedWeek] = useState<number | ''>('')
  const [selectedBodyPart, setSelectedBodyPart] = useState<string>('')

  // 获取当前选择的 ROM 数据
  const { data: measurements, isLoading: measurementsLoading, refetch } = useRomMeasurements(
    planId && selectedWeek && selectedBodyPart ? {
      userPlanId: planId,
      week: typeof selectedWeek === 'number' ? selectedWeek : undefined,
      bodyPart: selectedBodyPart || undefined,
    } : undefined
  )

  // 保存突变
  const saveMutation = useBatchUpsertRomMeasurements()

  // ROM 输入项
  const [romItems, setRomItems] = useState<RomItem[]>([])

  // 当计划有 bodyPart 时，立即自动选中
  useEffect(() => {
    if (planBodyPart && !selectedBodyPart) {
      setSelectedBodyPart(planBodyPart)
    }
  }, [planBodyPart, selectedBodyPart])

  // 当 bodyParts 只有一个且没有选中时，自动选中（备用逻辑）
  useEffect(() => {
    if (bodyParts.length === 1 && !selectedBodyPart) {
      setSelectedBodyPart(bodyParts[0])
    }
  }, [bodyParts, selectedBodyPart])

  // 当选择新的周/部位时，加载现有数据
  useEffect(() => {
    // 获取当前身体部位的默认 ROM 项目
    const defaultItems = getDefaultRomItems(selectedBodyPart)

    if (measurements && measurements.length > 0) {
      // 有数据时，只保留默认项目中的数据
      const filteredMeasurements = measurements.filter(m => defaultItems.includes(m.item))
      setRomItems(
        filteredMeasurements.map(m => ({
          item: m.item,
          value: m.value.toString(),
          notes: m.notes || '',
        }))
      )
    } else {
      // 没有数据时使用默认项目
      setRomItems(defaultItems.map(item => ({ item, value: '', notes: '' })))
    }
  }, [measurements, selectedBodyPart])

  // 处理保存
  const handleSave = async () => {
    if (!planId || !selectedWeek || !selectedBodyPart) {
      showToast(t('rom.selectWeekAndPart'), 'error')
      return
    }

    const validItems = romItems.filter(item => item.value && parseFloat(item.value) > 0)
    if (validItems.length === 0) {
      showToast(t('rom.enterValidValue'), 'error')
      return
    }

    try {
      await saveMutation.mutateAsync({
        userPlanId: planId,
        week: typeof selectedWeek === 'number' ? selectedWeek : 0,
        bodyPart: selectedBodyPart,
        measurements: validItems.map(item => ({
          item: item.item,
          value: parseFloat(item.value),
          notes: item.notes,
        })),
      })
      showToast(t('rom.saveSuccess'), 'success')
      refetch()
    } catch (err) {
      showToast(t('common.saveFailed'), 'error')
    }
  }

  // 更新某个 ROM 项的值
  const updateRomItem = (index: number, field: keyof RomItem, value: string) => {
    setRomItems(prev => prev.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    ))
  }

  // 添加新的 ROM 项
  const addRomItem = () => {
    setRomItems(prev => [...prev, { item: '', value: '', notes: '' }])
  }

  // 删除 ROM 项
  const deleteRomItem = (index: number) => {
    setRomItems(prev => prev.filter((_, i) => i !== index))
  }

  // 可用周数列表（所有已有数据的周）
  const availableWeeks = useMemo(() => {
    if (!weeks) return []
    return Array.from(new Set(weeks.map(w => w.week))).sort((a, b) => a - b)
  }, [weeks])

  // 当前选择的身体部位已有数据的周数
  const weeksWithDataForBodyPart = useMemo(() => {
    if (!weeks || !selectedBodyPart) return []
    return Array.from(new Set(
      weeks.filter(w => w.bodyPart === selectedBodyPart).map(w => w.week)
    )).sort((a, b) => a - b)
  }, [weeks, selectedBodyPart])

  return (
    <div className="space-y-4">
      {/* 选择周和部位 */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1 text-foreground">{t('rom.week')}</label>
          <Select
            value={selectedWeek ? selectedWeek.toString() : ''}
            onValueChange={(value) => setSelectedWeek(value ? parseInt(value) : '')}
          >
            <SelectTrigger className="bg-white border-gray-300">
              <SelectValue placeholder={t('rom.selectWeek')} />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((week) => (
                <SelectItem key={week} value={week.toString()}>
                  {t('rom.weekNum', { week })}
                  {weeksWithDataForBodyPart.includes(week) ? ' ✓' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-foreground">{t('rom.bodyPart')}</label>
          <Select
            value={selectedBodyPart || (bodyParts.length === 1 ? bodyParts[0] : '')}
            onValueChange={setSelectedBodyPart}
            disabled={bodyParts.length === 1 || !!selectedBodyPart}
          >
            <SelectTrigger className="bg-white border-gray-300">
              <SelectValue placeholder={t('rom.selectBodyPart')} />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {bodyParts.length > 0 ? (
                bodyParts.map((part) => (
                  <SelectItem key={part} value={part}>
                    {t(`bodyPart.${part.toLowerCase()}`)}
                  </SelectItem>
                ))
              ) : (
                <>
                  <SelectItem value="SHOULDER">{t('bodyPart.shoulder')}</SelectItem>
                  <SelectItem value="KNEE">{t('bodyPart.knee')}</SelectItem>
                  <SelectItem value="HIP">{t('bodyPart.hip')}</SelectItem>
                  <SelectItem value="ANKLE">{t('bodyPart.ankle')}</SelectItem>
                  <SelectItem value="ELBOW">{t('bodyPart.elbow')}</SelectItem>
                  <SelectItem value="WRIST">{t('bodyPart.wrist')}</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ROM 数据输入 */}
      {selectedWeek && selectedBodyPart && (
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>
              {t('rom.inputData', {
                week: selectedWeek,
                bodyPart: t(`bodyPart.${selectedBodyPart.toLowerCase()}`),
              })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {measurementsLoading ? (
              <div className="text-center py-8">{t('common.loading')}</div>
            ) : (
              <>
                <div className="space-y-4 mb-6">
                  {romItems.map((romItem, index) => (
                    <div key={index} className="grid grid-cols-12 gap-4 items-start">
                      <div className="col-span-4">
                        {romItem.item && getDefaultRomItems(selectedBodyPart).includes(romItem.item) ? (
                          <div className="py-2 px-3 bg-gray-50 rounded-md text-sm border border-gray-300 text-gray-700">
                            {translateItemName(romItem.item)}
                          </div>
                        ) : (
                          <Input
                            value={romItem.item}
                            onChange={(e) => updateRomItem(index, 'item', e.target.value)}
                            placeholder={t('rom.itemName')}
                            className="bg-white border-gray-300"
                          />
                        )}
                      </div>
                      <div className="col-span-3">
                        <Input
                          type="number"
                          step="0.1"
                          min="0"
                          max="180"
                          value={romItem.value}
                          onChange={(e) => updateRomItem(index, 'value', e.target.value)}
                          placeholder={t('rom.value')}
                          className="bg-white border-gray-300"
                        />
                      </div>
                      <div className="col-span-4">
                        <Input
                          value={romItem.notes || ''}
                          onChange={(e) => updateRomItem(index, 'notes', e.target.value)}
                          placeholder={t('rom.notes')}
                          className="bg-white border-gray-300"
                        />
                      </div>
                      <div className="col-span-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteRomItem(index)}
                          className="text-red-500 hover:text-red-700"
                        >
                          ×
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-4">
                  <Button
                    variant="outline"
                    onClick={addRomItem}
                    className="bg-white border-gray-300"
                  >
                    + {t('rom.addItem')}
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saveMutation.isPending}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                  >
                    {saveMutation.isPending ? t('common.saving') : t('common.save')}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* 提示说明 */}
      {!selectedWeek || !selectedBodyPart ? (
        <div className="text-center py-8 text-muted-foreground">
          {t('rom.selectWeekAndPartDesc')}
        </div>
      ) : null}

      {ToastComponent}
    </div>
  )
}

// 默认 ROM 项目
function getDefaultRomItems(bodyPart: string): string[] {
  switch (bodyPart) {
    case 'SHOULDER':
      return ['前屈', '外展', '外旋']
    case 'KNEE':
      return ['屈曲', '伸直']
    case 'HIP':
      return ['屈曲', '外展', '内收', '外旋', '内旋']
    case 'ANKLE':
      return ['背屈', '跖屈']
    case 'ELBOW':
      return ['屈曲', '伸直']
    case 'WRIST':
      return ['屈曲', '伸直', '桡偏', '尺偏']
    default:
      return ['活动度']
  }
}

export default function RecoveryEffectPage() {
  const { t, i18n } = useTranslation()
  const { planId } = useParams<{ planId: string }>()

  // React Query hooks
  const { data: overview, isLoading } = useRecoveryOverview()
  const { data: userPlans } = useUserPlans({ status: 'all', planType: 'REHAB' })

  // 选中的计划
  const [selectedPlanId, setSelectedPlanId] = useState<string>(planId || '')
  const [confirmedPlanId, setConfirmedPlanId] = useState<string>(planId || '')

  // 获取当前选中计划的 bodyPart
  const selectedPlanBodyPart = useMemo(() => {
    if (!userPlans || !confirmedPlanId) return null
    const plan = userPlans.find(p => p.id === confirmedPlanId)
    return plan?.template?.bodyPart || null
  }, [userPlans, confirmedPlanId])

  // Tab 状态
  const [activeTab, setActiveTab] = useState<'rom-input' | 'rom-compare' | 'baseline-survey' | 'final-survey'>('rom-input')

  // 处理选择器变化
  const handlePlanChange = (value: string) => {
    setSelectedPlanId(value)
  }

  // 处理确认按钮
  const handleConfirm = () => {
    setConfirmedPlanId(selectedPlanId)
  }

  // 处理取消按钮
  const handleCancel = () => {
    setConfirmedPlanId('')
    setSelectedPlanId('')
    setActiveTab('rom-input')
  }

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
          {/* 计划选择器和操作区 */}
          <Card className="mb-8 bg-white border-gray-200">
            <CardHeader>
              <CardTitle>{t('recovery.selectPlan')}</CardTitle>
              <CardDescription>{t('recovery.selectPlanDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Select value={selectedPlanId} onValueChange={handlePlanChange}>
                    <SelectTrigger className="bg-white border-gray-300">
                      <SelectValue placeholder={t('recovery.selectPlan')} />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      {userPlans?.map((plan) => (
                        <SelectItem key={plan.id} value={plan.id}>
                          {i18n.language === 'zh'
                            ? (plan.template?.nameZh || plan.template?.nameEn)
                            : (plan.template?.nameEn || plan.template?.nameZh)} - {new Date(plan.startDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {!confirmedPlanId ? (
                  <Button
                    onClick={handleConfirm}
                    disabled={!selectedPlanId}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                  >
                    {t('common.confirm')}
                  </Button>
                ) : (
                  <Button
                    onClick={handleCancel}
                    variant="outline"
                  >
                    {t('common.cancel')}
                  </Button>
                )}
              </div>

              {/* 四个 Tab 按钮 */}
              {confirmedPlanId && (
                <>
                  <div className="flex gap-2 border-b border-gray-200 pb-1">
                    <button
                      onClick={() => setActiveTab('rom-input')}
                      className={`px-4 py-2 text-sm font-medium transition-colors ${
                        activeTab === 'rom-input'
                          ? 'text-blue-600 border-b-2 border-blue-600'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      📏 {t('recovery.romInput')}
                    </button>
                    <button
                      onClick={() => setActiveTab('rom-compare')}
                      className={`px-4 py-2 text-sm font-medium transition-colors ${
                        activeTab === 'rom-compare'
                          ? 'text-purple-600 border-b-2 border-purple-600'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      📊 {t('recovery.romCompare')}
                    </button>
                    {SURVEY_ENABLED && (
                      <>
                        <button
                          onClick={() => setActiveTab('baseline-survey')}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'baseline-survey'
                              ? 'text-green-600 border-b-2 border-green-600'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          📝 {t('recovery.baselineSurvey')}
                        </button>
                        <button
                          onClick={() => setActiveTab('final-survey')}
                          className={`px-4 py-2 text-sm font-medium transition-colors ${
                            activeTab === 'final-survey'
                              ? 'text-orange-600 border-b-2 border-orange-600'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          ✅ {t('recovery.finalSurvey')}
                        </button>
                      </>
                    )}
                  </div>

                  {/* Tab 内容区 */}
                  <div className="mt-4">
                    {activeTab === 'rom-input' && (
                      <RomInputContent planId={confirmedPlanId} bodyPart={selectedPlanBodyPart} />
                    )}
                    {activeTab === 'rom-compare' && (
                      <RomComparePage planId={confirmedPlanId} />
                    )}
                    {SURVEY_ENABLED && activeTab === 'baseline-survey' && (
                      <BaselineSurveyContent planId={confirmedPlanId} />
                    )}
                    {SURVEY_ENABLED && activeTab === 'final-survey' && (
                      <FinalSurveyContent planId={confirmedPlanId} />
                    )}
                  </div>
                </>
              )}

              {/* 操作说明 - 根据当前 Tab 显示对应说明 */}
              {confirmedPlanId && (
                <div className="text-sm text-muted-foreground pt-2">
                  {activeTab === 'rom-input' && t('recovery.romInputDesc')}
                  {activeTab === 'rom-compare' && t('recovery.romCompareDesc')}
                  {activeTab === 'baseline-survey' && t('recovery.baselineSurveyDesc')}
                  {activeTab === 'final-survey' && t('recovery.finalSurveyDesc')}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
