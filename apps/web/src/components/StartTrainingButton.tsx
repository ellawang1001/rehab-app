import { displayError } from '@/lib/errors'
import { useState, useCallback, lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useGenerateRehabPlan } from '@/hooks/useRehabPlans'
import { useCreateFitnessPlan } from '@/hooks/useFitnessPlans'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/hooks/useAuth'
import { getUserTimezone, toLocalDateStr } from '@/lib/timezone'

const DatePickerComponent = lazy(() =>
  import('@/components/ui/DatePicker').then((m) => ({ default: m.DatePickerComponent })),
)

// 需要选择左右侧的部位（成对关节）；颈/腰属中线，无左右
const BILATERAL_PARTS = ['KNEE', 'SHOULDER', 'ELBOW', 'WRIST', 'HIP', 'ANKLE']

interface StartTrainingButtonProps {
  template: { id: string; rehabType: 'REHAB' | 'FITNESS'; nameZh: string; nameEn: string; bodyPart?: string | null }
  className?: string
}

/** 「加入我的训练」按钮 + 手术/开始日期弹窗（康复走手术日，锻炼走开始日）。 */
export default function StartTrainingButton({ template, className }: StartTrainingButtonProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { showToast, ToastComponent } = useToast()
  const { isAuthenticated } = useAuth()
  const isRehab = template.rehabType === 'REHAB'
  const needsSide = BILATERAL_PARTS.includes((template.bodyPart || '').toUpperCase())
  const templateName = i18n.language.startsWith('zh') ? template.nameZh : template.nameEn

  const generateRehabPlan = useGenerateRehabPlan()
  const createFitnessPlan = useCreateFitnessPlan()
  const isProcessing = generateRehabPlan.isPending || createFitnessPlan.isPending

  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showSurgeryModal, setShowSurgeryModal] = useState(false)
  const [surgeryDate, setSurgeryDate] = useState('')
  const [rehabSide, setRehabSide] = useState<'left' | 'right'>('left')

  const [showStartDateModal, setShowStartDateModal] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [fitnessSide, setFitnessSide] = useState<'left' | 'right' | null>(null)

  const open = useCallback(() => {
    if (!isAuthenticated) {
      setShowLoginModal(true)
      return
    }
    if (isRehab) setShowSurgeryModal(true)
    else setShowStartDateModal(true)
  }, [isAuthenticated, isRehab])

  const handleConfirmSurgery = useCallback(async () => {
    if (!surgeryDate) {
      showToast(t('exercises.surgeryDateRequired'), 'error')
      return
    }
    const today = toLocalDateStr(new Date())
    if (surgeryDate > today) {
      showToast(t('exercises.surgeryDateFuture'), 'error')
      return
    }
    if (generateRehabPlan.isPending) return
    try {
      await generateRehabPlan.mutateAsync({
        surgeryDate,
        templateId: template.id,
        userTimezone: getUserTimezone(),
        side: needsSide ? rehabSide : undefined,
      })
      showToast(t('exercises.planAdded', { name: templateName }), 'success')
      setShowSurgeryModal(false)
      navigate('/my-plans')
    } catch (err: any) {
      const code = err.error || err.errorCode
      if (code === 'DUPLICATE_REHAB_PLAN') showToast(t('errors.rehabPlanDuplicate'), 'error')
      else if (code === 'SURGERY_DATE_TOO_EARLY') {
        const d = err.details || {}
        showToast(t('errors.surgeryDateTooEarly', { weeks: d.maxEndWeek, date: d.maxStartDate }), 'error')
      } else showToast(displayError(err.message, t('errors.generic')), 'error')
    }
  }, [surgeryDate, rehabSide, generateRehabPlan, template.id, templateName, t, showToast, navigate])

  const handleConfirmStartDate = useCallback(async () => {
    if (!startDate) {
      showToast(t('exercises.startDateRequired'), 'error')
      return
    }
    const today = toLocalDateStr(new Date())
    if (startDate < today) {
      showToast(t('exercises.startDatePast'), 'error')
      return
    }
    if (createFitnessPlan.isPending) return
    try {
      await createFitnessPlan.mutateAsync({
        startDate,
        templateId: template.id,
        userTimezone: getUserTimezone(),
        side: fitnessSide || undefined,
      })
      showToast(t('exercises.planAdded', { name: templateName }), 'success')
      setShowStartDateModal(false)
      navigate('/my-plans')
    } catch (err: any) {
      const code = err.error || err.errorCode
      if (code === 'DUPLICATE_FITNESS_PLAN') showToast(t('errors.fitnessPlanDuplicate'), 'error')
      else showToast(displayError(err.message, t('errors.generic')), 'error')
    }
  }, [startDate, fitnessSide, createFitnessPlan, template.id, templateName, t, showToast, navigate])

  const sideBtn = (active: boolean) =>
    `flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
      active
        ? 'bg-blue-500 text-white border-blue-500 shadow'
        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
    }`

  return (
    <>
      <Button
        onClick={open}
        disabled={isProcessing}
        className={`w-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md ${className || ''}`}
      >
        {isProcessing ? (
          t('exercises.processing')
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-5 w-5" />
            {i18n.language.startsWith('zh') ? '加入我的训练' : 'Add to my training'}
          </span>
        )}
      </Button>

      {/* 手术日期 - 康复 */}
      {showSurgeryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm fade-in">
          <div className="scale-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-medium text-primary">{t('exercises.surgeryDate')}</h3>
            <p className="mb-4 text-sm text-muted-foreground">{t('exercises.surgeryDateDescription')}</p>
            <Suspense fallback={<div className="flex h-32 items-center justify-center">{t('common.loading')}...</div>}>
              <DatePickerComponent
                value={surgeryDate}
                onChange={setSurgeryDate}
                maxDate={new Date()}
                minDate={new Date('1950-01-01')}
                language={i18n.language === 'zh' ? 'zh' : 'en'}
                placeholder={i18n.language === 'zh' ? '选择恢复起始日' : 'Select recovery start date'}
                className="mb-4"
              />
            </Suspense>
            {needsSide && (
              <div className="mb-4">
                <label className="mb-2 block text-sm font-medium text-primary">
                  {i18n.language === 'zh' ? '训练侧' : 'Training Side'}
                </label>
                <div className="flex gap-2">
                  <button onClick={() => setRehabSide('left')} className={sideBtn(rehabSide === 'left')}>
                    {i18n.language === 'zh' ? '左侧' : 'Left'}
                  </button>
                  <button onClick={() => setRehabSide('right')} className={sideBtn(rehabSide === 'right')}>
                    {i18n.language === 'zh' ? '右侧' : 'Right'}
                  </button>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowSurgeryModal(false)} disabled={generateRehabPlan.isPending}>
                {t('common.cancel')}
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                onClick={handleConfirmSurgery}
                disabled={generateRehabPlan.isPending}
              >
                {generateRehabPlan.isPending ? t('exercises.processing') : t('common.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 开始日期 - 锻炼 */}
      {showStartDateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm fade-in">
          <div className="scale-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-medium text-primary">{t('exercises.startDate')}</h3>
            <p className="mb-4 text-sm text-muted-foreground">{t('exercises.startDateDescription')}</p>
            <Suspense fallback={<div className="flex h-32 items-center justify-center">{t('common.loading')}...</div>}>
              <DatePickerComponent
                value={startDate}
                onChange={setStartDate}
                minDate={new Date()}
                language={i18n.language === 'zh' ? 'zh' : 'en'}
                placeholder={i18n.language === 'zh' ? '选择开始日期' : 'Select start date'}
                className="mb-4"
              />
            </Suspense>
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-primary">
                {i18n.language === 'zh' ? '训练侧（可选）' : 'Training Side (Optional)'}
              </label>
              <div className="flex gap-2">
                <button onClick={() => setFitnessSide(null)} className={sideBtn(fitnessSide === null)}>
                  {i18n.language === 'zh' ? '不指定' : 'Not Specified'}
                </button>
                <button onClick={() => setFitnessSide('left')} className={sideBtn(fitnessSide === 'left')}>
                  {i18n.language === 'zh' ? '左侧' : 'Left'}
                </button>
                <button onClick={() => setFitnessSide('right')} className={sideBtn(fitnessSide === 'right')}>
                  {i18n.language === 'zh' ? '右侧' : 'Right'}
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowStartDateModal(false)} disabled={createFitnessPlan.isPending}>
                {t('common.cancel')}
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                onClick={handleConfirmStartDate}
                disabled={createFitnessPlan.isPending}
              >
                {createFitnessPlan.isPending ? t('exercises.processing') : t('common.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 未登录提醒 */}
      {showLoginModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm fade-in"
          onClick={() => setShowLoginModal(false)}
        >
          <div
            className="scale-in w-full max-w-xs rounded-2xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="mb-1 text-lg font-semibold text-[#34322E]">
              {i18n.language.startsWith('zh') ? '请先登录' : 'Please log in'}
            </p>
            <p className="mb-5 text-sm text-gray-500">
              {i18n.language.startsWith('zh')
                ? '登录后才能把计划加入「我的训练」'
                : 'Log in to add this plan to your training.'}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowLoginModal(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white"
                onClick={() => navigate('/profile')}
              >
                {i18n.language.startsWith('zh') ? '去登录' : 'Log in'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {ToastComponent}
    </>
  )
}
