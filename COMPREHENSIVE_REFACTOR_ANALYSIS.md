# 康复助手 - 全面重构架构分析报告

## 执行摘要

本报告分析了康复助手项目的整体架构，针对三大改造目标提供详细的实施方案：

1. **Runna 风格暗黑模式设计** - 从浅色清新风格转向专业暗黑高端风格
2. **React Query 迁移** - 从 useState+useEffect 手动管理迁移到 React Query 服务器状态管理
3. **骨架屏加载系统** - 为所有页面创建统一的加载状态体验

**当前技术状态评估**:
- ✅ React Query 已安装 (`@tanstack/react-query 5.17`) 并已配置 (main.tsx)
- ✅ Skeleton 组件已存在 (components/ui/Skeleton.tsx) 但未使用
- ✅ Tailwind CSS + shadcn/ui 已配置
- ❌ 所有 18 个页面使用 useState + useEffect 手动数据加载
- ❌ 骨架屏组件未被任何页面使用
- ❌ 没有统一的数据加载模式

---

## 第一部分：当前架构深度分析

### 1.1 页面数据加载模式分析

**当前统一模式** (所有 18 个页面使用相同模式):

```typescript
// 典型模式 - MyPlansPage.tsx
const [rehabPlans, setRehabPlans] = useState<RehabPlan[]>([])
const [fitnessPlans, setFitnessPlans] = useState<FitnessPlan[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)

const loadData = useCallback(async () => {
  if (!isAuthenticated) return
  setLoading(true)
  setError(null)
  try {
    const [rehabRes, fitnessRes] = await Promise.all([
      getUserRehabPlans(),
      getUserFitnessPlans(),
    ])
    setRehabPlans(rehabRes.plans)
    setFitnessPlans(fitnessRes.plans)
  } catch (err) {
    setError(err instanceof Error ? err.message : '加载失败')
  } finally {
    setLoading(false)
  }
}, [isAuthenticated])

useEffect(() => {
  if (!authLoading && isAuthenticated) {
    loadData()
  }
}, [authLoading, isAuthenticated, loadData])
```

**问题识别**:

| 问题 | 影响 | 严重性 |
|------|------|--------|
| 重复代码 | 18 个页面 ~90% 相同的加载逻辑 | 高 |
| 无缓存 | 每次切换页面都重新请求 | 高 |
| 无去重 | 同时打开多个组件会重复请求 | 中 |
| 手动状态管理 | loading/error/data 分开管理 | 中 |
| 无后台更新 | 数据不会自动刷新 | 低 |

### 1.2 页面清单与复杂度分析

| 页面 | 文件路径 | API 调用数 | 复杂度 | 优先级 |
|------|----------|-----------|--------|--------|
| DashboardPage | `/pages/DashboardPage.tsx` | 2 | 低 | P0 |
| MyPlansPage | `/pages/MyPlansPage.tsx` | 2 | 中 | P0 |
| ExercisesPage | `/pages/ExercisesPage.tsx` | 2 | 中 | P0 |
| CheckinsPage | `/pages/CheckinsPage.tsx` | 3 | 中 | P0 |
| CheckinHistoryPage | `/pages/CheckinHistoryPage.tsx` | 1 | 低 | P1 |
| CheckinStatsPage | `/pages/CheckinStatsPage.tsx` | 1 | 低 | P1 |
| PlanDetailPage | `/pages/PlanDetailPage.tsx` | 3+ | 高 | P0 |
| RehabPlanDetailPage | `/pages/RehabPlanDetailPage.tsx` | 2 | 中 | P1 |
| FitnessPlanDetailPage | `/pages/FitnessPlanDetailPage.tsx` | 2 | 中 | P1 |
| ProfilePage | `/pages/ProfilePage.tsx` | 3 | 中 | P1 |
| BodyMeasurementsPage | `/pages/BodyMeasurementsPage.tsx` | 2 | 中 | P2 |
| RecoveryEffectPage | `/pages/RecoveryEffectPage.tsx` | 2 | 高 | P1 |
| ExerciseResourcePage | `/pages/ExerciseResourcePage.tsx` | 1 | 低 | P2 |
| NotificationSettingsPage | `/pages/NotificationSettingsPage.tsx` | 2 | 低 | P2 |
| LoginPage | `/pages/LoginPage.tsx` | 1 | 低 | - |
| RegisterPage | `/pages/RegisterPage.tsx` | 1 | 低 | - |
| AdminDashboard | `/pages/admin/AdminDashboard.tsx` | 0 | 低 | - |
| UserRehabTemplateDetailPage | `/pages/UserRehabTemplateDetailPage.tsx` | 1 | 中 | P2 |

