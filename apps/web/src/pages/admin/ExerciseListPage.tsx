import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { TableListSkeleton } from '../../components/skeletons'
import { getExercises, deleteExercise, type Exercise } from '../../lib/exercises.api'

export default function ExerciseListPage() {
  const { t } = useTranslation()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // 加载动作列表（使用 useCallback 避免重复创建）
  const loadExercises = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params: any = {}
      if (filterType !== 'all') {
        params.type = filterType
      }
      if (searchTerm) {
        params.search = searchTerm
      }

      const { exercises } = await getExercises(params)
      setExercises(exercises)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [filterType, searchTerm])

  useEffect(() => {
    // 只在认证加载完成且用户是管理员时加载数据
    if (!authLoading && isAuthenticated && user?.role === 'ADMIN') {
      loadExercises()
    }
  }, [authLoading, isAuthenticated, user, loadExercises])

  // 认证加载中显示全局 loading
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-muted-foreground">加载认证信息...</div>
      </div>
    )
  }

  // 检查管理员权限
  if (!isAuthenticated || user?.role !== 'ADMIN') {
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

  // 数据加载中显示骨架屏
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-8 w-48 bg-gray-200 animate-pulse rounded-md" />
                <div className="h-4 w-32 bg-gray-200 animate-pulse rounded-md" />
              </div>
              <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-md" />
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-32 bg-gray-200 animate-pulse rounded-md" />
            <div className="flex gap-2">
              <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-md" />
              <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-md" />
            </div>
          </div>
          <Card className="mb-6"><CardContent className="py-6"><div className="h-10 w-full bg-gray-200 animate-pulse rounded-md" /></CardContent></Card>
          <TableListSkeleton rows={8} />
        </main>
      </div>
    )
  }

  // 处理搜索
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadExercises()
  }

  // 处理删除
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定要删除动作"${name}"吗？此操作不可恢复。`)) {
      return
    }

    setDeletingId(id)
    try {
      await deleteExercise(id)
      setExercises(exercises.filter(ex => ex.id !== id))
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeletingId(null)
    }
  }

  // 处理批量删除
  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) {
      alert('请选择要删除的动作')
      return
    }

    if (!confirm(`确定要删除选中的 ${selectedIds.size} 个动作吗？`)) {
      return
    }

    try {
      const { batchDeleteExercises } = await import('../../lib/exercises.api')
      await batchDeleteExercises(Array.from(selectedIds))
      setExercises(exercises.filter(ex => !selectedIds.has(ex.id)))
      setSelectedIds(new Set())
    } catch (err) {
      alert(err instanceof Error ? err.message : '批量删除失败')
    }
  }

  // 切换单个选中
  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // 切换全选
  const toggleSelectAll = () => {
    if (selectedIds.size === exercises.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(exercises.map(ex => ex.id)))
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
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
              <h1 className="text-2xl font-bold">康复助手 - 管理后台</h1>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/admin/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                返回主页
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">动作库管理</h2>
          <div className="flex items-center gap-2">
            <Button onClick={handleBatchDelete} variant="destructive" size="sm" disabled={deletingId !== null}>
              批量删除
            </Button>
            <Link to="/admin/exercises/new">
              <Button>新建动作</Button>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder="搜索动作名称..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="all">全部类型</option>
                <option value="REHAB">康复训练</option>
                <option value="FITNESS">锻炼</option>
              </select>
              <Button type="submit" variant="outline">
                搜索
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800">
            {error}
          </div>
        )}

        {/* Exercise List */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : exercises.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              暂无动作数据
              <Link to="/admin/exercises/new" className="block mt-2 text-blue-600 hover:underline">
                创建第一个动作
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b bg-gray-50">
                  <tr>
                    <th className="p-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === exercises.length && exercises.length > 0}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th className="p-3 text-left font-medium text-gray-700">名称</th>
                    <th className="p-3 text-left font-medium text-gray-700">类型</th>
                    <th className="p-3 text-left font-medium text-gray-700">状态</th>
                    <th className="p-3 text-left font-medium text-gray-700">创建时间</th>
                    <th className="p-3 text-left font-medium text-gray-700">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((exercise) => (
                    <tr key={exercise.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(exercise.id)}
                          onChange={() => toggleSelect(exercise.id)}
                        />
                      </td>
                      <td className="p-3">
                        <div>
                          <div className="font-medium">{exercise.nameZh}</div>
                          <div className="text-sm text-gray-500">{exercise.nameEn}</div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-1 rounded text-xs ${
                          exercise.type === 'REHAB'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {exercise.type === 'REHAB' ? '康复训练' : '锻炼'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`inline-block px-2 py-1 rounded text-xs ${
                          exercise.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {exercise.isActive ? '启用' : '禁用'}
                        </span>
                      </td>
                      <td className="p-3 text-gray-600">
                        {new Date(exercise.createdAt).toLocaleDateString('zh-CN')}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <Link to={`/admin/exercises/${exercise.id}`}>
                            <Button variant="outline" size="sm">编辑</Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(exercise.id, exercise.nameZh)}
                            disabled={deletingId === exercise.id}
                          >
                            {deletingId === exercise.id ? '删除中...' : '删除'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </main>
    </div>
  )
}
