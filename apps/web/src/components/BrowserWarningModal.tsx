import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from './ui/Card'
import { Button } from './ui/Button'
import { useTranslation } from 'react-i18next'
import { ENGLISH_ONLY } from '@/lib/language-policy'
import { displayError } from '@/lib/errors'
import type { CheckResult } from '@/lib/browserCheck'

interface BrowserWarningModalProps {
  failures: CheckResult[]
  onRetry: () => void
}

export function BrowserWarningModal({ failures, onRetry }: BrowserWarningModalProps) {
  const { t, i18n } = useTranslation()

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <Card className="max-w-md w-full bg-white">
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="text-4xl">⚠️</span>
            <div>
              <CardTitle>{t('browserCheck.warningTitle')}</CardTitle>
              <CardDescription>
                {t('browserCheck.warningDescription')}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 显示具体问题 */}
          {failures.map((failure) => (
            <div
              key={failure.name}
              className="p-4 bg-red-50 border border-red-200 rounded-lg"
            >
              <div className="flex items-start gap-2">
                <span className="text-red-600 text-lg">❌</span>
                <div>
                  <p className="font-medium text-red-800">
                    {failure.name === 'localStorage'
                      ? (ENGLISH_ONLY ? 'Browser storage unavailable' : 'Safari 隐私模式检测到')
                      : failure.name === 'cookie'
                      ? (ENGLISH_ONLY ? 'Cookies unavailable' : 'Cookie 不可用')
                      : failure.name}
                  </p>
                  <p className="text-sm text-red-600 mt-1">
                    {displayError(failure.message, 'Please check your browser privacy and storage settings.')}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {/* 建议操作 */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="font-medium text-blue-800 mb-3 flex items-center gap-2">
              <span>💡</span>
              {t('browserCheck.recommendations.title')}
            </p>
            <ul className="space-y-2 text-sm text-blue-700">
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>{t('browserCheck.recommendations.safari_private')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>{t('browserCheck.recommendations.safari_settings')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-500 mt-0.5">•</span>
                <span>{t('browserCheck.recommendations.use_other_browser')}</span>
              </li>
            </ul>
          </div>

          {/* 提示文字 */}
          <p className="text-xs text-gray-500 text-center">
            {i18n.language === 'zh'
              ? '修改设置后点击下方按钮重新检测'
              : 'Click the button below to recheck after changing settings'}
          </p>
        </CardContent>
        <CardFooter>
          <Button
            onClick={onRetry}
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white"
          >
            {t('browserCheck.buttons.retry')}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
