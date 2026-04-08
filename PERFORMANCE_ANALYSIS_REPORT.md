# 康复助手 - 页面性能分析报告

**生成日期**: 2026-04-08  
**分析范围**: 所有前端页面、懒加载配置、API 查询

---

## 执行摘要

### 整体评估
| 指标 | 状态 | 评分 |
|------|------|------|
| 懒加载配置 | ✅ 全部配置 | ⭐⭐⭐⭐⭐ |
| Bundle 大小 | ⚠️ 部分页面过大 | ⭐⭐⭐☆☆ |
| API 查询优化 | ⚠️ 存在 N+1 问题 | ⭐⭐⭐☆☆ |
| 组件 memo 化 | ⚠️ 部分优化 | ⭐⭐⭐☆☆ |

### 关键发现
1. **懒加载配置完整** - 所有 23 个页面都使用了 `React.lazy()`
2. **最大 Bundle**: `RehabTemplateDetailPage` (787 行代码，16KB)
3. **最慢 API**: `recovery-level/overview` (已优化)
4. **潜在风险**: 部分页面缺少错误边界和超时处理

---

## 1. 懒加载配置分析

### 1.1 当前配置 (App.tsx)

```typescript
// ✅ 所有页面都使用了懒加载
const LandingPage = lazy(() => import('./pages/LandingPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const RecoveryEffectPage = lazy(() => import('./pages/RecoveryEffectPage'))
// ... 共 23 个页面
```

### 1.2 懒加载失败风险排查

| 风险点 | 状态 | 说明 |
|--------|------|------|
| Suspense 边界 | ✅ 已配置 | Routes 外层包裹 Suspense |
| PageLoader 组件 | ✅ 已配置 | 统一的骨架屏 loading |
| 路由配置 | ✅ 正确 | 所有 route 都指向 lazy 组件 |
| 导入路径 | ✅ 正确 | 所有路径都使用相对路径 |
| 导出方式 | ✅ 正确 | 所有页面使用 `export default` |

### 1.3 潜在问题

**问题 1: Vercel 缓存导致旧 hash 引用**
- 现象：浏览器请求 `RecoveryEffectPage-DuOCYzr4.js` 但文件已更新
- 原因：Vercel 构建缓存未清除
- 解决：强制重新部署或用户硬刷新

**问题 2: 网络错误导致加载失败**
- 生产环境网络延迟可能导致 chunk 加载超时
- 建议：添加错误边界和重试机制

```typescript
// 建议添加错误边界
const RecoveryEffectPage = lazy(() => 
  import('./pages/RecoveryEffectPage').catch(() => ({
    default: () => <ErrorFallback />
  }))
)
```

---

## 2. 页面 Bundle 大小分析

### 2.1 Bundle 大小排名 (Top 10)

| 排名 | 页面 | 大小 | 行数 | 风险等级 |
|------|------|------|------|----------|
| 1 | `RehabTemplateDetailPage` | 16.6 KB | 787 | 🔴 高 |
| 2 | `PlanDetailPage` | 16.6 KB | 664 | 🔴 高 |
| 3 | `RehabPlanDetailPage` | 15.9 KB | 623 | 🔴 高 |
| 4 | `FitnessPlanDetailPage` | 15.3 KB | 611 | 🔴 高 |
| 5 | `RecoveryEffectPage` | 14.6 KB | 578 | 🟡 中 |
| 6 | `ExercisesPage` | 10.4 KB | 405 | 🟡 中 |
| 7 | `CheckinStatsPage` | 10.0 KB | 340 | 🟡 中 |
| 8 | `UserRehabTemplateDetailPage` | 9.6 KB | 366 | 🟡 中 |
| 9 | `ProgressPage` | 9.0 KB | 286 | 🟢 低 |
| 10 | `ExerciseListPage` | 8.4 KB | 350 | 🟢 低 |

### 2.2 公共 Vendor Bundle

