import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { useTranslation } from 'react-i18next'
import { logout } from '@/lib/api'

export default function AdminDashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const { t } = useTranslation()
  const navigate = useNavigate()

  // 认证加载中显示全局 loading
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-lg">{t('common.loading')}</div></div>
  }

  // 检查管理员权限 - 直接从 localStorage 解码 token 获取 role，避免 useAuth 异步加载问题
  const token = localStorage.getItem('auth_token')
  let isAdmin = false
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      isAdmin = payload.role === 'ADMIN'
    } catch (e) {
      // ignore
    }
  }

  if (!isAuthenticated || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t('admin.accessDenied')}</CardTitle>
            <CardDescription>
              {t('admin.adminOnly')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login" className="text-blue-600 hover:underline">
              {t('admin.loginAndRetry')}
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleLogout = () => {
    logout()
    // 使用 window.location 避免组件重新渲染导致权限检查拦截
    window.location.href = '/login'
  }

  const features = [
    {
      icon: '📋',
      title: '训练计划模板管理',
      link: '/admin/rehab-templates',
      action: '管理模板',
    },
    {
      icon: '🏃',
      title: '动作库管理',
      link: '/admin/exercises',
      action: '管理动作',
    },
    {
      icon: '📊',
      title: '数据分析',
      link: '/admin/analytics',
      action: '查看数据',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">{t('admin.dashboard.title')}</h1>
              <p className="text-sm text-gray-600">{t('admin.dashboard.welcome', { name: user?.name || user?.email })}</p>
            </div>
            <nav className="flex items-center gap-4">
              <Button variant="outline" onClick={handleLogout}>
                {t('common.logout')}
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Feature Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{feature.icon}</span>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <Link to={feature.link}>
                  <Button className="w-full">{feature.action}</Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
