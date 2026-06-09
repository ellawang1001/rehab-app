# Rehab Assistant - Data Freshness Analysis Report

**Generated**: 2026-04-08  
**Scope**: All frontend pages and their data update mechanisms

---

## Executive Summary

### Data Freshness Mechanism Classification

| Mechanism Type | Page Count | Percentage |
|----------|----------|------|
| React Query (staleTime) | 20 | 70% |
| Native fetch + useState | 5 | 17% |
| Hybrid mode | 3 | 13% |

### Freshness Threshold Overview

| staleTime Setting | Page Count | Use Case |
|----------------|----------|----------|
| 2 minutes | 1 | High-frequency changing data |
| 5 minutes | 5 | General data |
| 10 minutes | 17 | Low-frequency changing data |
| No cache | 5 | Admin pages / static data |

---

## 1. Detailed Page Analysis

### 1.1 DashboardPage (`/dashboard`)

| Property | Value |
|------|-----|
| Data Source | Token decoding (user email) |
| Update Mechanism | No automatic update |
| Freshness Condition | Updates when token changes |
| Caching Strategy | useMemo caching |

**Analysis**:
- Page data comes from JWT token decoding, no API request
- The user email won't change until logout
- **Freshness dependency**: User logout / re-login

**Recommendation**: ✅ Current design is reasonable

---

### 1.2 CheckinsPage (`/checkins`)

| Property | Value |
|------|-----|
| Hook Used | `useTodayCheckinsAll()` |
| staleTime | 10 minutes |
| gcTime | 30 minutes |
| retry | 1 time |
| Auto Refresh | No refresh on window focus |

**Data Freshness Conditions**:
1. More than 10 minutes since the last request
2. Manual invalidate after a successful check-in
3. Component remounts

**Update Trigger**:
```typescript
// After a successful check-in
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
```

**Recommendation**: ⚠️ Consider adding scheduled refresh (every 5 minutes)

---

### 1.3 CheckinStatsPage (`/checkins/stats`)

| Property | Value |
|------|-----|
| Hooks Used | `useUserPlans()`, `useCheckinStatsByPlan()` |
| staleTime | 10 minutes |
| gcTime | 30 minutes |
| Cascading Dependency | Yes (stats refresh only when planId changes) |

**Data Freshness Conditions**:
1. After the user selects a plan and clicks confirm
2. More than 10 minutes since the last request
3. invalidate after a successful check-in

**Issues**:
- When the user switches plans, stats won't refresh immediately (limited by staleTime)
- Cascading queries cause a second load

**Recommendation**:
```typescript
// Force refresh when switching plans
const handleConfirm = () => {
  setConfirmedPlanId(selectedPlanId)
  // Force refresh of the statistics for this plan
  queryClient.invalidateQueries({ queryKey: queryKeys.checkins.statsByPlan(selectedPlanId) })
}
```

---

### 1.4 CheckinHistoryPage (`/checkins/history`)

| Property | Value |
|------|-----|
| Hook Used | `useCheckinHistory()` |
| staleTime | 10 minutes |
| gcTime | 30 minutes |
| retry | 1 time |
| Filter | Frontend filtering (does not trigger API) |

**Data Freshness Conditions**:
1. More than 10 minutes since the last request
2. After successfully deleting a check-in
3. Revisiting the page

**Update Trigger**:
```typescript
// After deleting a check-in
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.history() })
```

**Recommendation**: ✅ Current design is reasonable

---

### 1.5 MyPlansPage (`/my-plans`)

| Property | Value |
|------|-----|
| Hook Used | `useUserPlans()` |
| staleTime | 10 minutes |
| gcTime | 30 minutes |
| retry | 1 time |
| Filter | Status + Type |

**Data Freshness Conditions**:
1. **Force refresh when filter conditions change** (key design)
2. More than 10 minutes since the last request

**Key Code**:
```typescript
// Force cache refresh when filter conditions change
useEffect(() => {
  refetch()
}, [confirmedStatus, confirmedPlanType, refetch])
```

**Recommendation**: ✅ Excellent force-refresh design

---

### 1.6 PlanDetailPage (`/my-plans/:id`)

