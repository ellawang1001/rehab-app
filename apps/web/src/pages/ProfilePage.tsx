import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useUserProfile } from '@/hooks/useUserProfile'
import { useAuth } from '@/hooks/useAuth'
import { DetailPageSkeleton } from '@/components/skeletons'
import { getAuthToken, decodeTokenInfo } from '@/lib/api'

export default function ProfilePage() {
  const { t } = useTranslation()
  const { logout } = useAuth()

  // React Query hooks
  const { data: user, isLoading: userLoading } = useUserProfile()

  // 从 token 解码用户信息（用于 loading 状态下显示，避免空白）
  const token = getAuthToken()
  const tokenInfo = token ? decodeTokenInfo(token) : null

  // 使用 token 信息作为 fallback
  const displayUser = user || {
    id: tokenInfo?.userId || '',
    email: tokenInfo?.email || '',
    name: tokenInfo?.name,
    role: (tokenInfo?.role as 'ADMIN' | 'USER') || 'USER',
  }

  const isLoading = userLoading

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                <p className="text-sm text-muted-foreground">{t('profile.title')}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <DetailPageSkeleton />
        </main>
      </div>
    )
  }

  // 无 token 或 API 请求失败时，显示登录提示
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('auth.loginRequired')}</CardTitle>
            <CardDescription className="text-muted-foreground">{t('myPlans.loginRequiredDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 flex-wrap">
              <a href="/login">
                <Button>{t('common.login')}</Button>
              </a>
              <a href="/register">
                <Button variant="outline">{t('common.register')}</Button>
              </a>
              <a href="/dashboard">
                <Button variant="ghost">{t('common.backToHome')}</Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleLogout = () => {
    logout()
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b">
        <div className="container mx-auto px-4 py-4">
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
              <div>
                <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                <p className="text-sm text-muted-foreground">{t('profile.title')}</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <a href={displayUser.role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'}>
                <Button variant="outline">
                  {t('common.backToHome')}
                </Button>
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto fade-in">
          {/* 用户信息卡片 */}
          <Card className="mb-6 bg-gradient-to-br from-purple-500 to-indigo-500 border-0 text-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">{displayUser.name || t('common.nickname')}</CardTitle>
                  <CardDescription className="text-purple-100">{displayUser.email}</CardDescription>
                </div>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-white/20 text-white">
                  {displayUser.role === 'ADMIN' ? 'Admin' : 'User'}
                </span>
              </div>
            </CardHeader>
          </Card>

          {/* 退出登录 */}
          <Card className="mt-6 border-red-200 bg-white border-gray-200 slide-up">
            <CardHeader>
              <CardTitle className="text-red-500">{t('profile.dangerZone')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('common.logout')}</p>
                  <p className="text-sm text-muted-foreground">{t('common.logout')}</p>
                </div>
                <Button variant="destructive" onClick={handleLogout}>
                  {t('common.logout')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
