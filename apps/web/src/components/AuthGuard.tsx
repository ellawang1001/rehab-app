import { ReactNode } from 'react'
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

  // 认证加载中显示全局 loading
  if (authLoading) {
    return <LoadingPage text="验证用户..." />
  }

  // 未登录显示登录提示
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>请先登录</CardTitle>
            <CardDescription>
              您需要登录才能访问此页面
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login" className="text-blue-600 hover:underline">
              登录后重试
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
            <CardTitle>权限不足</CardTitle>
            <CardDescription>
              您需要管理员权限才能访问此页面
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/dashboard" className="text-blue-600 hover:underline">
              返回首页
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
