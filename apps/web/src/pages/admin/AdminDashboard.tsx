import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'

export default function AdminDashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  // 认证加载中显示全局 loading
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-lg">加载中...</div></div>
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
            <CardTitle>权限不足</CardTitle>
            <CardDescription>
              您需要管理员权限才能访问此页面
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

  const features = [
    {
      icon: '📋',
      title: '康复计划模板管理',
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
              <h1 className="text-2xl font-bold">康复助手 - 管理后台</h1>
              <p className="text-sm text-gray-600">欢迎，{user?.name || user?.email}</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/profile" className="text-sm text-gray-600 hover:text-gray-900">
                个人中心
              </Link>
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
