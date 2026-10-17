import { getTemplateName } from '@/lib/localization'
import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import { useRomWeeks, useRomMeasurements, useBatchUpsertRomMeasurements } from '@/hooks/useRomMeasurements'
import { useUserPlans } from '@/hooks/useUserPlans'

interface RomItem {
  item: string
  value: string
  notes?: string
}

export default function RomInputPage() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()
  const isZh = i18n.language === 'zh'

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

  // 获取用户计划列表
  const { data: userPlans, isLoading: plansLoading } = useUserPlans({ status: 'all', planType: 'REHAB' })

  // 选中的计划
  const [selectedPlanId, setSelectedPlanId] = useState<string>(planId || '')

  // 获取周数列表
  const { data: weeks, isLoading: weeksLoading } = useRomWeeks(selectedPlanId || undefined)

  // 获取身体部位列表（从已有数据中提取）
  const bodyParts = useMemo(() => {
    if (!weeks) return []
    return Array.from(new Set(weeks.map(w => w.bodyPart)))
  }, [weeks])

  // 选中的周和部位
  const [selectedWeek, setSelectedWeek] = useState<number | ''>('')
  const [selectedBodyPart, setSelectedBodyPart] = useState<string>('')

  // 获取当前选择的 ROM 数据
  const { data: measurements, isLoading: measurementsLoading, refetch } = useRomMeasurements(
    selectedPlanId && selectedWeek ? {
      userPlanId: selectedPlanId,
      week: typeof selectedWeek === 'number' ? selectedWeek : undefined,
      bodyPart: selectedBodyPart || undefined,
    } : undefined
  )

  // 保存突变
  const saveMutation = useBatchUpsertRomMeasurements()

  // ROM 输入项
  const [romItems, setRomItems] = useState<RomItem[]>([])

  // 当选择新的周/部位时，加载现有数据
  useEffect(() => {
    const defaultItems = getDefaultRomItems(selectedBodyPart)
    const existing = new Map((measurements || []).map(measurement => [measurement.item, measurement]))
    const items = defaultItems.map(item => {
      const measurement = existing.get(item)
      return { item, value: measurement ? String(measurement.value) : '', notes: measurement?.notes || '' }
    })
    // Preserve custom items supported by this form as well as all default fields.
    for (const measurement of measurements || []) {
      if (!defaultItems.includes(measurement.item)) {
        items.push({ item: measurement.item, value: String(measurement.value), notes: measurement.notes || '' })
      }
    }
    setRomItems(items)
  }, [measurements, selectedBodyPart])

  // 处理保存
  const handleSave = async () => {
    if (!selectedPlanId || !selectedWeek || !selectedBodyPart) {
      showToast(t('rom.selectWeekAndPart'), 'error')
      return
    }

    const validItems = romItems.filter(item => item.value.trim() !== '')
    if (validItems.length === 0 || validItems.some(item =>
      !item.item.trim() || !Number.isFinite(Number(item.value)) || Number(item.value) < 0 || Number(item.value) > 180
    )) {
      showToast(t('rom.enterValidValue'), 'error')
      return
    }

    try {
      await saveMutation.mutateAsync({
        userPlanId: selectedPlanId,
        week: typeof selectedWeek === 'number' ? selectedWeek : 0,
        bodyPart: selectedBodyPart,
        measurements: validItems.map(item => ({
          item: item.item,
          value: Number(item.value),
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

  // 可用周数列表
  const availableWeeks = useMemo(() => {
    if (!weeks) return []
    return Array.from(new Set(weeks.map(w => w.week))).sort((a, b) => a - b)
  }, [weeks])

  if (plansLoading) {
    return <div className="p-8 text-center">{t('common.loading')}</div>
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="container mx-auto px-4 pb-8 pt-safe-page">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button variant="outline" onClick={() => navigate('/recovery-effect')} className="mb-4">
              ← {t('common.back')}
            </Button>
            <h1 className="text-3xl font-bold text-primary mb-2">{t('rom.inputTitle')}</h1>
            <p className="text-muted-foreground">{t('rom.inputDesc')}</p>
          </div>

          {/* 计划选择器 */}
          <Card className="mb-6 bg-white border-gray-200">
            <CardHeader>
              <CardTitle>{t('rom.selectPlan')}</CardTitle>
              <CardDescription>{t('rom.selectPlanDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={selectedPlanId} onValueChange={(value) => {
                setSelectedPlanId(value)
                setSelectedWeek('')
                setSelectedBodyPart('')
              }}>
                <SelectTrigger className="bg-white border-gray-300">
                  <SelectValue placeholder={t('rom.selectPlan')} />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {userPlans?.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.template ? getTemplateName(plan.template, i18n.language) : t('rom.selectPlan')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* 选择周和部位 */}
          {selectedPlanId && (
            <Card className="mb-6 bg-white border-gray-200">
              <CardHeader>
                <CardTitle>{t('rom.selectWeekAndPart')}</CardTitle>
                <CardDescription>{t('rom.selectWeekAndPartDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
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
                        {/* 1-12 周选项 */}
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((week) => (
                          <SelectItem key={week} value={week.toString()}>
                            {t('rom.weekNum', { week })}
                            {availableWeeks.includes(week) ? ' ✓' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('rom.bodyPart')}</label>
                    <Select value={selectedBodyPart} onValueChange={setSelectedBodyPart}>
                      <SelectTrigger className="bg-white border-gray-300">
                        <SelectValue placeholder={t('rom.selectBodyPart')} />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="SHOULDER">{t('bodyPart.shoulder')}</SelectItem>
                        <SelectItem value="KNEE">{t('bodyPart.knee')}</SelectItem>
                        <SelectItem value="HIP">{t('bodyPart.hip')}</SelectItem>
                        <SelectItem value="ANKLE">{t('bodyPart.ankle')}</SelectItem>
                        <SelectItem value="ELBOW">{t('bodyPart.elbow')}</SelectItem>
                        <SelectItem value="WRIST">{t('bodyPart.wrist')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* ROM 数据输入 */}
          {selectedPlanId && selectedWeek && selectedBodyPart && (
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle>
                  {t('rom.inputData', {
                    week: selectedWeek,
                    bodyPart: t(`bodyPart.${selectedBodyPart.toLowerCase()}`),
                  })}
                </CardTitle>
                <CardDescription>{t('rom.inputDataDesc')}</CardDescription>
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
        </div>
      </div>
      {ToastComponent}
    </div>
  )
}

// 默认 ROM 项目
function getDefaultRomItems(bodyPart: string): string[] {
  switch (bodyPart) {
    case 'SHOULDER':
      return ['前屈', '外展', '外旋', '内旋']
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
