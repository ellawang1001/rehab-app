# 康复助手 - 数据新鲜度分析报告

**生成日期**: 2026-04-08  
**分析范围**: 所有前端页面及其数据更新机制

---

## 执行摘要

### 数据新鲜度机制分类

| 机制类型 | 页面数量 | 占比 |
|----------|----------|------|
| React Query (staleTime) | 20 | 70% |
| 原生 fetch + useState | 5 | 17% |
| 混合模式 | 3 | 13% |

### 新鲜度阈值概览

| staleTime 设置 | 页面数量 | 适用场景 |
|----------------|----------|----------|
| 2 分钟 | 1 | 高频变化数据 |
| 5 分钟 | 5 | 一般数据 |
| 10 分钟 | 17 | 低频变化数据 |
| 无缓存 | 5 | 管理员页面/静态数据 |

---

## 1. 页面详细分析

### 1.1 DashboardPage (`/dashboard`)

| 属性 | 值 |
|------|-----|
| 数据源 | Token 解码 (用户邮箱) |
| 更新机制 | 无自动更新 |
| 新鲜度条件 | Token 变更时更新 |
| 缓存策略 | useMemo 缓存 |

**分析**:
- 页面数据来自 JWT Token 解码，无 API 请求
- 用户邮箱显示在登出前不会变化
- **新鲜度依赖**: 用户登出/重新登录

**建议**: ✅ 当前设计合理

---

### 1.2 CheckinsPage (`/checkins`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useTodayCheckinsAll()` |
| staleTime | 10 分钟 |
| gcTime | 30 分钟 |
| retry | 1 次 |
| 自动刷新 | 窗口聚焦时不刷新 |

**数据新鲜度条件**:
1. 距离上次请求超过 10 分钟
2. 打卡成功后手动 invalidate
3. 组件重新挂载

**更新触发器**:
```typescript
// 打卡成功后
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
```

**建议**: ⚠️ 考虑添加定时刷新 (每 5 分钟)

---

### 1.3 CheckinStatsPage (`/checkins/stats`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useUserPlans()`, `useCheckinStatsByPlan()` |
| staleTime | 10 分钟 |
| gcTime | 30 分钟 |
| 级联依赖 | 是 (planId 变化才刷新 stats) |

**数据新鲜度条件**:
1. 用户选择计划并点击确定后
2. 距离上次请求超过 10 分钟
3. 打卡成功后 invalidate

**问题**:
- 用户切换计划时，stats 不会立即刷新 (受 staleTime 限制)
- 级联查询导致二次加载

**建议**:
```typescript
// 切换计划时强制刷新
const handleConfirm = () => {
  setConfirmedPlanId(selectedPlanId)
  // 强制刷新该计划的统计数据
  queryClient.invalidateQueries({ queryKey: queryKeys.checkins.statsByPlan(selectedPlanId) })
}
```

---

### 1.4 CheckinHistoryPage (`/checkins/history`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useCheckinHistory()` |
| staleTime | 10 分钟 |
| gcTime | 30 分钟 |
| retry | 1 次 |
| 筛选器 | 前端过滤 (不触发 API) |

**数据新鲜度条件**:
1. 距离上次请求超过 10 分钟
2. 删除打卡成功后
3. 页面重新访问

**更新触发器**:
```typescript
// 删除打卡后
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.history() })
```

**建议**: ✅ 当前设计合理

---

### 1.5 MyPlansPage (`/my-plans`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useUserPlans()` |
| staleTime | 10 分钟 |
| gcTime | 30 分钟 |
| retry | 1 次 |
| 筛选器 | 状态 + 类型 |

**数据新鲜度条件**:
1. **筛选条件变化时强制刷新** (关键设计)
2. 距离上次请求超过 10 分钟

**关键代码**:
```typescript
// 筛选条件变化时强制刷新缓存
useEffect(() => {
  refetch()
}, [confirmedStatus, confirmedPlanType, refetch])
```

**建议**: ✅ 强制刷新设计优秀

---

### 1.6 PlanDetailPage (`/my-plans/:id`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `usePlanDetail()`, `useTodayTraining()`, `usePlanCheckins()` |
| staleTime | 10 分钟 (详情) / 5 分钟 (今日训练) |
| 视图模式 | Today / All |

**数据新鲜度条件**:
1. Today 视图：5 分钟新鲜度
2. All 视图：10 分钟新鲜度
3. 打卡成功后 invalidate

**更新触发器**:
```typescript
// 打卡成功后
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(planId) })
queryClient.invalidateQueries({ queryKey: queryKeys.planDetail.detail(planId) })
```