### 1.3 API 客户端分析

**当前 API 文件结构**:

```
apps/web/src/lib/
├── api.ts                    # 基础认证 API (login/register/logout/getMe)
├── rehab-plans.api.ts        # 康复计划 API
├── fitness-plans.api.ts      # 锻炼计划 API
├── resources.api.ts          # 模板资源 API
├── checkins.api.ts           # 打卡 API
├── recovery-level.api.ts     # 康复效果 API
├── body-measurements.api.ts  # 身体数据 API
├── notifications.api.ts      # 通知 API
├── user.api.ts               # 用户 API
├── exercises.api.ts          # 动作 API
├── admin.api.ts              # 管理后台 API
└── localization.ts           # 国际化辅助
```

**问题**: 每个 API 文件都有重复的 `getOptions` 和 `handleResponse` 函数

### 1.4 组件分析

**UI 组件** (components/ui/):
- Card.tsx - 卡片容器 (被所有页面使用)
- Button.tsx - 按钮组件
- Input.tsx - 输入框
- Skeleton.tsx - 骨架屏 (已存在但未使用)
- Loading.tsx - 全局加载
- Sheet.tsx - 侧边抽屉
- 其他 15+ 组件

**问题**: Card 组件有复杂的嵌套结构 (CardHeader/CardTitle/CardContent)，Runna 风格需要简化

---

## 第二部分：Runna 风格暗黑模式设计实施

### 2.1 颜色系统对比

| 元素 | 当前颜色 (浅色) | Runna 颜色 (暗黑) | CSS 变量 |
|------|----------------|------------------|----------|
| 页面背景 | `oklch(0.98 0.01 240)` | `#121212` | `--background` |
| 卡片背景 | `oklch(1 0 0)` (纯白) | `#1E1E1E` | `--card` |
| 卡片边框 | `oklch(0.9 0.02 240)` | `#333333` | `--border` |
| 主标题 | `oklch(0.2 0.02 240)` | `#FFFFFF` | `--foreground` |
| 副标题 | `oklch(0.5 0.02 240)` | `#A0A0A0` | `--muted-foreground` |
| 主色 (按钮) | `oklch(0.65 0.2 250)` | 保持紫色 | `--primary` |

### 2.2 globals.css 改造方案

```css
/* 在现有 :root 基础上添加暗色主题类 */

.dark {
  /* Runna 风格暗黑主题 */
  --background: 0 0% 7%;        /* #121212 */
  --foreground: 0 0% 100%;       /* #FFFFFF */
  --card: 0 0% 12%;              /* #1E1E1E */
  --card-foreground: 0 0% 100%;
  --popover: 0 0% 12%;
  --popover-foreground: 0 0% 100%;
  --primary: 262 83% 58%;        /* 保持紫色 #7c3aed */
  --primary-foreground: 0 0% 100%;
  --secondary: 0 0% 15%;         /* #262626 */
  --secondary-foreground: 0 0% 100%;
  --muted: 0 0% 15%;
  --muted-foreground: 0 0% 64%;  /* #A0A0A0 */
  --accent: 262 83% 58%;
  --accent-foreground: 0 0% 100%;
  --destructive: 0 63% 31%;
  --destructive-foreground: 0 0% 100%;
  --border: 0 0% 20%;            /* #333333 */
  --input: 0 0% 20%;
  --ring: 262 83% 58%;
  --radius: 0.75rem;             /* 12px 圆角 */
}

/* 深色渐变背景 - 替换当前浅色渐变 */
.dark .gradient-bg {
  background: linear-gradient(135deg, #121212 0%, #1a1a2e 100%);
}

/* Runna 风格卡片 - 简洁单卡片设计 */
.dark .card-runna {
  @apply bg-[#1E1E1E] border border-[#333333] rounded-xl p-4;
  transition: all 0.2s ease;
}

.dark .card-runna:hover {
  @apply border-[#444444] bg-[#262626];
}

/* 移除复杂玻璃拟态，改为简洁边框设计 */
.dark .glass {
  background: rgba(30, 30, 30, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(51, 51, 51, 0.3);
}
```

