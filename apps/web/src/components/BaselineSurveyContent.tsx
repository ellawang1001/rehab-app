import React, { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useCreateBaselineSurvey, useSurveyStatus, useSurveyDetails } from '@/hooks/useSurveys'
import { useUserPlans } from '@/hooks/useUserPlans'
import type { BaselineSurveyData } from '@/lib/surveys.api'

interface BaselineSurveyContentProps {
  planId: string
}

export default function BaselineSurveyContent({ planId }: BaselineSurveyContentProps) {
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // 获取用户计划列表（用于获取手术日期）
  const { data: userPlans, isLoading: plansLoading } = useUserPlans({ status: 'all', planType: 'REHAB' })

  // 获取当前计划的详情
  const currentPlan = userPlans?.find(p => p.id === planId)
  // 转换日期格式为 yyyy-MM-dd
  const surgeryDateStr = currentPlan?.surgeryDate ? currentPlan.surgeryDate.split('T')[0] : ''
  const surgeryTypeFromPlan = i18n.language === 'zh'
    ? (currentPlan?.template?.nameZh || currentPlan?.template?.nameEn || '')
    : (currentPlan?.template?.nameEn || currentPlan?.template?.nameZh || '')

  // 使用 useMemo 稳定计算值
  const { surgeryDate, weeksPostop } = useMemo(() => {
    if (!surgeryDateStr) return { surgeryDate: null, weeksPostop: 0 }
    const date = new Date(surgeryDateStr)
    const weeks = Math.floor((Date.now() - date.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1
    return { surgeryDate: date, weeksPostop: weeks }
  }, [surgeryDateStr])

  // 获取 Survey 状态（检查是否已填写）
  const { data: surveyStatus } = useSurveyStatus(planId)
  // 获取 Survey 详情（用于展示已填写的数据）
  const { data: surveyDetails } = useSurveyDetails(planId)

  // 创建突变
  const createMutation = useCreateBaselineSurvey()

  // 表单状态 - 初始值使用空字符串，通过 useEffect 填充
  const [formData, setFormData] = useState<BaselineSurveyData>({
    userPlanId: planId,
    age: 0,
    gender: '',
    surgeryType: '',
    surgeryDate: '',
    weeksPostop: 0,
    city: '',
    occupation: '',
    contact: '',
    confidenceT0: 5,
    worryT0: 5,
    difficultyT0: 5,
    maxBarrierMulti: [],
    maxBarrierText: '',
    weeklyVisits: 0,
    costPerVisit: 0,
    insuranceRate: 0,
    travelTime: 0,
    transportCost: 0,
    needLeave: false,
  })

  // 障碍选项
  const barrierOptions = [
    { value: 'TIME', label: t('survey.barriers.time') },
    { value: 'COST', label: t('survey.barriers.cost') },
    { value: 'TRANSPORT', label: t('survey.barriers.transport') },
    { value: 'MOTIVATION', label: t('survey.barriers.motivation') },
    { value: 'PAIN', label: t('survey.barriers.pain') },
    { value: 'KNOWLEDGE', label: t('survey.barriers.knowledge') },
    { value: 'PERSISTENCE', label: t('survey.barriers.persistence') },
    { value: 'OTHER', label: t('survey.barriers.other') },
  ]

  // 当计划数据加载完成后，更新表单字段（只在数据首次加载时执行）
  useEffect(() => {
    // 确保 currentPlan 存在且有手术日期
    if (currentPlan?.id && currentPlan.surgeryDate) {
      setFormData(prev => {
        // 只在表单还没有手术日期时才填充
        if (prev.surgeryDate && prev.surgeryType) return prev
        return {
          ...prev,
          surgeryType: surgeryTypeFromPlan || prev.surgeryType,
          surgeryDate: surgeryDateStr || prev.surgeryDate,
          weeksPostop: weeksPostop || prev.weeksPostop,
        }
      })
      console.log('BaselineSurveyContent - useEffect triggered, filled data')
    }
  }, [currentPlan?.id, currentPlan?.surgeryDate, surgeryDateStr, surgeryTypeFromPlan, weeksPostop])

  // 更新表单字段
  const updateField = (field: keyof BaselineSurveyData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // 处理保存
  const handleSave = async () => {
    if (!planId) {
      showToast(t('survey.selectPlan'), 'error')
      return
    }

    // 验证必填字段
    if (!formData.age || !formData.gender || !formData.surgeryType || !formData.surgeryDate) {
      showToast(t('survey.completeRequiredFields'), 'error')
      return
    }

    try {
      const payload = {
        ...formData,
        userPlanId: planId,
        // 转换日期格式为 Date 对象
        surgeryDate: new Date(formData.surgeryDate),
      }
      console.log('Saving baseline survey:', payload)
      await createMutation.mutateAsync(payload)
      showToast(t('survey.baselineSaved'), 'success')
    } catch (err) {
      console.error('Save error:', err)
      showToast(t('common.saveFailed'), 'error')
    }
  }

  // 如果已填写，显示调研数据
  if (surveyStatus?.hasBaseline && surveyDetails?.baselineSurvey) {
    const data = surveyDetails.baselineSurvey
    return (
      <div className="space-y-4">
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">✅</span>
              {t('survey.alreadyCompleted')}
            </CardTitle>
            <CardDescription>{t('survey.baselineAlreadyCompleted')}</CardDescription>
          </CardHeader>
        </Card>

        {/* 基本信息 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.basicInfo')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.age')}</label>
                <p className="text-foreground">{data.age}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.gender')}</label>
                <p className="text-foreground">{t(`survey.${data.gender}`) || data.gender}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.surgeryType')}</label>
                <p className="text-foreground">{data.surgeryType}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.surgeryDate')}</label>
                <p className="text-foreground">{new Date(data.surgeryDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.weeksPostop')}</label>
                <p className="text-foreground">{data.weeksPostop}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.city')}</label>
                <p className="text-foreground">{data.city || '-'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.occupation')}</label>
                <p className="text-foreground">{data.occupation || '-'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.contact')}</label>
                <p className="text-foreground">{data.contact || '-'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 心理评估 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.psychologicalAssessment')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.confidenceT0')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${data.confidenceT0 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.confidenceT0}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.worryT0')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-yellow-500 h-2 rounded-full" style={{ width: `${data.worryT0 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.worryT0}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.difficultyT0')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${data.difficultyT0 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.difficultyT0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 障碍评估 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.barrierAssessment')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-muted-foreground">{t('survey.maxBarrierMulti')}</label>
              <div className="flex flex-wrap gap-2">
                {data.maxBarrierMulti && data.maxBarrierMulti.length > 0 ? (
                  data.maxBarrierMulti.map((barrier: string) => (
                    <span key={barrier} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                      {t(`survey.barriers.${barrier.toLowerCase()}`) || barrier}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </div>
            </div>
            {data.maxBarrierText && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.maxBarrierText')}</label>
                <p className="text-foreground">{data.maxBarrierText}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 康复资源 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.rehabResources')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.weeklyVisits')}</label>
                <p className="text-foreground">{data.weeklyVisits}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.costPerVisit')}</label>
                <p className="text-foreground">¥{data.costPerVisit}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.insuranceRate')}</label>
                <p className="text-foreground">{data.insuranceRate}%</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.travelTime')}</label>
                <p className="text-foreground">{data.travelTime} {t('survey.minutes')}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.transportCost')}</label>
                <p className="text-foreground">¥{data.transportCost}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.needLeave')}</label>
                <p className="text-foreground">{data.needLeave ? t('common.yes') : t('common.no')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 基本信息 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.basicInfo')}</CardTitle>
          <CardDescription>{t('survey.basicInfoDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.age')} *</label>
              <Input
                type="number"
                value={formData.age}
                onChange={(e) => updateField('age', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.gender')} *</label>
              <select
                value={formData.gender}
                onChange={(e) => updateField('gender', e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">{t('survey.select')}</option>
                <option value="male">{t('survey.male')}</option>
                <option value="female">{t('survey.female')}</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.surgeryType')} *</label>
              <Input
                value={formData.surgeryType}
                onChange={(e) => updateField('surgeryType', e.target.value)}
                className="bg-white border-gray-300"
                placeholder={t('survey.fromPlan')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.surgeryDate')} *</label>
              <Input
                type="date"
                value={formData.surgeryDate}
                onChange={(e) => updateField('surgeryDate', e.target.value)}
                className="bg-white border-gray-300"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.weeksPostop')}</label>
              <Input
                type="number"
                value={formData.weeksPostop}
                onChange={(e) => updateField('weeksPostop', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
              />
              <p className="text-xs text-muted-foreground mt-1">{t('survey.autoCalculated')}</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.city')}</label>
              <Input
                value={formData.city}
                onChange={(e) => updateField('city', e.target.value)}
                className="bg-white border-gray-300"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.occupation')}</label>
              <Input
                value={formData.occupation || ''}
                onChange={(e) => updateField('occupation', e.target.value)}
                className="bg-white border-gray-300"
                placeholder={t('common.optional')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.contact')}</label>
              <Input
                value={formData.contact || ''}
                onChange={(e) => updateField('contact', e.target.value)}
                className="bg-white border-gray-300"
                placeholder={t('common.optional')}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 心理评估 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.psychologicalAssessment')}</CardTitle>
          <CardDescription>{t('survey.psychologicalAssessmentDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              {t('survey.confidenceT0')} (0-10)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="10"
                value={formData.confidenceT0}
                onChange={(e) => updateField('confidenceT0', parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-lg font-bold w-12 text-center">{formData.confidenceT0}</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              {t('survey.worryT0')} (0-10)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="10"
                value={formData.worryT0}
                onChange={(e) => updateField('worryT0', parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-lg font-bold w-12 text-center">{formData.worryT0}</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              {t('survey.difficultyT0')} (0-10)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="0"
                max="10"
                value={formData.difficultyT0}
                onChange={(e) => updateField('difficultyT0', parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-lg font-bold w-12 text-center">{formData.difficultyT0}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 障碍评估 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.barrierAssessment')}</CardTitle>
          <CardDescription>{t('survey.barrierAssessmentDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">{t('survey.maxBarrierMulti')}</label>
            <div className="flex flex-wrap gap-2">
              {barrierOptions.map((option) => {
                const isSelected = formData.maxBarrierMulti.includes(option.value)
                return (
                  <button
                    key={option.value}
                    onClick={() => {
                      const newBarriers = isSelected
                        ? formData.maxBarrierMulti.filter(b => b !== option.value)
                        : [...formData.maxBarrierMulti, option.value]
                      updateField('maxBarrierMulti', newBarriers)
                    }}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      isSelected
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.maxBarrierText')}</label>
            <Input
              value={formData.maxBarrierText || ''}
              onChange={(e) => updateField('maxBarrierText', e.target.value)}
              className="bg-white border-gray-300"
              placeholder={t('common.optional')}
            />
          </div>
        </CardContent>
      </Card>

      {/* 康复资源 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.rehabResources')}</CardTitle>
          <CardDescription>{t('survey.rehabResourcesDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.weeklyVisits')}</label>
              <Input
                type="number"
                value={formData.weeklyVisits}
                onChange={(e) => updateField('weeklyVisits', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.costPerVisit')}</label>
              <Input
                type="number"
                value={formData.costPerVisit}
                onChange={(e) => updateField('costPerVisit', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
                placeholder="¥"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.insuranceRate')}</label>
              <Input
                type="number"
                value={formData.insuranceRate}
                onChange={(e) => updateField('insuranceRate', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
                placeholder="%"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.travelTime')}</label>
              <Input
                type="number"
                value={formData.travelTime}
                onChange={(e) => updateField('travelTime', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
                placeholder={t('survey.minutes')}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.transportCost')}</label>
              <Input
                type="number"
                value={formData.transportCost}
                onChange={(e) => updateField('transportCost', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
                placeholder="¥"
              />
            </div>
            <div className="flex items-center">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.needLeave}
                  onChange={(e) => updateField('needLeave', e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium text-foreground">{t('survey.needLeave')}</span>
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 保存按钮 */}
      <div className="flex justify-end gap-4">
        <Button
          onClick={handleSave}
          disabled={createMutation.isPending}
          className="bg-gradient-to-r from-blue-500 to-blue-600 text-white"
        >
          {createMutation.isPending ? t('common.saving') : t('common.save')}
        </Button>
      </div>

      {ToastComponent}
    </div>
  )
}
