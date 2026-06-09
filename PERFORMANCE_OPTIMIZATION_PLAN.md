# Rehab Assistant - Performance Optimization Implementation Plan

## Problem Diagnosis

### Current State
- **Main Bundle**: 627KB (gzip 176KB)
- **Code Splitting**: None - all pages bundled into a single file
- **Lazy Loading**: None - all 21 pages statically imported
- **Initial Load**: About 2-3 seconds (production environment)

### Core Issues
1. All page components in `App.tsx` are statically imported
2. `React.lazy()` is not used for route-level code splitting
3. Vite is not configured with `manualChunks` to separate vendor code
4. Hooks are uniformly exported from `hooks/index.ts`, breaking tree-shaking

---

## Optimization Plan (by priority)

### P0 - Route-Level Lazy Loading ( React.lazy )

**Refactor App.tsx** to change static imports into dynamic imports:

```tsx
// Before
import DashboardPage from './pages/DashboardPage'

// After
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
```

**Full refactor code at**: `apps/web/src/App.tsx.optimized`

### P0 - Vite Code Splitting Configuration

**Modify `vite.config.ts`** to add `manualChunks` configuration:

```ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'react-vendor': ['react', 'react-dom', 'react-router-dom'],
        'react-query': ['@tanstack/react-query'],
        'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-select'],
        'utils-vendor': ['date-fns', 'zod', 'axios'],
        'charts': ['recharts'],
      },
    },
  },
}
```

### P1 - Optimize Hooks Imports

**Before (inefficient):**
```tsx
import { useRehabTemplates, useFitnessPlans } from '@/hooks'
```

**After (recommended):**
```tsx
import { useRehabTemplates } from '@/hooks/useTemplateList'
import { useUserFitnessPlans } from '@/hooks/useFitnessPlans'
```

---

## Expected Results

| Metric | Before | After | Improvement |
|------|--------|--------|------|
| Initial JS | 627KB | 80-120KB | ↓ 85% |
| First Screen Time | ~2.5s | ~0.8s | ↓ 68% |
| Page Switching | Laggy | Smooth | Significant improvement |

### Bundle Structure After Splitting

```
assets/
├── index.js           # Entry (~50KB)
├── LoginPage.js       # Lazy-loaded page
├── DashboardPage.js   # Lazy-loaded page
├── react-vendor.js    # React core (~45KB)
├── react-query.js     # React Query (~25KB)
├── ui-vendor.js       # Radix UI (~35KB)
└── utils-vendor.js    # Utility libraries (~40KB)
```

---

## Implementation Steps

### Step 1: Refactor App.tsx (30 minutes)
1. Change all page imports to `lazy()`
2. Add `Suspense` wrapping `Routes`
3. Create a unified `PageLoader` component

### Step 2: Configure Vite (15 minutes)
1. Modify `vite.config.ts`
2. Add `manualChunks` configuration
3. Rebuild and test

### Step 3: Optimize Hooks (optional, 30 minutes)
1. Remove the unified export from `hooks/index.ts`
2. Update import statements in each page

---

## Verification Methods

### Build Analysis
```bash
cd apps/web
npm run build
```

Check the output:
- Confirm multiple chunk files are generated
- Check whether vendor files are independent

### Lighthouse Testing
1. Open Chrome DevTools → Lighthouse
2. Run the performance test
3. Compare scores before and after optimization

### Network Panel
1. Open the Network panel
2. Refresh the page
3. Confirm only necessary chunks are loaded
4. Observe new requests when switching routes

---

## Notes

1. **Suspense fallback**: Ensure the loading state has a skeleton screen
2. **Error boundaries**: Lazy-loaded components need error boundary handling
3. **Preloading**: High-frequency pages can use `preload` to load ahead of time
4. **SEO**: The landing page (LandingPage) is not recommended for lazy loading

---

Generated: 2026-04-03