### 2.3 主题切换机制

**方案**: 使用 localStorage + class 切换

```typescript
// hooks/useTheme.ts (新增)
import { useEffect, useState } from 'react'

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    // 从 localStorage 读取用户偏好
    const saved = localStorage.getItem('theme')
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved)
      document.documentElement.classList.toggle('dark', saved === 'dark')
    } else {
      // 默认使用暗黑模式
      setTheme('dark')
      document.documentElement.classList.add('dark')
    }
  }, [])

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.toggle('dark', newTheme === 'dark')
  }

  return { theme, toggleTheme }
}
```

---

## 第三部分：React Query 迁移方案

### 3.1 统一 Hooks 架构设计

创建标准化的 React Query hooks:

```
apps/web/src/hooks/
├── useTheme.ts              # 主题切换 (新增)
├── useRehabPlans.ts         # 康复计划列表 (新增)
├── useFitnessPlans.ts       # 锻炼计划列表 (新增)
├── useCheckins.ts           # 打卡数据 (新增)
├── useUserProfile.ts        # 用户信息 (新增)
├── useTemplateList.ts       # 模板列表 (新增)
└── index.ts                 # 统一导出
```

### 3.2 核心 Hooks 实现

#### 3.2.1 useRehabPlans.ts

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getUserRehabPlans, updateRehabPlanStatus, type RehabPlan } from '@/lib/rehab-plans.api'

const queryKeys = {
  rehabPlans: {
    all: ['rehabPlans'] as const,
    lists: () => [...queryKeys.rehabPlans.all, 'list'] as const,
    list: (filters: { status?: string }) => [...queryKeys.rehabPlans.lists(), filters] as const,
    details: () => [...queryKeys.rehabPlans.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.rehabPlans.details(), id] as const,
  },
}

export function useRehabPlans(filters?: { status?: string }) {
  return useQuery({
    queryKey: queryKeys.rehabPlans.list(filters || {}),
    queryFn: getUserRehabPlans,
    select: (data) => data.plans,
    staleTime: 5 * 60 * 1000, // 5 分钟
  })
}

export function useUpdateRehabPlanStatus() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status?: string } }) =>
      updateRehabPlanStatus(id, data),
    onSuccess: () => {
      // 无效化列表缓存，触发重新加载
      queryClient.invalidateQueries({ queryKey: queryKeys.rehabPlans.lists() })
    },
  })
}
```

#### 3.2.2 useCheckins.ts

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTodayCheckins,
  getTodayCompletedCheckins,
  getCheckinStats,
  getUserCheckins,
  createCheckin,
  deleteCheckin,
} from '@/lib/checkins.api'

const queryKeys = {
  checkins: {
    all: ['checkins'] as const,
    today: () => [...queryKeys.checkins.all, 'today'] as const,
    todayCompleted: () => [...queryStats.checkins.all, 'today', 'completed'] as const,
    stats: () => [...queryKeys.checkins.all, 'stats'] as const,
    history: () => [...queryKeys.checkins.all, 'history'] as const,
    historyWithFilters: (filters: { planId?: string }) => [...queryKeys.checkins.history(), filters] as const,
  },
}

export function useTodayCheckins() {
  return useQuery({
    queryKey: queryKeys.checkins.today(),
    queryFn: getTodayCheckins,
    select: (data) => ({ tasks: data.tasks, total: data.total }),
    staleTime: 2 * 60 * 1000, // 2 分钟
  })
}

export function useTodayCompletedCheckins() {
  return useQuery({
    queryKey: queryKeys.checkins.todayCompleted(),
    queryFn: getTodayCompletedCheckins,
    select: (data) => ({ tasks: data.tasks, total: data.total }),
    staleTime: 2 * 60 * 1000,
  })
}

export function useCheckinStats() {
  return useQuery({
    queryKey: queryKeys.checkins.stats(),
    queryFn: getCheckinStats,
    select: (data) => data.stats,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCheckinHistory(filters?: { planId?: string }) {
  return useQuery({
    queryKey: queryKeys.checkins.historyWithFilters(filters || {}),
    queryFn: () => getUserCheckins(filters),
    select: (data) => data.checkins,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateCheckin() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: createCheckin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.stats() })
    },
  })
}

export function useDeleteCheckin() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: deleteCheckin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.history() })
    },
  })
}
```

