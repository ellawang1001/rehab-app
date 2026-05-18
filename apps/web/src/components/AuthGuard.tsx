import { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { LoadingPage } from '@/components/ui/Loading'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Link } from 'react-router-dom'

interface AuthGuardProps {
  children: ReactNode
  requireAdmin?: boolean
}

export function AuthGuard({ children, requireAdmin = false }: AuthGuardProps) {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const { i18n } = useTranslation()
  const zh = i18n.language === 'zh'

  // 认证加载中显示全局 loading
  if (authLoading) {
    return <LoadingPage text={zh ? '验证用户...' : 'Verifying...'} />
  }

  // 未登录显示登录提示
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{zh ? '请先登录' : 'Please sign in'}</CardTitle>
            <CardDescription>
              {zh ? '您需要登录才能访问此页面' : 'You need to sign in to access this page'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login" className="text-blue-600 hover:underline">
              {zh ? '登录后重试' : 'Sign in and try again'}
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 需要管理员权限但用户不是管理员
  if (requireAdmin && user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{zh ? '权限不足' : 'Access denied'}</CardTitle>
            <CardDescription>
              {zh ? '您需要管理员权限才能访问此页面' : 'You need administrator privileges to access this page'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/dashboard" className="text-blue-600 hover:underline">
              {zh ? '返回首页' : 'Back to home'}
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
