# Rehab Assistant - Comprehensive Refactor Architecture Analysis Report

## Executive Summary

This report analyzes the overall architecture of the Rehab Assistant project and provides detailed implementation plans for three major transformation goals:

1. **Runna-style Dark Mode Design** - Shift from a light, fresh style to a professional, premium dark style
2. **React Query Migration** - Migrate from manual useState+useEffect management to React Query server-state management
3. **Skeleton Screen Loading System** - Create a unified loading-state experience for all pages

**Current Technical Status Assessment**:
- ✅ React Query is already installed (`@tanstack/react-query 5.17`) and configured (main.tsx)
- ✅ Skeleton component already exists (components/ui/Skeleton.tsx) but is unused
- ✅ Tailwind CSS + shadcn/ui already configured
- ❌ All 18 pages use useState + useEffect for manual data loading
- ❌ The skeleton screen component is not used by any page
- ❌ There is no unified data-loading pattern

---

## Part One: In-depth Analysis of the Current Architecture

### 1.1 Page Data Loading Pattern Analysis

**Current unified pattern** (all 18 pages use the same pattern):

```typescript
// Typical pattern - MyPlansPage.tsx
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

**Problem Identification**:

| Problem | Impact | Severity |
|------|------|--------|
| Duplicate code | 18 pages with ~90% identical loading logic | High |
| No caching | Re-fetches on every page switch | High |
| No deduplication | Opening multiple components simultaneously causes duplicate requests | Medium |
| Manual state management | loading/error/data managed separately | Medium |
| No background updates | Data does not auto-refresh | Low |

### 1.2 Page Inventory and Complexity Analysis

| Page | File Path | API Call Count | Complexity | Priority |
|------|----------|-----------|--------|--------|
| DashboardPage | `/pages/DashboardPage.tsx` | 2 | Low | P0 |
| MyPlansPage | `/pages/MyPlansPage.tsx` | 2 | Medium | P0 |
| ExercisesPage | `/pages/ExercisesPage.tsx` | 2 | Medium | P0 |
| CheckinsPage | `/pages/CheckinsPage.tsx` | 3 | Medium | P0 |
| CheckinHistoryPage | `/pages/CheckinHistoryPage.tsx` | 1 | Low | P1 |
| CheckinStatsPage | `/pages/CheckinStatsPage.tsx` | 1 | Low | P1 |
| PlanDetailPage | `/pages/PlanDetailPage.tsx` | 3+ | High | P0 |
| RehabPlanDetailPage | `/pages/RehabPlanDetailPage.tsx` | 2 | Medium | P1 |
| FitnessPlanDetailPage | `/pages/FitnessPlanDetailPage.tsx` | 2 | Medium | P1 |
| ProfilePage | `/pages/ProfilePage.tsx` | 3 | Medium | P1 |
| BodyMeasurementsPage | `/pages/BodyMeasurementsPage.tsx` | 2 | Medium | P2 |
| RecoveryEffectPage | `/pages/RecoveryEffectPage.tsx` | 2 | High | P1 |
| ExerciseResourcePage | `/pages/ExerciseResourcePage.tsx` | 1 | Low | P2 |
| NotificationSettingsPage | `/pages/NotificationSettingsPage.tsx` | 2 | Low | P2 |
| LoginPage | `/pages/LoginPage.tsx` | 1 | Low | - |
| RegisterPage | `/pages/RegisterPage.tsx` | 1 | Low | - |
| AdminDashboard | `/pages/admin/AdminDashboard.tsx` | 0 | Low | - |
| UserRehabTemplateDetailPage | `/pages/UserRehabTemplateDetailPage.tsx` | 1 | Medium | P2 |

### 1.3 API Client Analysis

**Current API File Structure**:

```
apps/web/src/lib/
├── api.ts                    # Base authentication API (login/register/logout/getMe)
├── rehab-plans.api.ts        # Rehab plans API
├── fitness-plans.api.ts      # Fitness plans API
├── resources.api.ts          # Template resources API
├── checkins.api.ts           # Check-in API
├── recovery-level.api.ts     # Recovery outcome API
├── body-measurements.api.ts  # Body measurements API
├── notifications.api.ts      # Notifications API
├── user.api.ts               # User API
├── exercises.api.ts          # Exercise movement API
├── admin.api.ts              # Admin backend API
└── localization.ts           # Internationalization helpers
```

**Problem**: Each API file has duplicate `getOptions` and `handleResponse` functions

### 1.4 Component Analysis

**UI Components** (components/ui/):
- Card.tsx - Card container (used by all pages)
- Button.tsx - Button component
- Input.tsx - Input field
- Skeleton.tsx - Skeleton screen (exists but unused)
- Loading.tsx - Global loading
- Sheet.tsx - Side drawer
- 15+ other components

**Problem**: The Card component has a complex nested structure (CardHeader/CardTitle/CardContent); the Runna style requires simplification

---

## Part Two: Runna-style Dark Mode Design Implementation

### 2.1 Color System Comparison

| Element | Current Color (Light) | Runna Color (Dark) | CSS Variable |
|------|----------------|------------------|----------|
| Page background | `oklch(0.98 0.01 240)` | `#121212` | `--background` |
| Card background | `oklch(1 0 0)` (pure white) | `#1E1E1E` | `--card` |
| Card border | `oklch(0.9 0.02 240)` | `#333333` | `--border` |
| Main heading | `oklch(0.2 0.02 240)` | `#FFFFFF` | `--foreground` |
| Subheading | `oklch(0.5 0.02 240)` | `#A0A0A0` | `--muted-foreground` |
| Primary color (buttons) | `oklch(0.65 0.2 250)` | Keep purple | `--primary` |