#### 3.2.3 useUserProfile.ts

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getMe, updateProfile, type LoginData, login, setAuthToken } from '@/lib/api'

const queryKeys = {
  user: {
    all: ['user'] as const,
    me: () => [...queryKeys.user.all, 'me'] as const,
  },
}

export function useUserProfile() {
  return useQuery({
    queryKey: queryKeys.user.me(),
    queryFn: getMe,
    select: (data) => data.user,
    staleTime: 10 * 60 * 1000, // 10 分钟
    retry: false, // 失败不重试
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() })
    },
  })
}
```

### 3.3 页面迁移对照表

| 页面 | 原模式 | React Query 迁移 | 工作量 |
|------|--------|-----------------|--------|
| DashboardPage | useState+useEffect | useRehabPlans + useCheckins | 1h |
| MyPlansPage | useState+useEffect | useRehabPlans + useFitnessPlans | 1h |
| ExercisesPage | useState+useEffect | useTemplateList | 1h |
| CheckinsPage | useState+useEffect | useTodayCheckins + useCheckinStats | 1h |
| CheckinHistoryPage | useState+useEffect | useCheckinHistory | 0.5h |
| CheckinStatsPage | useState+useEffect | useCheckinStats | 0.5h |
| PlanDetailPage | useState+useEffect | usePlanDetail + useCheckins | 2h |
| ProfilePage | useState+useEffect | useUserProfile + useNotificationPrefs | 1h |
| BodyMeasurementsPage | useState+useEffect | useBodyMeasurements | 1h |
| RecoveryEffectPage | useState+useEffect | useRecoveryOverview | 1h |

---

## 第四部分：骨架屏加载系统设计

### 4.1 骨架屏变体设计

基于 Skeleton.tsx 扩展变体:

```typescript
// components/ui/Skeleton.tsx (增强版)
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const skeletonVariants = cva(
  "animate-pulse rounded-md bg-muted",
  {
    variants: {
      variant: {
        default: "",
        text: "h-4 w-full",
        title: "h-6 w-2/3",
        circle: "rounded-full",
        card: "h-32 w-full",
        cardHeader: "h-8 w-3/4",
        cardContent: "h-4 w-full",
        avatar: "h-10 w-10 rounded-full",
        button: "h-10 w-24",
        image: "h-48 w-full rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

// ... (保持现有接口)
```

### 4.2 页面级骨架屏组件

为每个复杂页面创建专用骨架屏:

```typescript
// components/skeletons/PlanListSkeleton.tsx
import { Skeleton } from '@/components/ui/Skeleton'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'

export function PlanCardSkeleton() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="space-y-2">
        <Skeleton variant="title" className="h-6 w-3/4" />
        <Skeleton variant="text" className="h-4 w-1/2" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton variant="text" className="h-4 w-full" />
        <Skeleton variant="text" className="h-4 w-2/3" />
        <div className="flex gap-2 pt-2">
          <Skeleton variant="button" className="flex-1" />
          <Skeleton variant="button" className="w-20" />
        </div>
      </CardContent>
    </Card>
  )
}

export function PlanListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <PlanCardSkeleton key={i} />
      ))}
    </div>
  )
}
```

### 4.3 骨架屏使用模式

```typescript
// 迁移后的页面模式
import { PlanListSkeleton } from '@/components/skeletons/PlanListSkeleton'
import { useRehabPlans, useFitnessPlans } from '@/hooks'