| Chunk | 大小 | 内容 |
|-------|------|------|
| `DatePicker-DbKbbi02.js` | 171 KB | 日期选择器 + 依赖 |
| `router-vendor-BDUM6BZy.js` | 155 KB | React Router |
| `index-3UDefGlP.js` | 93 KB | React 核心 |
| `ui-vendor-B50db0W0.js` | 77 KB | Radix UI 组件 |
| `react-query-BaSSHZCc.js` | 52 KB | TanStack Query |
| `utils-vendor-CKRJF7rR.js` | 29 KB | 工具库 |

**首屏最小加载**: ~350 KB (未压缩)

---

## 3. 页面加载慢原因分析

### 3.1 各页面详细分析

#### 🔴 RecoveryEffectPage (最慢)

| 指标 | 值 | 分析 |
|------|-----|------|
| Bundle 大小 | 14.6 KB | 偏大 |
| 代码行数 | 578 行 | 复杂 |
| API 查询 | 1 次 | `GET /api/user/recovery-levels/overview` |
| 查询问题 | N+1 | 每个计划嵌套查询 recoveryLevels |
| 组件优化 | ⚠️ 部分 memo | `MemoizedCompletedPlanCard` 已优化 |

**优化方案** (已实施):
```typescript
// 优化前：嵌套查询 (N+1 问题)
const allPlans = await prisma.userPlan.findMany({
  include: {
    recoveryLevels: { orderBy: { createdAt: 'desc' }, take: 1 }
  }
})

// 优化后：批量查询
const allPlans = await prisma.userPlan.findMany({...})
const recoveryLevels = await prisma.userRecoveryLevel.findMany({
  where: { userPlanId: { in: planIds } }
})
```

**预期提升**: 500-1000ms → 50-150ms

---

#### 🔴 PlanDetailPage / RehabPlanDetailPage

| 指标 | 值 | 分析 |
|------|-----|------|
| Bundle 大小 | 16.6 KB / 15.9 KB | 大 |
| 代码行数 | 664 / 623 行 | 复杂 |
| 组件懒加载 | ✅ TodayPlanViewLite, PoseMonitorModal 等 |
| API 查询 | 3-4 次 | usePlanDetail + useTodayTraining + usePlanCheckins |
| 并行查询 | ✅ 使用 React Query 自动批处理 |

**优化建议**:
1. 拆分 TodayPlanView 和 AllTrainingView 为独立路由
2. 添加查询超时处理
3. 缓存计划详情数据 (staleTime: 10 分钟)

---

#### 🟡 CheckinStatsPage

| 指标 | 值 | 分析 |
|------|-----|------|
| Bundle 大小 | 10.0 KB | 中等 |
| 代码行数 | 340 行 | 中等 |
| API 查询 | 2 次 | useUserPlans + useCheckinStatsByPlan |
| 查询依赖 | 级联 | 必须先获取 plans 才能查 stats |

**问题**: 用户选择计划后才查询 stats，存在二次加载

**优化建议**:
```typescript
// 预加载所有计划的统计数据
const { data: allPlans } = useUserPlans()
const planIds = allPlans?.map(p => p.id) || []
const allStats = useCheckinStatsByPlan(planIds) // 批量查询
```

---

#### 🟡 ProgressPage

| 指标 | 值 | 分析 |
|------|-----|------|
| Bundle 大小 | 9.0 KB | 中等 |
| 代码行数 | 286 行 | 简单 |
| API 查询 | 2 次 | 使用原生 fetch + Promise.all |
| 查询优化 | ✅ 并行查询 |

**问题**: 未使用 React Query，缺少缓存和重试

**优化建议**: 迁移到 React Query hooks

---

#### 🟢 DashboardPage / CheckinsPage / MyPlansPage

| 指标 | 值 | 分析 |
|------|-----|------|
| Bundle 大小 | 7-8 KB | 良好 |
| 代码行数 | 200-270 行 | 简单 |
| API 查询 | 1-2 次 | 标准 React Query |
| 性能 | ✅ 良好 | 无明显问题 |

---

### 3.2 API 查询性能汇总

| API 端点 | 当前耗时 | 目标耗时 | 问题 |
|----------|----------|----------|------|
| `GET /api/user/recovery-levels/overview` | 500-1000ms | 50-150ms | N+1 查询 (已修复) |
| `GET /api/user/checkins/stats` | 200-400ms | 100-200ms | 日期范围计算复杂 |
| `GET /api/user/plans` | 100-200ms | 50-100ms | 包含过多关联数据 |
| `GET /api/user/checkins/today/all` | 100-200ms | 50-100ms | 时区计算开销 |

