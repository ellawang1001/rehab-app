import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useCreateFinalSurvey, useSurveyStatus, useSurveyDetails } from '@/hooks/useSurveys'
import type { FinalSurveyData, FinalSurvey } from '@/lib/surveys.api'

interface FinalSurveyContentProps {
  planId: string
}

export default function FinalSurveyContent({ planId }: FinalSurveyContentProps) {
  const { t } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // 获取 Survey 状态（检查是否已填写）
  const { data: surveyStatus } = useSurveyStatus(planId)
  // 获取 Survey 详情（用于展示已填写的数据）
  const { data: surveyDetails } = useSurveyDetails(planId)

  // 创建突变
  const createMutation = useCreateFinalSurvey()

  // 表单状态
  const [formData, setFormData] = useState<FinalSurveyData>({
    userPlanId: planId,
    vasPainT1: 0,
    improvementLevel: '',
    confidenceT1: 5,
    worryT1: 5,
    difficultyT1: 5,
    confidenceChange: '',
    worryChange: '',
    susQ1: 0,
    susQ2: 0,
    susQ3: 0,
    susQ4: 0,
    susQ5: 0,
    susQ6: 0,
    susQ7: 0,
    susQ8: 0,
    susQ9: 0,
    susQ10: 0,
    // 以下字段使用默认值 0
    savedVisits: 0,
    savedTime: 0,
    savedMoney: 0,
    withoutApp: '',
    nps: 0,
    openBefore: '',
    openHelpful: '',
    familyObservation: '',
    openSuggestion: '',
    openContinue: '',
  })

  // 更新表单字段
  const updateField = (field: keyof FinalSurveyData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  // SUS 问题列表
  const susQuestions = [
    { key: 'susQ1', text: t('survey.susQ1'), reverse: false },
    { key: 'susQ2', text: t('survey.susQ2'), reverse: true },
    { key: 'susQ3', text: t('survey.susQ3'), reverse: false },
    { key: 'susQ4', text: t('survey.susQ4'), reverse: true },
    { key: 'susQ5', text: t('survey.susQ5'), reverse: false },
    { key: 'susQ6', text: t('survey.susQ6'), reverse: true },
    { key: 'susQ7', text: t('survey.susQ7'), reverse: false },
    { key: 'susQ8', text: t('survey.susQ8'), reverse: true },
    { key: 'susQ9', text: t('survey.susQ9'), reverse: false },
    { key: 'susQ10', text: t('survey.susQ10'), reverse: true },
  ]

  // 处理保存
  const handleSave = async () => {
    if (!planId) {
      showToast(t('survey.selectPlan'), 'error')
      return
    }

    // 验证必填字段
    if (!formData.improvementLevel) {
      showToast(t('survey.completeRequiredFields'), 'error')
      return
    }

    try {
      await createMutation.mutateAsync({
        ...formData,
        userPlanId: planId,
      })
      showToast(t('survey.finalSaved'), 'success')
    } catch (err) {
      showToast(t('common.saveFailed'), 'error')
    }
  }

  // 如果已填写，显示调研数据
  if (surveyStatus?.hasFinal && surveyDetails?.finalSurvey) {
    const data = surveyDetails.finalSurvey
    return (
      <div className="space-y-4">
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">✅</span>
              {t('survey.alreadyCompleted')}
            </CardTitle>
            <CardDescription>{t('survey.finalAlreadyCompleted')}</CardDescription>
          </CardHeader>
        </Card>

        {/* 疼痛 VAS 评分 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.painAssessment')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.vasPainT1')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${data.vasPainT1 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.vasPainT1}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{t('survey.noPain')}</span>
                <span>{t('survey.worstPain')}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.improvementLevel')}</label>
              <p className="text-foreground">{t(`survey.improvement.${data.improvementLevel.toLowerCase()}`) || data.improvementLevel}</p>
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
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.confidenceT1')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${data.confidenceT1 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.confidenceT1}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.worryT1')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-yellow-500 h-2 rounded-full" style={{ width: `${data.worryT1 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.worryT1}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.difficultyT1')}</label>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${data.difficultyT1 * 10}%` }} />
                </div>
                <span className="text-lg font-bold w-12 text-center">{data.difficultyT1}</span>
              </div>
            </div>
            {data.confidenceChange && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.confidenceChange')}</label>
                <p className="text-foreground">{data.confidenceChange}</p>
              </div>
            )}
            {data.worryChange && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.worryChange')}</label>
                <p className="text-foreground">{data.worryChange}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SUS 系统可用性量表 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.susTitle')}</CardTitle>
            <CardDescription>{t('survey.susDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {susQuestions.map((q, index) => {
              const score = data[q.key as keyof FinalSurvey as keyof typeof data] as number
              return (
                <div key={q.key} className="flex justify-between items-center py-2 border-b last:border-0">
                  <span className="text-sm text-foreground flex-1">{index + 1}. {q.text}</span>
                  <div className="flex items-center gap-4">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <div
                          key={s}
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                            s === score ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {s}
                        </div>
                      ))}
                    </div>
                    <span className="text-sm font-medium w-20 text-right">
                      {score > 0 ? `${score}/5` : '-'}
                    </span>
                  </div>
                </div>
              )
            })}
            <div className="flex justify-between items-center pt-2 border-t">
              <span className="text-sm font-medium text-muted-foreground">SUS Total (0-100)</span>
              <span className="text-xl font-bold text-blue-600">{data.susTotal?.toFixed(1) || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>

        {/* 成本节约 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.costSavings')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.savedVisits')}</label>
                <p className="text-foreground">{data.savedVisits}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.savedTime')}</label>
                <p className="text-foreground">{data.savedTime} {t('survey.hours')}</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.savedMoney')}</label>
                <p className="text-foreground">¥{data.savedMoney}</p>
              </div>
            </div>
            {data.withoutApp && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.withoutApp')}</label>
                <p className="text-foreground">{data.withoutApp}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 净推荐值 NPS */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.npsTitle')}</CardTitle>
            <CardDescription>{t('survey.npsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ width: `${(data.nps / 10) * 100}%` }} />
              </div>
              <span className="text-lg font-bold w-12 text-center">{data.nps}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-2">
              <span>0 - {t('survey.notLikely')}</span>
              <span>10 - {t('survey.veryLikely')}</span>
            </div>
          </CardContent>
        </Card>

        {/* 开放反馈 */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('survey.openFeedback')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.openBefore && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.openBefore')}</label>
                <p className="text-foreground">{data.openBefore}</p>
              </div>
            )}
            {data.openHelpful && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.openHelpful')}</label>
                <p className="text-foreground">{data.openHelpful}</p>
              </div>
            )}
            {data.familyObservation && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.familyObservation')}</label>
                <p className="text-foreground">{data.familyObservation}</p>
              </div>
            )}
            {data.openSuggestion && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.openSuggestion')}</label>
                <p className="text-foreground">{data.openSuggestion}</p>
              </div>
            )}
            {data.openContinue && (
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">{t('survey.openContinue')}</label>
                <p className="text-foreground">{data.openContinue}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 疼痛 VAS 评分 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.painAssessment')}</CardTitle>
          <CardDescription>{t('survey.painAssessmentDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              {t('survey.vasPainT1')} (0-10)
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
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{t('survey.noPain')}</span>
              <span>{t('survey.worstPain')}</span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.improvementLevel')} *</label>
            <select
              value={formData.improvementLevel}
              onChange={(e) => updateField('improvementLevel', e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('survey.select')}</option>
              <option value="COMPLETE">{t('survey.improvement.complete')}</option>
              <option value="SIGNIFICANT">{t('survey.improvement.significant')}</option>
              <option value="MODERATE">{t('survey.improvement.moderate')}</option>
              <option value="SLIGHT">{t('survey.improvement.slight')}</option>
              <option value="NONE">{t('survey.improvement.none')}</option>
            </select>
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
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.confidenceChange')}</label>
            <Input
              value={formData.confidenceChange || ''}
              onChange={(e) => updateField('confidenceChange', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.worryChange')}</label>
            <Input
              value={formData.worryChange || ''}
              onChange={(e) => updateField('worryChange', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
        </CardContent>
      </Card>

      {/* SUS 系统可用性量表 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.susTitle')}</CardTitle>
          <CardDescription>{t('survey.susDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {susQuestions.map((q) => (
            <div key={q.key}>
              <label className="block text-sm font-medium mb-2 text-foreground">
                {q.text}
              </label>
              <div className="flex items-center gap-2">
                {[0, 1, 2, 3, 4].map((score) => (
                  <label key={score} className="flex-1 text-center">
                    <input
                      type="radio"
                      name={q.key}
                      value={score + 1}
                      checked={formData[q.key as keyof typeof formData] === score + 1}
                      onChange={(e) => updateField(q.key as keyof FinalSurveyData, parseInt(e.target.value))}
                      className="mx-auto mb-1"
                    />
                    <span className="text-xs text-muted-foreground">{score + 1}</span>
                  </label>
                ))}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{t('survey.strongDisagree')}</span>
                <span>{t('survey.strongAgree')}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 成本节约 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.costSavings')}</CardTitle>
          <CardDescription>{t('survey.costSavingsDesc')}</CardDescription>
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
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.savedTime')}</label>
              <Input
                type="number"
                value={formData.savedTime}
                onChange={(e) => updateField('savedTime', parseInt(e.target.value) || 0)}
                className="bg-white border-gray-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.savedMoney')}</label>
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
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
        </CardContent>
      </Card>

      {/* 净推荐值 NPS */}
      <Card className="bg-white border-gray-200">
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
            <span>0 - {t('survey.notLikely')}</span>
            <span>10 - {t('survey.veryLikely')}</span>
          </div>
        </CardContent>
      </Card>

      {/* 开放反馈 */}
      <Card className="bg-white border-gray-200">
        <CardHeader>
          <CardTitle>{t('survey.openFeedback')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openBefore')}</label>
            <Input
              value={formData.openBefore || ''}
              onChange={(e) => updateField('openBefore', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openHelpful')}</label>
            <Input
              value={formData.openHelpful || ''}
              onChange={(e) => updateField('openHelpful', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.familyObservation')}</label>
            <Input
              value={formData.familyObservation || ''}
              onChange={(e) => updateField('familyObservation', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openSuggestion')}</label>
            <Input
              value={formData.openSuggestion || ''}
              onChange={(e) => updateField('openSuggestion', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground">{t('survey.openContinue')}</label>
            <Input
              value={formData.openContinue || ''}
              onChange={(e) => updateField('openContinue', e.target.value)}
              placeholder={t('survey.optional')}
              className="bg-white border-gray-300"
            />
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