**建议**: ⚠️ Today 视图可缩短 staleTime 到 2 分钟

---

### 1.7 ProgressPage (`/progress`)

| 属性 | 值 |
|------|-----|
| 数据获取方式 | 原生 fetch + useState |
| 更新机制 | useEffect (只加载一次) |
| 缓存策略 | 无 React Query 缓存 |

**数据新鲜度条件**:
1. 页面首次加载
2. 手动刷新页面

**问题**:
- ❌ 无自动刷新机制
- ❌ 无错误重试
- ❌ 无缓存优化

**建议**: 迁移到 React Query
```typescript
// 建议实现
export function useProgressData() {
  return useQuery({
    queryKey: ['progress'],
    queryFn: async () => {
      const [checkinsRes, plansRes] = await Promise.all([
        fetch('/api/checkins/stats'),
        fetch('/api/plans'),
      ])
      return { ... }
    },
    staleTime: 5 * 60 * 1000,
  })
}
```

---

### 1.8 ProfilePage (`/profile`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useUserProfile()` |
| staleTime | 10 分钟 |
| retry | false (失败不重试) |
| placeholderData | 保持上页数据 |

**数据新鲜度条件**:
1. 距离上次请求超过 10 分钟
2. 用户信息更新后

**特殊设计**:
```typescript
placeholderData: (previousData) => previousData // 避免 loading 闪烁
retry: false // 失败不重试
```

**建议**: ✅ 设计合理

---

### 1.9 NotificationSettingsPage (`/notifications`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useNotificationPreferences()`, `useUpdateNotificationPreferences()` |
| staleTime | 10 分钟 |
| 表单初始化 | useEffect (依赖 preferences) |

**数据新鲜度条件**:
1. 距离上次请求超过 10 分钟
2. 保存设置后 invalidate

**更新触发器**:
```typescript
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: queryKeys.preferences })
}
```

**建议**: ✅ 设计合理

---

### 1.10 RecoveryEffectPage (`/recovery-effect`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useRecoveryOverview()` |
| staleTime | 10 分钟 |
| gcTime | 30 分钟 |
| retry | 1 次 |
| 筛选器 | 前端过滤 (all/pending/completed) |

**数据新鲜度条件**:
1. 距离上次请求超过 10 分钟
2. 保存恢复等级后 invalidate

**问题**:
- 筛选器是前端过滤，切换筛选不会触发刷新
- 后端 API 已优化为批量查询

**建议**: ⚠️ 考虑添加"刷新"按钮

---

### 1.11 ExercisesPage (`/exercises`)

| 属性 | 值 |
|------|-----|
| 使用的 Hook | `useExercises()` |
| staleTime | 5 分钟 |
| 筛选器 | 类型 + 搜索 |

**数据新鲜度条件**:
1. 筛选条件变化
2. 距离上次请求超过 5 分钟

**建议**: ✅ 设计合理

---

### 1.12 Admin 页面

#### ExerciseListPage (`/admin/exercises`)

| 属性 | 值 |
|------|-----|
| 数据获取 | 原生 fetch + useState |
| 更新机制 | loadExercises() 手动调用 |
| 触发条件 | auth 完成 + 管理员权限 |

**数据新鲜度条件**:
1. 页面首次加载 (认证成功后)
2. 搜索/筛选条件变化
3. 删除/创建动作后手动刷新

**代码**:
```typescript
const loadExercises = useCallback(async () => { ... }, [filterType, searchTerm])

useEffect(() => {
  loadExercises() // 筛选变化时刷新
}, [filterType, searchTerm])
```

**建议**: ⚠️ 迁移到 React Query

---

#### AnalyticsPage (`/admin/analytics`)

| 属性 | 值 |
|------|-----|
| 数据获取 | 原生 fetch + useState |
| 更新机制 | loadData() 手动调用 |
| 触发条件 | auth 完成 + 管理员权限 |

**数据新鲜度条件**:
1. 页面首次加载
2. 无自动刷新

**建议**: ❌ 添加刷新按钮

---

#### RehabTemplatesPage, ExerciseFormPage 等

使用原生 fetch + useState，数据新鲜度依赖手动刷新

---

## 2. Hooks 新鲜度配置汇总

### 2.1 已优化 Hooks (P0 完成后)