| Property | Value |
|------|-----|
| Hooks Used | `usePlanDetail()`, `useTodayTraining()`, `usePlanCheckins()` |
| staleTime | 10 minutes (detail) / 5 minutes (today's training) |
| View Mode | Today / All |

**Data Freshness Conditions**:
1. Today view: 5-minute freshness
2. All view: 10-minute freshness
3. invalidate after a successful check-in

**Update Trigger**:
```typescript
// After a successful check-in
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
queryClient.invalidateQueries({ queryKey: queryKeys.checkins.plan(planId) })
queryClient.invalidateQueries({ queryKey: queryKeys.planDetail.detail(planId) })
```

**Recommendation**: ⚠️ The Today view's staleTime could be shortened to 2 minutes

---

### 1.7 ProgressPage (`/progress`)

| Property | Value |
|------|-----|
| Data Fetching Method | Native fetch + useState |
| Update Mechanism | useEffect (loads only once) |
| Caching Strategy | No React Query cache |

**Data Freshness Conditions**:
1. First page load
2. Manual page refresh

**Issues**:
- ❌ No automatic refresh mechanism
- ❌ No error retry
- ❌ No cache optimization

**Recommendation**: Migrate to React Query
```typescript
// Suggested implementation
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

| Property | Value |
|------|-----|
| Hook Used | `useUserProfile()` |
| staleTime | 10 minutes |
| retry | false (no retry on failure) |
| placeholderData | Keeps previous page data |

**Data Freshness Conditions**:
1. More than 10 minutes since the last request
2. After user information is updated

**Special Design**:
```typescript
placeholderData: (previousData) => previousData // Avoid loading flicker
retry: false // No retry on failure
```

**Recommendation**: ✅ Reasonable design

---

### 1.9 NotificationSettingsPage (`/notifications`)

| Property | Value |
|------|-----|
| Hooks Used | `useNotificationPreferences()`, `useUpdateNotificationPreferences()` |
| staleTime | 10 minutes |
| Form Initialization | useEffect (depends on preferences) |

**Data Freshness Conditions**:
1. More than 10 minutes since the last request
2. invalidate after saving settings

**Update Trigger**:
```typescript
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: queryKeys.preferences })
}
```

**Recommendation**: ✅ Reasonable design

---

### 1.10 RecoveryEffectPage (`/recovery-effect`)

| Property | Value |
|------|-----|
| Hook Used | `useRecoveryOverview()` |
| staleTime | 10 minutes |
| gcTime | 30 minutes |
| retry | 1 time |
| Filter | Frontend filtering (all/pending/completed) |

**Data Freshness Conditions**:
1. More than 10 minutes since the last request
2. invalidate after saving recovery level

**Issues**:
- The filter is frontend filtering; switching the filter does not trigger a refresh
- The backend API has been optimized to a batch query

**Recommendation**: ⚠️ Consider adding a "Refresh" button

---

### 1.11 ExercisesPage (`/exercises`)

| Property | Value |
|------|-----|
| Hook Used | `useExercises()` |
| staleTime | 5 minutes |
| Filter | Type + Search |

**Data Freshness Conditions**:
1. Filter conditions change
2. More than 5 minutes since the last request

**Recommendation**: ✅ Reasonable design

---

### 1.12 Admin Pages

#### ExerciseListPage (`/admin/exercises`)

| Property | Value |
|------|-----|
| Data Fetching | Native fetch + useState |
| Update Mechanism | loadExercises() called manually |
| Trigger Condition | auth complete + admin privileges |

**Data Freshness Conditions**:
1. First page load (after successful authentication)
2. Search/filter conditions change
3. Manual refresh after deleting/creating an exercise

**Code**:
```typescript
const loadExercises = useCallback(async () => { ... }, [filterType, searchTerm])

