import React, { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useCreateFinalSurvey, useSurveyStatus } from '@/hooks/useSurveys'
import type { FinalSurveyData } from '@/lib/surveys.api'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'

export default function FinalSurveyPage() {
  const { planId } = useParams<{ planId: string }>()
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // 选中的计划
  const [selectedPlanId, setSelectedPlanId] = React.useState<string>(planId || '')

  // 获取 Survey 状态（检查是否已填写）
  const { data: surveyStatus } = useSurveyStatus(selectedPlanId)

  // 创建突变
  const createMutation = useCreateFinalSurvey()

  // 表单状态
  const [formData, setFormData] = useState<FinalSurveyData>({
    userPlanId: '',
    vasPainT1: 0,
    improvementLevel: '',
    confidenceT1: 5,
    worryT1: 5,
    difficultyT1: 5,
    susQ1: 3,
    susQ2: 3,
    susQ3: 3,
    susQ4: 3,
    susQ5: 3,
    susQ6: 3,
    susQ7: 3,
    susQ8: 3,
    susQ9: 3,
    susQ10: 3,
    savedVisits: 0,
    savedTime: 0,
    savedMoney: 0,
    nps: 5,
  })

  // 更新表单字段
  const updateField = (field: keyof FinalSurveyData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // 处理保存
  const handleSave = async () => {
    if (!selectedPlanId) {
      showToast(t('survey.selectPlan'), 'error')
      return
    }

    // 验证必填字段
    if (!formData.vasPainT1 || !formData.improvementLevel) {
      showToast(t('survey.completeRequiredFields'), 'error')
      return
    }

    try {
      await createMutation.mutateAsync({
        ...formData,
        userPlanId: selectedPlanId,
      })
      showToast(t('survey.finalSaved'), 'success')
      navigate('/recovery-effect')
    } catch (err) {
      showToast(t('common.saveFailed'), 'error')
    }
  }

  // 如果已填写，显示提示
  if (selectedPlanId && surveyStatus?.hasFinal) {
    return (
      <div className="min-h-screen gradient-bg">
        <div className="container mx-auto px-4 pb-8 pt-safe-page">
          <div className="max-w-4xl mx-auto">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle>{t('survey.finalTitle')}</CardTitle>
              </CardHeader>
              <CardContent className="text-center py-12">
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-xl font-semibold mb-2">{t('survey.alreadyCompleted')}</h2>
                <p className="text-muted-foreground mb-6">{t('survey.finalAlreadyCompleted')}</p>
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

  // SUS 计分说明
  const susQuestions = [
    { q: 1, text: t('survey.susQ1'), reverse: false },
    { q: 2, text: t('survey.susQ2'), reverse: true },
    { q: 3, text: t('survey.susQ3'), reverse: false },
    { q: 4, text: t('survey.susQ4'), reverse: true },
    { q: 5, text: t('survey.susQ5'), reverse: false },
    { q: 6, text: t('survey.susQ6'), reverse: true },
    { q: 7, text: t('survey.susQ7'), reverse: false },
    { q: 8, text: t('survey.susQ8'), reverse: true },
    { q: 9, text: t('survey.susQ9'), reverse: false },
    { q: 10, text: t('survey.susQ10'), reverse: true },
  ]

  return (
    <div className="min-h-screen gradient-bg">
      <div className="container mx-auto px-4 pb-8 pt-safe-page">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <Button variant="outline" onClick={() => navigate('/recovery-effect')} className="mb-4">
              ← {t('common.back')}
            </Button>
            <h1 className="text-3xl font-bold text-primary mb-2">{t('survey.finalTitle')}</h1>
            <p className="text-muted-foreground">{t('survey.finalDesc')}</p>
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
                  <SelectItem value="placeholder">{t('survey.planLoading')}</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* 表单 */}
          {selectedPlanId && (
            <>
              {/* 疼痛与功能 */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.painAndFunction')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-foreground">
                      {t('survey.vasPainT1')} {i18n.language === 'zh' ? '(0-10, 0 为无痛)' : '(0–10, 0 = no pain)'}
                    </label>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={formData.vasPainT1}
                        onChange={(e) => updateField('vasPainT1', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="text-lg font-bold w-12 text-center">{formData.vasPainT1}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">
                      {t('survey.improvementLevel')} *
                    </label>
                    <Select value={formData.improvementLevel} onValueChange={(v) => updateField('improvementLevel', v)}>
                      <SelectTrigger className="bg-white border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="complete">{t('survey.improvement.complete')}</SelectItem>
                        <SelectItem value="major">{t('survey.improvement.major')}</SelectItem>
                        <SelectItem value="moderate">{t('survey.improvement.moderate')}</SelectItem>
                        <SelectItem value="slight">{t('survey.improvement.slight')}</SelectItem>
                        <SelectItem value="none">{t('survey.improvement.none')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* 心理指标 */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.psychologicalStatus')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-foreground">
                      {t('survey.confidenceT1')} (0-10)
                    </label>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={formData.confidenceT1}
                        onChange={(e) => updateField('confidenceT1', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="text-lg font-bold w-12 text-center">{formData.confidenceT1}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-foreground">
                      {t('survey.worryT1')} (0-10)
                    </label>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={formData.worryT1}
                        onChange={(e) => updateField('worryT1', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="text-lg font-bold w-12 text-center">{formData.worryT1}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-foreground">
                      {t('survey.difficultyT1')} (0-10)
                    </label>
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={formData.difficultyT1}
                        onChange={(e) => updateField('difficultyT1', parseInt(e.target.value))}
                        className="flex-1"
                      />
                      <span className="text-lg font-bold w-12 text-center">{formData.difficultyT1}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* SUS 量表 */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.susTitle')}</CardTitle>
                  <CardDescription>{t('survey.susDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {susQuestions.map((item) => (
                    <div key={item.q} className="flex items-center justify-between py-2 border-b">
                      <span className="text-sm text-foreground flex-1">{item.q}. {item.text}</span>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((score) => (
                          <button
                            key={score}
                            onClick={() => updateField(`susQ${item.q}` as keyof FinalSurveyData, score)}
                            className={`w-8 h-8 rounded-full border ${
                              formData[`susQ${item.q}` as keyof FinalSurveyData] === score
                                ? 'bg-blue-500 text-white border-blue-500'
                                : 'bg-white text-foreground border-gray-300 hover:border-blue-400'
                            }`}
                          >
                            {score}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="text-xs text-muted-foreground mt-2">
                    {i18n.language === 'zh' ? '1 = 非常不同意，5 = 非常同意' : '1 = Strongly disagree, 5 = Strongly agree'}
                  </div>
                </CardContent>
              </Card>

              {/* 成本节约 */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.costSavings')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.savedVisits')}</label>
                      <Input
                        type="number"
                        value={formData.savedVisits}
                        onChange={(e) => updateField('savedVisits', parseInt(e.target.value) || 0)}
                        className="bg-white border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.savedTime')} {i18n.language === 'zh' ? '(小时)' : '(hours)'}</label>
                      <Input
                        type="number"
                        value={formData.savedTime}
                        onChange={(e) => updateField('savedTime', parseInt(e.target.value) || 0)}
                        className="bg-white border-gray-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.savedMoney')} {i18n.language === 'zh' ? '(元)' : '(CNY)'}</label>
                      <Input
                        type="number"
                        value={formData.savedMoney}
                        onChange={(e) => updateField('savedMoney', parseInt(e.target.value) || 0)}
                        className="bg-white border-gray-300"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.withoutApp')}</label>
                    <Input
                      value={formData.withoutApp || ''}
                      onChange={(e) => updateField('withoutApp', e.target.value)}
                      placeholder={i18n.language === 'zh' ? '如果没有这个 APP，您会如何安排训练？' : 'How would you organize your training without this app?'}
                      className="bg-white border-gray-300"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* NPS */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.npsTitle')}</CardTitle>
                  <CardDescription>{t('survey.npsDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="0"
                      max="10"
                      value={formData.nps}
                      onChange={(e) => updateField('nps', parseInt(e.target.value))}
                      className="flex-1"
                    />
                    <span className="text-lg font-bold w-12 text-center">{formData.nps}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground mt-2">
                    <span>{i18n.language === 'zh' ? '0 = 绝不推荐' : '0 = Not at all likely'}</span>
                    <span>{i18n.language === 'zh' ? '10 = 极力推荐' : '10 = Extremely likely'}</span>
                  </div>
                </CardContent>
              </Card>

              {/* 开放反馈 */}
              <Card className="mb-6 bg-white border-gray-200">
                <CardHeader>
                  <CardTitle>{t('survey.openFeedback')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openBefore')}</label>
                    <textarea
                      value={formData.openBefore || ''}
                      onChange={(e) => updateField('openBefore', e.target.value)}
                      rows={2}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                      placeholder={i18n.language === 'zh' ? '使用 APP 前您的期望是什么？' : 'What did you expect before using this app?'}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openHelpful')}</label>
                    <textarea
                      value={formData.openHelpful || ''}
                      onChange={(e) => updateField('openHelpful', e.target.value)}
                      rows={2}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                      placeholder={i18n.language === 'zh' ? 'APP 中哪些功能对您最有帮助？' : 'Which features helped you most?'}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.familyObservation')}</label>
                    <textarea
                      value={formData.familyObservation || ''}
                      onChange={(e) => updateField('familyObservation', e.target.value)}
                      rows={2}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                      placeholder={i18n.language === 'zh' ? '您的家人/朋友观察到了什么变化？' : 'What changes have your family or friends noticed?'}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openSuggestion')}</label>
                    <textarea
                      value={formData.openSuggestion || ''}
                      onChange={(e) => updateField('openSuggestion', e.target.value)}
                      rows={2}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                      placeholder={i18n.language === 'zh' ? '您有什么改进建议？' : 'What improvements would you suggest?'}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openContinue')}</label>
                    <textarea
                      value={formData.openContinue || ''}
                      onChange={(e) => updateField('openContinue', e.target.value)}
                      rows={2}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-foreground"
                      placeholder={i18n.language === 'zh' ? '您希望继续使用哪些功能？' : 'Which features would you like to keep using?'}
                    />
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
