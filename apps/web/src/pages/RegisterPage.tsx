import { displayError } from '@/lib/errors'
import { useState, FormEvent, useMemo, useCallback, useEffect } from 'react'
import { Logo } from '@/components/ui/Logo'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ENGLISH_ONLY } from '@/lib/language-policy'
import { useAuth } from '../hooks/useAuth'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const VALIDATION_MESSAGES = {
  emailRequired: { en: 'Email is required', zh: '邮箱是必填项' },
  invalidEmail: { en: 'Please enter a valid email address', zh: '请输入有效的邮箱地址' },
  passwordRequired: { en: 'Password is required', zh: '密码是必填项' },
  nameRequired: { en: 'Name is required', zh: '姓名是必填项' },
  confirmPasswordRequired: { en: 'Please confirm your password', zh: '请确认密码' },
} as const

const INPUT_CLASS =
  'w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400'

export default function RegisterPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { register, user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' })

  // 注册成功后 useAuth 会写入登录态，监听 user 完成跳转（与登录一致）
  useEffect(() => {
    if (user) {
      navigate(user.role === 'ADMIN' ? '/admin/dashboard' : '/library', { replace: true })
    }
  }, [user, navigate])

  const getValidationMessage = useMemo(() => {
    return (key: keyof typeof VALIDATION_MESSAGES) => {
      const lang = i18n.language.startsWith('en') ? 'en' : 'zh'
      return VALIDATION_MESSAGES[key]?.[lang] || VALIDATION_MESSAGES[key]?.zh || ''
    }
  }, [i18n.language])

  const validateEmail = useCallback((email: string): boolean => EMAIL_REGEX.test(email), [])

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target
      setFormData((prev) => ({ ...prev, [name]: value }))
      if (error) setError(null)
    },
    [error],
  )

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    const { name, email, password, confirmPassword } = formData

    if (!name) return setError(getValidationMessage('nameRequired'))
    if (!email) return setError(getValidationMessage('emailRequired'))
    if (!validateEmail(email)) return setError(getValidationMessage('invalidEmail'))
    if (!password) return setError(getValidationMessage('passwordRequired'))
    if (password.length < 5) return setError(t('auth.passwordLength'))
    if (!confirmPassword) return setError(getValidationMessage('confirmPasswordRequired'))
    if (password !== confirmPassword) return setError(t('auth.passwordsMismatch'))

    setLoading(true)
    try {
      const languagePreference = ENGLISH_ONLY || i18n.language === 'en' ? 'EN' : 'ZH'
      // 走 useAuth().register：写 token + 更新登录态（authUser/state），跳转由上面的 effect 处理
      await register({ email, password, name: name || undefined, language: languagePreference })
    } catch (err) {
      setError(err instanceof Error ? displayError(err.message) : i18n.language === 'zh' ? '注册失败' : 'Registration failed')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F3] px-4">
      <div className="flex flex-1 flex-col items-center justify-center py-10">
        <div className="mb-6 flex flex-col items-center gap-2">
          <Logo className="h-12 w-12" />
          <span className="text-lg font-bold text-[#34322E]">{t('app.name')}</span>
        </div>

        <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-soft">
          <h1 className="mb-1 text-2xl font-bold text-[#34322E]">{t('common.register')}</h1>
          <p className="mb-5 text-sm text-gray-500">{t('auth.registerSubtitle')}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>
            )}
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('common.nickname')}
              </label>
              <input id="name" name="name" type="text" placeholder={t('common.nickname')} value={formData.name} onChange={handleChange} disabled={loading} className={INPUT_CLASS} />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('common.email')}
              </label>
              <input id="email" name="email" type="text" placeholder="your@email.com" value={formData.email} onChange={handleChange} disabled={loading} className={INPUT_CLASS} />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('common.password')}
              </label>
              <input id="password" name="password" type="password" placeholder={t('auth.passwordPlaceholder')} value={formData.password} onChange={handleChange} disabled={loading} className={INPUT_CLASS} />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('auth.confirmPassword')}
              </label>
              <input id="confirmPassword" name="confirmPassword" type="password" placeholder={t('auth.confirmPasswordPlaceholder')} value={formData.confirmPassword} onChange={handleChange} disabled={loading} className={INPUT_CLASS} />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-60"
            >
              {loading ? t('common.registering') : t('common.register')}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            {t('auth.hasAccount')}{' '}
            <Link to="/login" className="font-semibold text-blue-600">
              {t('auth.loginNow')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