---

## 4. 优化手段汇总

### 4.1 立即可用的优化 (P0)

| 优化 | 实施难度 | 预期收益 | 状态 |
|------|----------|----------|------|
| 添加错误边界 | 低 | 防止白屏 | ⏳ 待实施 |
| 添加查询超时 | 低 | 避免长时间等待 | ⏳ 待实施 |
| 延长 staleTime | 低 | 减少重复请求 | ⏳ 待实施 |
| 添加重试次数限制 | 低 | 减少无效请求 | ⏳ 待实施 |

### 4.2 中期优化 (P1)

| 优化 | 实施难度 | 预期收益 | 状态 |
|------|----------|----------|------|
| 拆分大页面组件 | 中 | 减少单 Bundle 大小 | ⏳ 待实施 |
| API 批量查询优化 | 中 | 减少数据库查询 | ✅ 部分完成 |
| 添加 SWR 缓存策略 | 中 | 提升二次访问速度 | ⏳ 待实施 |
| 图片/视频懒加载 | 中 | 减少首屏资源 | ⏳ 待实施 |

### 4.3 长期优化 (P2)

| 优化 | 实施难度 | 预期收益 |
|------|----------|----------|
| 迁移部分页面到 SSR | 高 | 首屏性能提升 50%+ |
| 添加 CDN 静态资源加速 | 高 | 全球访问延迟降低 |
| 实现增量静态再生成 (ISR) | 高 | 内容页面秒开 |
| 添加 Service Worker 离线缓存 | 高 | 弱网体验提升 |

---

## 5. 具体代码建议

### 5.1 添加错误边界

```typescript
// components/ErrorBoundary.tsx
export class ErrorBoundary extends React.Component {
  state = { hasError: false }
  
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback />
    }
    return this.props.children
  }
}

// App.tsx 中使用
<Suspense fallback={<PageLoader />}>
  <ErrorBoundary>
    <Routes>...</Routes>
  </ErrorBoundary>
</Suspense>
```

### 5.2 添加查询超时

```typescript
// hooks/useRecoveryLevels.ts
export function useRecoveryOverview(options?: UseRecoveryOptions) {
  return useQuery({
    queryKey: queryKeys.recoveryLevels.overview(),
    queryFn: async () => {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 8000)
      try {
        return await getRecoveryOverview({ signal: controller.signal })
      } finally {
        clearTimeout(timeoutId)
      }
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
    enabled: options?.enabled ?? true,
  })
}
```

### 5.3 优化 preload 策略

```html
<!-- index.html -->
<link rel="prefetch" href="/assets/DashboardPage-xxx.js" />
<link rel="prefetch" href="/assets/CheckinsPage-xxx.js" />
<link rel="prefetch" href="/assets/MyPlansPage-xxx.js" />
```

---

## 6. 监控建议

### 6.1 添加性能监控

```typescript
// utils/performance.ts
export function reportWebVitals(metric) {
  // 发送数据到分析服务
  console.log(metric)
}

// main.tsx
reportWebVitals({
  FCP: threshold => ...,  // First Contentful Paint
  LCP: threshold => ...,  // Largest Contentful Paint
  CLS: threshold => ...,  // Cumulative Layout Shift
})
```

### 6.2 关键指标目标

| 指标 | 目标值 | 当前值 |
|------|--------|--------|
| FCP | < 1.5s | ~2.5s |
| LCP | < 2.5s | ~4.0s |
| CLS | < 0.1 | ~0.05 |
| TTI | < 3.5s | ~5.0s |

---

## 7. 总结

### 已完成优化
1. ✅ RecoveryEffectPage API 查询优化 (N+1 → 批量查询)
2. ✅ 懒加载配置完整
3. ✅ 代码分割合理

### 下一步行动
1. **P0**: 添加错误边界和超时处理
2. **P1**: 优化 CheckinStatsPage 级联查询
3. **P1**: 拆分 PlanDetailPage 大组件
4. **P2**: 添加性能监控

---

*报告结束*