| Hook | staleTime | gcTime | retry |
|------|-----------|--------|-------|
| useRecoveryOverview | 10 分钟 | 30 分钟 | 1 |
| useRecoveryLevelCompare | 10 分钟 | 30 分钟 | 1 |
| useTodayCheckinsAll | 10 分钟 | 30 分钟 | 1 |
| useCheckinStats | 10 分钟 | 30 分钟 | 1 |
| useCheckinStatsByPlan | 10 分钟 | 30 分钟 | 1 |
| useCheckinHistory | 10 分钟 | 30 分钟 | 1 |
| useUserPlans | 10 分钟 | 30 分钟 | 1 |
| usePlanDetail | 10 分钟 | 30 分钟 | 1 |
| usePlanCheckins | 10 分钟 | 30 分钟 | 1 |
| useTodayTraining | 5 分钟 | 15 分钟 | 1 |
| useUserProfile | 10 分钟 | - | false |
| useNotificationPreferences | 10 分钟 | - | - |

### 2.2 待优化 Hooks

| Hook | 当前 staleTime | 建议 | 页面 |
|------|---------------|------|------|
| useUserRehabPlans | 10 分钟 | ✅ 合理 | MyPlansPage |
| useUserRehabPlan | 5 分钟 | 延长到 10 分钟 | PlanDetailPage |
| useUserFitnessPlans | 10 分钟 | ✅ 合理 | MyPlansPage |
| useUserFitnessPlan | 5 分钟 | 延长到 10 分钟 | PlanDetailPage |
| useExercises | 5 分钟 | ✅ 合理 (动作变化频繁) | ExercisesPage |
| useExercise | 5 分钟 | ✅ 合理 | ExerciseFormPage |

---

## 3. 数据新鲜度问题汇总

### P0 - 严重问题

| 页面 | 问题 | 影响 | 建议 |
|------|------|------|------|
| ProgressPage | 无自动刷新 | 数据可能过期 | 迁移到 React Query |
| AnalyticsPage | 无刷新按钮 | 管理员看不到最新数据 | 添加刷新按钮 |

### P1 - 中等问题

| 页面 | 问题 | 影响 | 建议 |
|------|------|------|------|
| CheckinStatsPage | 切换计划不立即刷新 | 用户体验差 | 强制 invalidate |
| PlanDetailPage | Today 视图 staleTime 过长 | 打卡后看不到更新 | 缩短到 2 分钟 |
| RecoveryEffectPage | 无刷新按钮 | 保存后看不到变化 | 添加刷新按钮 |

### P2 - 轻微问题

| 页面 | 问题 | 影响 | 建议 |
|------|------|------|------|
| ExerciseListPage | 原生 fetch | 无缓存/重试 | 迁移到 React Query |
| RehabTemplatesPage | 原生 fetch | 无缓存/重试 | 迁移到 React Query |

---

## 4. 优化建议优先级

### P0 - 立即实施

1. **ProgressPage 迁移到 React Query**
   - 添加 staleTime: 5 分钟
   - 添加错误重试机制

2. **AnalyticsPage 添加刷新按钮**
   - 手动触发 loadData()

### P1 - 本周实施

1. **CheckinStatsPage 强制刷新**
   ```typescript
   const handleConfirm = () => {
     setConfirmedPlanId(selectedPlanId)
     queryClient.invalidateQueries({
       queryKey: queryKeys.checkins.statsByPlan(selectedPlanId)
     })
   }
   ```

2. **PlanDetailPage Today 视图优化**
   ```typescript
   export function useTodayTraining(planId: string | null) {
     return useQuery({
       staleTime: 2 * 60 * 1000, // 2 分钟
       gcTime: 10 * 60 * 1000,
     })
   }
   ```

3. **RecoveryEffectPage 添加刷新按钮**

### P2 - 本月实施

1. **Admin 页面迁移到 React Query**
   - ExerciseListPage
   - RehabTemplatesPage
   - ExerciseFormPage

2. **添加全局刷新机制**
   - 下拉刷新 (移动端)
   - 定时刷新 (可选)

---

## 5. 数据流向图

```
用户操作 → Mutation → invalidateQueries → Query 重新执行 → UI 更新
                                    ↓
                              staleTime 检查
                                    ↓
                              未过期 → 返回缓存
                              已过期 → API 请求
```

---

## 6. 总结

### 当前状态
- ✅ 70% 页面使用 React Query 管理数据新鲜度
- ✅ staleTime 配置已统一优化 (10 分钟)
- ✅ 关键页面有 invalidate 机制

### 待改进
- ❌ 5 个页面仍使用原生 fetch
- ❌ 部分页面缺少刷新按钮
- ❌ 部分 Hook staleTime 不一致

### 目标
- 100% 页面使用 React Query
- 所有数据密集型页面添加刷新按钮
- 统一 staleTime 配置策略

---

*报告结束*
