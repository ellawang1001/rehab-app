import { useState, FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { register as registerApi } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card'

export default function RegisterPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const confirmPassword = formData.get('confirmPassword') as string
    const name = formData.get('name') as string

    // 验证
    if (!email || !password || !name) {
      setError(t('auth.emailAndPasswordRequired'))
      return
    }

    if (password.length < 5) {
      setError(t('auth.passwordLength'))
      return
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordsMismatch'))
      return
    }

    setLoading(true)
    try {
      // 根据当前 i18n 语言设置用户偏好
      const languagePreference = i18n.language === 'en' ? 'EN' : 'ZH'
      await registerApi({ email, password, name: name || undefined, language: languagePreference })
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败')
    } finally {
      setLoading(false)
    }
  }

  const displayError = error

  // 获取验证消息 - 根据当前语言返回
  const getValidationMessage = (key: string) => {
    const lang = i18n.language
    const messages: Record<string, Record<string, string>> = {
      emailAndPasswordRequired: {
        en: 'Email and name are required',
        zh: '邮箱和姓名是必填项'
      },
      invalidEmailFormat: {
        en: 'Please enter a valid email address',
        zh: '请输入有效的邮箱地址'
      },
      nameRequired: {
        en: 'Name is required',
        zh: '姓名是必填项'
      }
    }
    return messages[key]?.[lang] || messages[key]?.zh || ''
  }

  return (
    <div className="min-h-screen flex items-center justify-center gradient-bg px-4 py-12">
      <Card className="w-full max-w-md bg-white/90 backdrop-blur shadow-xl slide-up">
        <CardHeader className="space-y-1 pb-4">
          <div className="text-center mb-2 relative">
            <svg
              className="h-16 w-16 mx-auto mb-2"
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
            <CardTitle className="text-3xl font-bold text-primary">{t('app.name')}</CardTitle>
            <CardDescription className="text-base">
              {t('auth.registerSubtitle')}
            </CardDescription>
          </div>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {displayError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg animate-pulse">
                {displayError}
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-gray-700">
                {t('common.nickname')}
              </label>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder={t('common.nickname')}
                disabled={loading}
                required
                onInvalid={(e) => {
                  e.currentTarget.setCustomValidity(getValidationMessage('nameRequired'))
                }}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity('')
                }}
                className="bg-white/80"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-gray-700">
                {t('common.email')}
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="your@email.com"
                disabled={loading}
                required
                onInvalid={(e) => {
                  if (!e.currentTarget.value) {
                    e.currentTarget.setCustomValidity(getValidationMessage('emailAndPasswordRequired'))
                  } else {
                    e.currentTarget.setCustomValidity(getValidationMessage('invalidEmailFormat'))
                  }
                }}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity('')
                }}
                className="bg-white/80"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-gray-700">
                {t('common.password')}
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder={t('auth.passwordPlaceholder')}
                disabled={loading}
                required
                onInvalid={(e) => {
                  e.currentTarget.setCustomValidity(getValidationMessage('emailAndPasswordRequired'))
                }}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity('')
                }}
                className="bg-white/80"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
                {t('auth.confirmPassword')}
              </label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder={t('auth.confirmPasswordPlaceholder')}
                disabled={loading}
                required
                onInvalid={(e) => {
                  e.currentTarget.setCustomValidity(getValidationMessage('emailAndPasswordRequired'))
                }}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity('')
                }}
                className="bg-white/80"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 pt-4">
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin">⏳</span> {t('common.registering')}
                </span>
              ) : (
                t('common.register')
              )}
            </Button>
            <p className="text-sm text-center text-gray-600">
              {t('auth.hasAccount')}{' '}
              <Link to="/login" className="text-purple-600 hover:text-purple-700 font-medium hover:underline">
                {t('auth.loginNow')}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