### 2.2 globals.css Transformation Plan

```css
/* Add a dark theme class on top of the existing :root */

.dark {
  /* Runna-style dark theme */
  --background: 0 0% 7%;        /* #121212 */
  --foreground: 0 0% 100%;       /* #FFFFFF */
  --card: 0 0% 12%;              /* #1E1E1E */
  --card-foreground: 0 0% 100%;
  --popover: 0 0% 12%;
  --popover-foreground: 0 0% 100%;
  --primary: 262 83% 58%;        /* Keep purple #7c3aed */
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
  --radius: 0.75rem;             /* 12px rounded corners */
}

/* Dark gradient background - replaces the current light gradient */
.dark .gradient-bg {
  background: linear-gradient(135deg, #121212 0%, #1a1a2e 100%);
}

/* Runna-style card - clean single-card design */
.dark .card-runna {
  @apply bg-[#1E1E1E] border border-[#333333] rounded-xl p-4;
  transition: all 0.2s ease;
}

.dark .card-runna:hover {
  @apply border-[#444444] bg-[#262626];
}

/* Remove the complex glassmorphism in favor of a clean border design */
.dark .glass {
  background: rgba(30, 30, 30, 0.8);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(51, 51, 51, 0.3);
}
```

### 2.3 Theme Switching Mechanism

**Approach**: Use localStorage + class switching

```typescript
// hooks/useTheme.ts (new)
import { useEffect, useState } from 'react'

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    // Read user preference from localStorage
    const saved = localStorage.getItem('theme')
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved)
      document.documentElement.classList.toggle('dark', saved === 'dark')
    } else {
      // Default to dark mode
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

## Part Three: React Query Migration Plan

### 3.1 Unified Hooks Architecture Design

Create standardized React Query hooks:

```
apps/web/src/hooks/
├── useTheme.ts              # Theme switching (new)
├── useRehabPlans.ts         # Rehab plan list (new)
├── useFitnessPlans.ts       # Fitness plan list (new)
├── useCheckins.ts           # Check-in data (new)
├── useUserProfile.ts        # User info (new)
├── useTemplateList.ts       # Template list (new)
└── index.ts                 # Unified export
```

### 3.2 Core Hooks Implementation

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
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useUpdateRehabPlanStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { status?: string } }) =>
      updateRehabPlanStatus(id, data),
    onSuccess: () => {
      // Invalidate the list cache to trigger a reload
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
    staleTime: 2 * 60 * 1000, // 2 minutes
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
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: false, // Do not retry on failure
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

### 3.3 Page Migration Mapping Table

| Page | Original Pattern | React Query Migration | Effort |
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

## Part Four: Skeleton Screen Loading System Design

### 4.1 Skeleton Screen Variant Design

Extend variants based on Skeleton.tsx:

```typescript
// components/ui/Skeleton.tsx (enhanced version)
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