export default function MyPlansPage() {
  const { data: rehabPlans, isLoading: rehabLoading } = useRehabPlans()
  const { data: fitnessPlans, isLoading: fitnessLoading } = useFitnessPlans()

  if (rehabLoading || fitnessLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <PlanListSkeleton count={6} />
        </main>
      </div>
    )
  }

  // 正常渲染内容
  return (...)
}
```

---

## 第五部分：完整实施清单

### 5.1 阶段一：基础架构 (P0 - 4 小时)

#### 文件创建清单

| 文件 | 类型 | 内容 | 优先级 |
|------|------|------|--------|
| `hooks/useTheme.ts` | 新增 | 主题切换 Hook | P0 |
| `hooks/useRehabPlans.ts` | 新增 | 康复计划 React Query Hook | P0 |
| `hooks/useFitnessPlans.ts` | 新增 | 锻炼计划 React Query Hook | P0 |
| `hooks/useCheckins.ts` | 新增 | 打卡相关 Hooks | P0 |
| `hooks/index.ts` | 新增 | 统一导出 | P0 |
| `components/skeletons/PlanListSkeleton.tsx` | 新增 | 计划列表骨架屏 | P0 |
| `components/skeletons/CardListSkeleton.tsx` | 新增 | 通用卡片列表骨架屏 | P0 |

#### CSS 改造清单

| 文件 | 改动 |
|------|------|
| `globals.css` | 添加 .dark 主题变量，修改 .gradient-bg 深色版本 |

### 5.2 阶段二：核心页面迁移 (P0 - 8 小时)

| 页面 | 改动 | 预估时间 |
|------|------|----------|
| MyPlansPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1.5h |
| ExercisesPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1.5h |
| CheckinsPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1.5h |
| DashboardPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1h |
| PlanDetailPage.tsx | React Query + 骨架屏 + 暗黑适配 | 2h |
| CheckinHistoryPage.tsx | React Query + 骨架屏 + 暗黑适配 | 0.5h |

### 5.3 阶段三：次要页面迁移 (P1 - 6 小时)

| 页面 | 改动 | 预估时间 |
|------|------|----------|
| CheckinStatsPage.tsx | React Query + 骨架屏 + 暗黑适配 | 0.5h |
| ProfilePage.tsx | React Query + 骨架屏 + 暗黑适配 | 1h |
| BodyMeasurementsPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1h |
| RecoveryEffectPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1.5h |
| RehabPlanDetailPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1h |
| FitnessPlanDetailPage.tsx | React Query + 骨架屏 + 暗黑适配 | 1h |

### 5.4 阶段四：剩余页面和优化 (P2 - 4 小时)

| 页面/任务 | 改动 | 预估时间 |
|-----------|------|----------|
| ExerciseResourcePage.tsx | React Query + 骨架屏 + 暗黑适配 | 0.5h |
| NotificationSettingsPage.tsx | React Query + 骨架屏 + 暗黑适配 | 0.5h |
| UserRehabTemplateDetailPage.tsx | React Query + 骨架屏 + 暗黑适配 | 0.5h |
| AdminDashboard.tsx | 暗黑适配 | 0.5h |
| 其他 Admin 页面 | 暗黑适配 | 1h |
| 代码审查和测试 | 全面测试 | 1h |

---

## 第六部分：技术债务清理

### 6.1 重复代码消除

**当前问题**: 每个 API 文件都有重复的 `getOptions` 和 `handleResponse`

**解决方案**: 创建统一的 HTTP 客户端

```typescript
// lib/http.ts (新增)
const API_BASE_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('auth_token')
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    },
    ...options,
  })

  const data = await response.json()
  
  if (!response.ok) {
    throw new Error(data.error || '请求失败')
  }
  
  return data
}

