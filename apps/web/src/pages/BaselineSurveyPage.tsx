import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useCreateBaselineSurvey, useSurveyStatus } from '@/hooks/useSurveys'
import type { BaselineSurveyData } from '@/lib/surveys.api'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'

export default function BaselineSurveyPage() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // 选中的计划
  const [selectedPlanId, setSelectedPlanId] = React.useState<string>(planId || '')

  // 获取 Survey 状态（检查是否已填写）
  const { data: surveyStatus } = useSurveyStatus(selectedPlanId)

  // 创建突变
  const createMutation = useCreateBaselineSurvey()

  // 表单状态
  const [formData, setFormData] = useState<BaselineSurveyData>({
    userPlanId: '',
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

  // 更新表单字段
  const updateField = (field: keyof BaselineSurveyData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // 处理保存
  const handleSave = async () => {
    if (!selectedPlanId) {
      showToast(t('survey.selectPlan'), 'error')
      return
    }

    // 验证必填字段
    if (!formData.age || !formData.gender || !formData.surgeryType || !formData.surgeryDate) {
      showToast(t('survey.completeRequiredFields'), 'error')
      return
    }

    try {
      await createMutation.mutateAsync({
        ...formData,
        userPlanId: selectedPlanId,
      })
      showToast(t('survey.baselineSaved'), 'success')
      navigate('/recovery-effect')
    } catch (err) {
      showToast(t('common.saveFailed'), 'error')
    }
  }

  // 如果已填写，显示提示
  if (selectedPlanId && surveyStatus?.hasBaseline) {
    return (
      <div className="min-h-screen gradient-bg">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle>{t('survey.baselineTitle')}</CardTitle>
              </CardHeader>
              <CardContent className="text-center py-12">
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-xl font-semibold mb-2">{t('survey.alreadyCompleted')}</h2>
                <p className="text-muted-foreground mb-6">{t('survey.baselineAlreadyCompleted')}</p>
                <Button onClick={() => navigate('/recovery-effect')}>
                  {t('common.back')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button variant="outline" onClick={() => navigate('/recovery-effect')} className="mb-4">
              ← {t('common.back')}
            </Button>
            <h1 className="text-3xl font-bold text-primary mb-2">{t('survey.baselineTitle')}</h1>
            <p className="text-muted-foreground">{t('survey.baselineDesc')}</p>
          </div>

          {/* 计划选择器 */}
          <Card className="mb-6 bg-white border-gray-200">
            <CardHeader>
              <CardTitle>{t('survey.selectPlan')}</CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedPlanId} onValueChange={(value) => {
                setSelectedPlanId(value)
                setFormData(prev => ({ ...prev, userPlanId: value }))
              }}>
                <SelectTrigger className="bg-white border-gray-300">
                  <SelectValue placeholder={t('survey.selectPlan')} />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {/* TODO: 从 API 获取用户计划列表 */}
                  <SelectItem value="placeholder">{t('survey.planLoading')}</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* 表单 */}
          {selectedPlanId && (
            <>
              {/* 基本信息 */}
              <Card className="mb-6 bg-white border-gray-200">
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
                      <Select value={formData.gender} onValueChange={(v) => updateField('gender', v)}>
                        <SelectTrigger className="bg-white border-gray-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                          <SelectItem value="male">{t('survey.male')}</SelectItem>
                          <SelectItem value="female">{t('survey.female')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.surgeryType')} *</label>
                      <Input
                        value={formData.surgeryType}
                        onChange={(e) => updateField('surgeryType', e.target.value)}
                        className="bg-white border-gray-300"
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
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.contact')}</label>
                      <Input
                        value={formData.contact || ''}
                        onChange={(e) => updateField('contact', e.target.value)}
                        className="bg-white border-gray-300"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 心理评估 */}
              <Card className="mb-6 bg-white border-gray-200">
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
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.barrierAssessment')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.maxBarrierMulti')}</label>
                    <Input
                      value={formData.maxBarrierMulti.join(',')}
                      onChange={(e) => updateField('maxBarrierMulti', e.target.value.split(',').filter(Boolean))}
                      placeholder="用逗号分隔多个障碍"
                      className="bg-white border-gray-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.maxBarrierText')}</label>
                    <textarea
                      value={formData.maxBarrierText || ''}
                      onChange={(e) => updateField('maxBarrierText', e.target.value)}
                      rows={3}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* 康复资源 */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.rehabResources')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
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
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.insuranceRate')} (%)</label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={formData.insuranceRate}
                        onChange={(e) => updateField('insuranceRate', parseInt(e.target.value) || 0)}
                        className="bg-white border-gray-300"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.travelTime')} (分钟)</label>
                      <Input
                        type="number"
                        value={formData.travelTime}
                        onChange={(e) => updateField('travelTime', parseInt(e.target.value) || 0)}
                        className="bg-white border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.transportCost')}</label>
                      <Input
                        type="number"
                        value={formData.transportCost}
                        onChange={(e) => updateField('transportCost', parseInt(e.target.value) || 0)}
                        className="bg-white border-gray-300"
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
                        <span className="text-sm text-foreground">{t('survey.needLeave')}</span>
                      </label>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 保存按钮 */}
              <div className="flex justify-end gap-4">
                <Button variant="outline" onClick={() => navigate('/recovery-effect')}>
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={createMutation.isPending}
                  className="bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                >
                  {createMutation.isPending ? t('common.saving') : t('common.save')}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
      {ToastComponent}
    </div>
  )
}