// ... (keep the existing interface)
```

### 4.2 Page-level Skeleton Screen Components

Create dedicated skeleton screens for each complex page:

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

### 4.3 Skeleton Screen Usage Pattern

```typescript
// Page pattern after migration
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

  // Render content normally
  return (...)
}
```

---

## Part Five: Complete Implementation Checklist

### 5.1 Phase One: Base Architecture (P0 - 4 hours)

#### File Creation Checklist

| File | Type | Content | Priority |
|------|------|------|--------|
| `hooks/useTheme.ts` | New | Theme switching Hook | P0 |
| `hooks/useRehabPlans.ts` | New | Rehab plan React Query Hook | P0 |
| `hooks/useFitnessPlans.ts` | New | Fitness plan React Query Hook | P0 |
| `hooks/useCheckins.ts` | New | Check-in related Hooks | P0 |
| `hooks/index.ts` | New | Unified export | P0 |
| `components/skeletons/PlanListSkeleton.tsx` | New | Plan list skeleton | P0 |
| `components/skeletons/CardListSkeleton.tsx` | New | Generic card list skeleton | P0 |

#### CSS Transformation Checklist

| File | Change |
|------|------|
| `globals.css` | Add .dark theme variables, modify the dark version of .gradient-bg |

### 5.2 Phase Two: Core Page Migration (P0 - 8 hours)

| Page | Change | Estimated Time |
|------|------|----------|
| MyPlansPage.tsx | React Query + skeleton + dark mode adaptation | 1.5h |
| ExercisesPage.tsx | React Query + skeleton + dark mode adaptation | 1.5h |
| CheckinsPage.tsx | React Query + skeleton + dark mode adaptation | 1.5h |
| DashboardPage.tsx | React Query + skeleton + dark mode adaptation | 1h |
| PlanDetailPage.tsx | React Query + skeleton + dark mode adaptation | 2h |
| CheckinHistoryPage.tsx | React Query + skeleton + dark mode adaptation | 0.5h |

### 5.3 Phase Three: Secondary Page Migration (P1 - 6 hours)

| Page | Change | Estimated Time |
|------|------|----------|
| CheckinStatsPage.tsx | React Query + skeleton + dark mode adaptation | 0.5h |
| ProfilePage.tsx | React Query + skeleton + dark mode adaptation | 1h |
| BodyMeasurementsPage.tsx | React Query + skeleton + dark mode adaptation | 1h |
| RecoveryEffectPage.tsx | React Query + skeleton + dark mode adaptation | 1.5h |
| RehabPlanDetailPage.tsx | React Query + skeleton + dark mode adaptation | 1h |
| FitnessPlanDetailPage.tsx | React Query + skeleton + dark mode adaptation | 1h |

### 5.4 Phase Four: Remaining Pages and Optimization (P2 - 4 hours)

| Page/Task | Change | Estimated Time |
|-----------|------|----------|
| ExerciseResourcePage.tsx | React Query + skeleton + dark mode adaptation | 0.5h |
| NotificationSettingsPage.tsx | React Query + skeleton + dark mode adaptation | 0.5h |
| UserRehabTemplateDetailPage.tsx | React Query + skeleton + dark mode adaptation | 0.5h |
| AdminDashboard.tsx | Dark mode adaptation | 0.5h |
| Other Admin pages | Dark mode adaptation | 1h |
| Code review and testing | Comprehensive testing | 1h |

---

## Part Six: Technical Debt Cleanup

### 6.1 Eliminating Duplicate Code

**Current problem**: Each API file has duplicate `getOptions` and `handleResponse`

**Solution**: Create a unified HTTP client

```typescript
// lib/http.ts (new)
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

### 6.2 Unified Error Handling

**Current problem**: Error handling is not unified — some pages use alert, others use console.error

**Solution**: Create a unified error-handling Hook

```typescript
// hooks/useApiError.ts (new)
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

export function useApiError() {
  const { t } = useTranslation()

  const handleError = useCallback((error: unknown, defaultMessage?: string) => {
    const message = error instanceof Error
      ? error.message
      : defaultMessage || t('common.operationFailed')

    // A unified notification system can be added
    console.error('API Error:', message)
    return message
  }, [t])

  return { handleError }
}
```

---

## Part Seven: Testing Strategy

### 7.1 Unit Test Priorities

1. **React Query Hooks** - Test data fetching and caching logic
2. **Theme switching** - Test localStorage persistence
3. **Skeleton screen components** - Visual regression testing

### 7.2 End-to-end Test Scenarios

1. Page loading flow (show skeleton → data loading complete)
2. Theme switching flow (light ↔ dark)
3. Page switching flow (verify React Query cache takes effect)

---

## Part Eight: Effort Summary

| Phase | Content | Estimated Time | File Changes |
|------|------|----------|----------|
| P0 | Base architecture + core Hooks | 4h | 7 new |
| P0 | Core page migration (6 pages) | 8h | 6 modified |
| P1 | Secondary page migration (6 pages) | 6h | 6 modified |
| P2 | Remaining pages and optimization | 4h | 5 modified |
| - | Technical debt cleanup | 2h | 2 new |
| - | Testing and review | 2h | - |
| **Total** | | **26 hours** | **22 files** |

---

## Part Nine: Risks and Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|--------|------|----------|
| React Query learning curve | Medium | Low | Provide detailed Hook usage documentation |
| Incomplete dark mode color adaptation | High | Medium | Review page by page, use CSS variables |
| Skeleton screens increase code volume | Medium | Low | Create reusable skeleton components |
| Caching causes data to be out of sync | Low | Medium | Set staleTime reasonably, use invalidateQueries |

---

## Part Ten: Implementation Order Recommendation

### Recommended Order (to reduce risk)

1. **Step 1**: Create the base architecture (hooks + skeletons) - does not affect existing functionality
2. **Step 2**: Migrate one simple page (e.g. CheckinHistoryPage) - verify the approach is feasible
3. **Step 3**: Migrate core pages (MyPlansPage, ExercisesPage) - main user paths
4. **Step 4**: Migrate complex pages (PlanDetailPage) - handle edge cases
5. **Step 5**: Batch-migrate the remaining pages - scale up the implementation
6. **Step 6**: Code review and performance optimization - quality assurance

---

## Appendix A: File Inventory

### New Files (~15)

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
    └── http.ts (unified HTTP client)
```

### Modified Files (~18)

All page files + globals.css + main.tsx (optionally add theme initialization)

---

## Appendix B: Awaiting Instructions

This report is complete and awaits your instructions to begin implementation.

It is recommended to start from **Phase One: Base Architecture** and proceed step by step. After each phase, you can pause to evaluate and ensure the direction is correct.

If you need to adjust priorities or the implementation plan, please let me know at any time.