export const http = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: any) => request<T>(url, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(url: string, body?: any) => request<T>(url, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(url: string) => request<T>(url, { method: 'DELETE' }),
}
```

### 6.2 错误处理统一

**当前问题**: 错误处理不统一，有的页面用 alert，有的用 console.error

**解决方案**: 创建统一的错误处理 Hook

```typescript
// hooks/useApiError.ts (新增)
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

export function useApiError() {
  const { t } = useTranslation()
  
  const handleError = useCallback((error: unknown, defaultMessage?: string) => {
    const message = error instanceof Error 
      ? error.message 
      : defaultMessage || t('common.operationFailed')
    
    // 可以添加统一的通知系统
    console.error('API Error:', message)
    return message
  }, [t])
  
  return { handleError }
}
```

---

## 第七部分：测试策略

### 7.1 单元测试优先级

1. **React Query Hooks** - 测试数据获取和缓存逻辑
2. **主题切换** - 测试 localStorage 持久化
3. **骨架屏组件** - 视觉回归测试

### 7.2 端到端测试场景

1. 页面加载流程 (展示骨架屏 → 数据加载完成)
2. 主题切换流程 (浅色 ↔ 暗黑)
3. 页面切换流程 (验证 React Query 缓存生效)

---

## 第八部分：工作量总结

| 阶段 | 内容 | 预估时间 | 文件改动 |
|------|------|----------|----------|
| P0 | 基础架构 + 核心 Hooks | 4h | 7 新增 |
| P0 | 核心页面迁移 (6 页) | 8h | 6 修改 |
| P1 | 次要页面迁移 (6 页) | 6h | 6 修改 |
| P2 | 剩余页面和优化 | 4h | 5 修改 |
| - | 技术债务清理 | 2h | 2 新增 |
| - | 测试和审查 | 2h | - |
| **总计** | | **26 小时** | **22 文件** |

---

## 第九部分：风险与缓解

| 风险 | 可能性 | 影响 | 缓解措施 |
|------|--------|------|----------|
| React Query 学习曲线 | 中 | 低 | 提供详细的 Hook 使用文档 |
| 暗黑模式颜色适配不完整 | 高 | 中 | 逐页面审查，使用 CSS 变量 |
| 骨架屏增加代码量 | 中 | 低 | 创建可复用的骨架屏组件 |
| 缓存导致数据不同步 | 低 | 中 | 合理设置 staleTime，使用 invalidateQueries |

---

## 第十部分：实施顺序建议

### 推荐顺序（降低风险）

1. **第一步**: 创建基础架构 (hooks + skeletons) - 不影响现有功能
2. **第二步**: 迁移一个简单页面 (如 CheckinHistoryPage) - 验证方案可行性
3. **第三步**: 迁移核心页面 (MyPlansPage, ExercisesPage) - 主要用户路径
4. **第四步**: 迁移复杂页面 (PlanDetailPage) - 处理边界情况
5. **第五步**: 批量迁移剩余页面 - 规模化实施
6. **第六步**: 代码审查和性能优化 - 质量保证

---

## 附录 A：文件清单

### 新增文件 (~15 个)

```
apps/web/src/
├── hooks/
│   ├── useTheme.ts
│   ├── useRehabPlans.ts
│   ├── useFitnessPlans.ts
│   ├── useCheckins.ts
│   ├── useUserProfile.ts
│   ├── useBodyMeasurements.ts
│   ├── useRecoveryLevels.ts
│   ├── useApiError.ts
│   └── index.ts
├── components/
│   └── skeletons/
│       ├── PlanListSkeleton.tsx
│       ├── CardListSkeleton.tsx
│       ├── DetailPageSkeleton.tsx
│       └── StatsCardSkeleton.tsx
└── lib/
    └── http.ts (统一 HTTP 客户端)
```

### 修改文件 (~18 个)

所有页面文件 + globals.css + main.tsx (可选添加主题初始化)

---

## 附录 B：等待指令

本报告已完成，等待您的指令开始实施。

建议从 **阶段一：基础架构** 开始，逐步推进。每个阶段完成后可以暂停评估，确保方向正确。

如需调整优先级或实施方案，请随时告知。
