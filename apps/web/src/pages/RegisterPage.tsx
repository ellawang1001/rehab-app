import { useState, FormEvent, useMemo, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { register as registerApi } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card'

// 常量定义 - 移到组件外部，避免每次渲染重新创建
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const VALIDATION_MESSAGES = {
  emailRequired: { en: 'Email is required', zh: '邮箱是必填项' },
  invalidEmail: { en: 'Please enter a valid email address', zh: '请输入有效的邮箱地址' },
  passwordRequired: { en: 'Password is required', zh: '密码是必填项' },
  nameRequired: { en: 'Name is required', zh: '姓名是必填项' },
  confirmPasswordRequired: { en: 'Please confirm your password', zh: '请确认密码' }
} as const

export default function RegisterPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 受控组件表单状态
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  // 使用 useMemo 缓存验证消息函数
  const getValidationMessage = useMemo(() => {
    return (key: keyof typeof VALIDATION_MESSAGES) => {
      const lang = i18n.language.startsWith('en') ? 'en' : 'zh'
      return VALIDATION_MESSAGES[key]?.[lang] || VALIDATION_MESSAGES[key]?.zh || ''
    }
  }, [i18n.language])

  // 使用 useCallback 缓存邮箱验证函数
  const validateEmail = useCallback((email: string): boolean => {
    return EMAIL_REGEX.test(email)
  }, [])

  // 处理输入变化
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // 清除错误状态
    if (error) setError(null)
  }, [error])

  // 处理表单提交
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const { name, email, password, confirmPassword } = formData

    // 验证必填字段
    if (!name) {
      setError(getValidationMessage('nameRequired'))
      return
    }

    if (!email) {
      setError(getValidationMessage('emailRequired'))
      return
    }

    // 验证邮箱格式
    if (!validateEmail(email)) {
      setError(getValidationMessage('invalidEmail'))
      return
    }

    if (!password) {
      setError(getValidationMessage('passwordRequired'))
      return
    }

    if (password.length < 5) {
      setError(t('auth.passwordLength'))
      return
    }

    if (!confirmPassword) {
      setError(getValidationMessage('confirmPasswordRequired'))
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
      const { user, token } = await registerApi({ email, password, name: name || undefined, language: languagePreference })

      // 设置 token
      localStorage.setItem('auth_token', token)

      // 确保 localStorage 写入完成（移动端兼容）
      // 移动浏览器 localStorage 写入可能有延迟
      await new Promise(resolve => setTimeout(resolve, 50))

      // 验证 token 已成功写入
      const verifyToken = localStorage.getItem('auth_token')
      if (verifyToken !== token) {
        throw new Error(i18n.language === 'zh' ? 'Token 写入失败，请重试' : 'Failed to save token, please try again')
      }

      // 直接跳转到 dashboard，避免经过 LandingPage 的额外重定向
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : (i18n.language === 'zh' ? '注册失败' : 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  const displayError = error

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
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
              <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Register Card */}
      <main className="container mx-auto px-4 py-12">
        <Card className="w-full max-w-md mx-auto bg-white border-gray-200 shadow-lg">
          <CardHeader className="space-y-1 pb-4">
            <div className="text-center mb-2">
              <CardTitle className="text-2xl font-bold text-primary">{t('common.register')}</CardTitle>
              <CardDescription className="text-muted-foreground">
                {t('auth.registerSubtitle')}
              </CardDescription>
            </div>
          </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {displayError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg animate-in fade-in slide-in-from-top-2 duration-200">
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
                value={formData.name}
                onChange={handleChange}
                disabled={loading}
                className="bg-white"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-gray-700">
                {t('common.email')}
              </label>
              <Input
                id="email"
                name="email"
                type="text"
                placeholder="your@email.com"
                value={formData.email}
                onChange={handleChange}
                disabled={loading}
                className="bg-white"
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
                value={formData.password}
                onChange={handleChange}
                disabled={loading}
                className="bg-white"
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
                value={formData.confirmPassword}
                onChange={handleChange}
                disabled={loading}
                className="bg-white"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 pt-4">
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md"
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
            <p className="text-sm text-center text-muted-foreground">
              {t('auth.hasAccount')}{' '}
              <Link to="/login" className="text-purple-600 hover:text-purple-700 font-medium hover:underline">
                {t('auth.loginNow')}
              </Link>
            </p>
          </CardFooter>
        </form>
        </Card>
      </main>
    </div>
  )
}