useEffect(() => {
  loadExercises() // Refresh when filters change
}, [filterType, searchTerm])
```

**Recommendation**: ⚠️ Migrate to React Query

---

#### AnalyticsPage (`/admin/analytics`)

| Property | Value |
|------|-----|
| Data Fetching | Native fetch + useState |
| Update Mechanism | loadData() called manually |
| Trigger Condition | auth complete + admin privileges |

**Data Freshness Conditions**:
1. First page load
2. No automatic refresh

**Recommendation**: ❌ Add a refresh button

---

#### RehabTemplatesPage, ExerciseFormPage, etc.

Use native fetch + useState; data freshness depends on manual refresh

---

## 2. Hooks Freshness Configuration Summary

### 2.1 Optimized Hooks (after P0 completion)

| Hook | staleTime | gcTime | retry |
|------|-----------|--------|-------|
| useRecoveryOverview | 10 minutes | 30 minutes | 1 |
| useRecoveryLevelCompare | 10 minutes | 30 minutes | 1 |
| useTodayCheckinsAll | 10 minutes | 30 minutes | 1 |
| useCheckinStats | 10 minutes | 30 minutes | 1 |
| useCheckinStatsByPlan | 10 minutes | 30 minutes | 1 |
| useCheckinHistory | 10 minutes | 30 minutes | 1 |
| useUserPlans | 10 minutes | 30 minutes | 1 |
| usePlanDetail | 10 minutes | 30 minutes | 1 |
| usePlanCheckins | 10 minutes | 30 minutes | 1 |
| useTodayTraining | 5 minutes | 15 minutes | 1 |
| useUserProfile | 10 minutes | - | false |
| useNotificationPreferences | 10 minutes | - | - |

### 2.2 Hooks Pending Optimization

| Hook | Current staleTime | Recommendation | Page |
|------|---------------|------|------|
| useUserRehabPlans | 10 minutes | ✅ Reasonable | MyPlansPage |
| useUserRehabPlan | 5 minutes | Extend to 10 minutes | PlanDetailPage |
| useUserFitnessPlans | 10 minutes | ✅ Reasonable | MyPlansPage |
| useUserFitnessPlan | 5 minutes | Extend to 10 minutes | PlanDetailPage |
| useExercises | 5 minutes | ✅ Reasonable (exercises change frequently) | ExercisesPage |
| useExercise | 5 minutes | ✅ Reasonable | ExerciseFormPage |

---

## 3. Data Freshness Issues Summary

### P0 - Critical Issues

| Page | Issue | Impact | Recommendation |
|------|------|------|------|
| ProgressPage | No automatic refresh | Data may be stale | Migrate to React Query |
| AnalyticsPage | No refresh button | Admins can't see the latest data | Add a refresh button |

### P1 - Moderate Issues

| Page | Issue | Impact | Recommendation |
|------|------|------|------|
| CheckinStatsPage | No immediate refresh when switching plans | Poor user experience | Force invalidate |
| PlanDetailPage | Today view staleTime too long | Updates not visible after check-in | Shorten to 2 minutes |
| RecoveryEffectPage | No refresh button | Changes not visible after saving | Add a refresh button |

### P2 - Minor Issues

| Page | Issue | Impact | Recommendation |
|------|------|------|------|
| ExerciseListPage | Native fetch | No cache/retry | Migrate to React Query |
| RehabTemplatesPage | Native fetch | No cache/retry | Migrate to React Query |

---

## 4. Optimization Recommendation Priorities

### P0 - Implement Immediately

1. **Migrate ProgressPage to React Query**
   - Add staleTime: 5 minutes
   - Add error retry mechanism

2. **Add a refresh button to AnalyticsPage**
   - Manually trigger loadData()

### P1 - Implement This Week

1. **Force refresh in CheckinStatsPage**
   ```typescript
   const handleConfirm = () => {
     setConfirmedPlanId(selectedPlanId)
     queryClient.invalidateQueries({
       queryKey: queryKeys.checkins.statsByPlan(selectedPlanId)
     })
   }
   ```

2. **Optimize PlanDetailPage Today view**
   ```typescript
   export function useTodayTraining(planId: string | null) {
     return useQuery({
       staleTime: 2 * 60 * 1000, // 2 minutes
       gcTime: 10 * 60 * 1000,
     })
   }
   ```

3. **Add a refresh button to RecoveryEffectPage**

### P2 - Implement This Month

1. **Migrate Admin pages to React Query**
   - ExerciseListPage
   - RehabTemplatesPage
   - ExerciseFormPage

2. **Add a global refresh mechanism**
   - Pull-to-refresh (mobile)
   - Scheduled refresh (optional)

---

## 5. Data Flow Diagram

```
User action → Mutation → invalidateQueries → Query re-executes → UI updates
                                    ↓
                              staleTime check
                                    ↓
                              Not stale → return cache
                              Stale → API request
```

---

## 6. Summary

### Current State
- ✅ 70% of pages use React Query to manage data freshness
- ✅ staleTime configuration has been uniformly optimized (10 minutes)
- ✅ Key pages have invalidate mechanisms

### To Be Improved
- ❌ 5 pages still use native fetch
- ❌ Some pages lack a refresh button
- ❌ Some hooks have inconsistent staleTime

### Goals
- 100% of pages use React Query
- Add a refresh button to all data-intensive pages
- Unify the staleTime configuration strategy

---

*End of report*
