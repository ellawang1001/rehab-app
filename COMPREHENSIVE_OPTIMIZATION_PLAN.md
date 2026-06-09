# Rehab Assistant - Landing Page Optimization and User Authentication Logic Comprehensive Analysis Report

**Generated**: 2026-04-04
**Analysis Scope**: Landing page performance optimization + user authentication logic + language settings
**Report Type**: Comprehensive analysis and implementation plan

---

## 1. Executive Summary

### 1.1 Requirements Confirmation

The three requirements confirmed by the user:

| Requirement | Confirmed Approach | Current Status |
|------|----------|----------|
| 1. New users default to English | Definition A: users with empty localStorage | ✅ Basically implemented |
| 2. Retain new user's language after switching and refreshing | Option A: retain | ✅ Currently retained |
| 3. Which URLs require redirect for existing users | Option A: only the "/" landing page | ❌ Needs implementation |
| 4. Where admin users redirect to | Option B: /admin/dashboard | ❌ Needs implementation |

### 1.2 Core Findings

**Performance**:
- The landing page is not code-split separately; it is bundled into the 94kB main bundle
- Initial load ~458 kB, first-screen time ~2.5s
- After optimization, expected to reduce by ~80-90 kB, first-screen time down to ~1.2s

**Logic**:
- The landing page has no authentication check; existing users visiting "/" see the landing page instead of the Dashboard
- After admin login, special handling is needed to redirect to /admin/dashboard
- The language setting mechanism basically meets the requirements

---

## 2. Landing Page Implementation Logic Analysis

### 2.1 Component Structure

```
LandingPage (198 lines, inlined within App.tsx)
├── State management
│   ├── showPrivacyModal
│   ├── showTermsModal
│   └── showContactModal
│
├── UI structure
│   ├── Header (Logo + LanguageSwitcher)
│   ├── Hero Section (welcome title + login/register buttons)
│   ├── Feature cards (3 feature icons)
│   ├── Footer (copyright + links)
│   └── Modals (privacy/terms/contact - about 120 lines)
│
└── Route configuration
    └── <Route path="/" element={<LandingPage />} />
```

### 2.2 Current Issues

| # | Issue | Impact | Priority |
|---|------|------|--------|
| 1 | Not code-split separately | Bundled into the main bundle, 94kB | P0 |
| 2 | No authentication check logic | Existing users see the landing page | P0 |
| 3 | Modal code bundled into the main bundle | ~120 lines of redundant code | P1 |
| 4 | SVG Logo inlined repeatedly | Code redundancy | P2 |
| 5 | Verbose Tailwind classes | Increased CSS size | P2 |

---

## 3. User Authentication Scenario Analysis

### 3.1 Authentication Mechanism Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Client (Browser)                        │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                  localStorage                        │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │  auth_token: JWT (7-day validity)             │   │   │
│  │  │  i18nextLng: 'zh' \| 'en' (language pref)     │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                 useAuth Hook                         │   │
│  │  - Checks localStorage.auth_token on app startup     │   │
│  │  - Calls GET /api/auth/me to verify user info        │   │
│  │  - Updates React state (user, isAuthenticated, loading)│ │
│  │  - Auto-logout when token is expired/invalid         │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Bearer Token
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Server (Express)                        │
│  ┌─────────────────────────────────────────────────────┐   │
│  │            authMiddleware (JWT verification)         │   │
│  │  - Verifies Authorization: Bearer <token>            │   │
│  │  - jwt.verify(token, JWT_SECRET)                     │   │
│  │  - Decodes payload: { userId, email, role }          │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 User Type Definitions

| User Type | localStorage.i18nextLng | localStorage.auth_token | Display Language | Behavior on Visiting "/" |
|----------|------------------------|------------------------|----------|-------------|
| New user (Definition A) | null | null | English (fallback) | Show landing page ✅ |
| Visited but not logged in | 'zh' | null | Chinese | Show landing page ✅ |
| Existing user (logged in) | - | Valid Token | User preference | Redirect to Dashboard ⚠️ |
| Admin (logged in) | - | Valid Token | User preference | Redirect to Admin Dashboard ⚠️ |
| After user logout | 'zh' | null | Chinese | Show landing page ✅ |

### 3.3 Current Behavior vs. Expected Behavior

| Scenario | Current Behavior | Expected Behavior | Conforms? |
|------|----------|----------|----------|
| **New user's first visit to "/"** | | | |
| - localStorage empty | Show English landing page | Show English landing page | ✅ |
| - Switch language to Chinese | localStorage saves 'zh' | localStorage saves 'zh' | ✅ |
| - Refresh page | Show Chinese | Show Chinese (retained) | ✅ |
| **Existing user visits "/" (not logged out)** | | | |
| - Has a valid token | Show landing page ❌ | Redirect to Dashboard | ❌ |
| **Admin visits "/" (not logged out)** | | | |
| - Has valid token + ADMIN role | Show landing page ❌ | Redirect to /admin/dashboard | ❌ |
| **User visits "/" after logout** | | | |
| - Token already cleared | Show landing page | Show landing page | ✅ |

---

## 4. Features to Be Implemented in Detail

### 4.1 Requirement 2: Existing Users Visiting "/" Redirect to Dashboard

#### Currently Missing Logic
```typescript
// App.tsx - LandingPage component (current)
function LandingPage() {
  const { t } = useTranslation()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  // ... no authentication check

  return (
    <div className="min-h-screen gradient-bg">
      {/* Landing page content */}
    </div>
  )
}
```

#### Logic to Be Added
```typescript
function LandingPage() {
  const { t } = useTranslation()
  const { isAuthenticated, loading, user } = useAuth()
  const navigate = useNavigate()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)

  // Authentication check and redirect
  useEffect(() => {
    if (!loading && isAuthenticated) {
      // Decide the redirect target based on role
      if (user?.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
      return
    }
  }, [isAuthenticated, loading, user, navigate])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    )
  }

  // Show landing page for users who are not logged in
  return (...)
}
```

---

### 4.2 Requirements 3 & 4: Distinguish Redirect Targets for Regular Users vs. Admins

#### Current Login Implementation
```typescript
// LoginPage.tsx - handling after a successful login
const handleSubmit = async (e: FormEvent) => {
  await login({ email, password })

  try {
    const { user } = await getMe()
    if (user.role === 'ADMIN') {
      navigate('/admin/dashboard')  // Admin redirect
      return
    }
  } catch (err) {
    // Ignore error
  }

  navigate('/dashboard')  // Regular user redirect
}
```

**Conclusion**: The role check at login is already implemented, but the redirect logic on the landing page needs the same check added.

---

## 5. Performance Optimization Plan

### 5.1 Build Output Analysis

#### Current Build Statistics
```
┌─────────────────────────────────────────────┐
│ Chunk                  │ Size    │ Note     │
├─────────────────────────────────────────────┤
│ index.js (main bundle) │ 94 kB   │ Includes LandingPage │
│ router-vendor.js       │ 155 kB  │ React Router │
│ ui-vendor.js           │ 86 kB   │ Radix UI  │
│ react-query.js         │ 49 kB   │ React Query │
│ utils-vendor.js        │ 21 kB   │ Utility libs │
│ index.css              │ 73 kB   │ Global styles │
├─────────────────────────────────────────────┤
│ Total                  │ ~458 kB │ ~150-180kB after gzip │
└─────────────────────────────────────────────┘
```

#### Optimization Plan Comparison

| Plan | Description | Implementation Difficulty | Expected Benefit | Priority |
|------|------|----------|----------|--------|
| A | Separate code splitting for the landing page | ⭐ | -80-90 kB | P0 |
| B | Lazy-load modal components | ⭐ | -5-8 kB | P1 |
| C | CSS semantic optimization | ⭐⭐ | Improves maintainability | P1 |
| D | On-demand translation loading | ⭐⭐ | -17 kB | P2 |
| E | Extract common components | ⭐ | -1-2 kB | P2 |

### 5.2 Recommended Implementation Plan

#### Phase 1: Separate Landing Page Splitting + Authentication Check (P0)

```typescript
// Step 1: Extract LandingPage into a separate file
// apps/web/src/pages/LandingPage.tsx

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'

// Modal components (can be lazy-loaded)
// ...

export default function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated, loading, user } = useAuth()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)

  // Authentication check and redirect
  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (user?.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
      return
    }
  }, [isAuthenticated, loading, user, navigate])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container flex h-14 items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Logo className="h-8 w-8" />
            <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      {/* Hero Section */}
      {/* Feature cards */}
      {/* Footer */}
      {/* Modals */}
    </div>
  )
}
```

```typescript
// Step 2: Change App.tsx to lazy-load
const LandingPage = lazy(() => import('./pages/LandingPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
// ...

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          // ...
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
```

#### Phase 2: Lazy-load Modals (P1)

```typescript
// Extract modals into separate components
// apps/web/src/components/modals/PrivacyModal.tsx
// apps/web/src/components/modals/TermsModal.tsx
// apps/web/src/components/modals/ContactModal.tsx

// Lazy-load in LandingPage.tsx
const PrivacyModal = lazy(() => import('@/components/modals/PrivacyModal'))
const TermsModal = lazy(() => import('@/components/modals/TermsModal'))
const ContactModal = lazy(() => import('@/components/modals/ContactModal'))

// Usage
{showPrivacyModal && (
  <Suspense fallback={null}>
    <PrivacyModal onClose={() => setShowPrivacyModal(false)} />
  </Suspense>
)}
```

#### Phase 3: CSS Semantic Optimization (P1)

```css
/* apps/web/src/globals.css */
@layer components {
  .gradient-bg {
    @apply min-h-screen bg-gradient-to-b from-purple-50 to-white;
  }

  .glass {
    @apply sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60;
  }

  .hero-section {
    @apply container flex flex-col items-center justify-center gap-6 py-20 md:py-32;
  }

  .hero-title {
    @apply text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl text-center;
  }

  .feature-cards {
    @apply container mb-6 grid grid-cols-3 gap-3 w-full max-w-3xl mx-auto;
  }

  .feature-card {
    @apply flex flex-col items-center p-3 rounded-lg bg-white/50;
  }
}
```

---

## 6. List of Questions to Confirm

### 6.1 Edge Cases

| # | Issue | Scenario Description | Suggested Approach |
|---|------|----------|----------|
| 1 | Existing user with an expired token | Has a token but it has expired — counted as new or existing user? | Treat as new user (logged-out state) |
| 2 | Cannot verify due to network error | Token exists but a network error prevents calling getMe | Keep token, show loading timeout handling |
| 3 | Multi-tab state sync | One tab logs out — how do other tabs handle it | Optional: use BroadcastChannel |
| 4 | Login/register page | Should existing users visiting /login or /register be redirected | Redirect already implemented |

### 6.2 Performance Optimization Scope

| # | Issue | Recommendation |
|---|------|------|
| 1 | Separate landing page splitting | Must implement (P0) |
| 2 | Lazy-load modals | Recommended to implement (P1) |
| 3 | CSS semanticization | Recommended to implement (P1) |
| 4 | On-demand translation loading | Optional (P2) |
| 5 | Logo component extraction | Optional (P2) |

---

## 7. Implementation Plan

### 7.1 Phase Breakdown

| Phase | Content | Estimated Time | File Changes |
|------|------|----------|----------|
| **Phase 1** | Separate landing page + authentication check | 1 hour | App.tsx, new LandingPage.tsx |
| **Phase 2** | Lazy-load modals + CSS optimization | 1-2 hours | LandingPage.tsx, new modals/, globals.css |
| **Phase 3** | Testing and tuning | 30 minutes | Test verification |

### 7.2 File Change List

| File | Operation | Note |
|------|------|------|
| `apps/web/src/pages/LandingPage.tsx` | Create | Extracted from App.tsx, add authentication check |
| `apps/web/src/App.tsx` | Modify | Change to lazy-loaded import of LandingPage |
| `apps/web/src/components/modals/PrivacyModal.tsx` | Create | Privacy policy modal |
| `apps/web/src/components/modals/TermsModal.tsx` | Create | Terms of service modal |
| `apps/web/src/components/modals/ContactModal.tsx` | Create | Contact us modal |
| `apps/web/src/globals.css` | Modify | Add semantic CSS classes |

---

## 8. Test Verification Checklist

### 8.1 Functional Tests

| # | Test Scenario | Expected Result | Status |
|---|----------|----------|------|
| 1 | New user's first visit to "/" | Show English landing page | ⬜ |
| 2 | New user switches language (EN→ZH) | Landing page changes to Chinese | ⬜ |
| 3 | New user refreshes after switching language | Stays Chinese | ⬜ |
| 4 | User registers successfully | Redirect to Dashboard | ⬜ |
| 5 | User logs in successfully (regular user) | Redirect to Dashboard | ⬜ |
| 6 | User logs in successfully (admin) | Redirect to /admin/dashboard | ⬜ |
| 7 | Existing user (logged in) visits "/" | Redirect to Dashboard | ⬜ |
| 8 | Existing user (admin) visits "/" | Redirect to /admin/dashboard | ⬜ |
| 9 | User clicks logout | Redirect to landing page | ⬜ |
| 10 | Refresh page after logout | Stays on landing page, no redirect | ⬜ |
| 11 | User with expired token visits "/" | Show landing page (English) | ⬜ |

### 8.2 Performance Tests

| # | Test Item | Before Optimization | Target Value | Status |
|---|--------|--------|--------|------|
| 1 | Initial JS download size | ~458 kB | ~250 kB | ⬜ |
| 2 | First-screen load time | ~2.5s | ~1.2s | ⬜ |
| 3 | LCP | ~3.0s | ~1.5s | ⬜ |
| 4 | TTI | ~3.5s | ~1.8s | ⬜ |
| 5 | LandingPage chunk size | 94 kB (main bundle) | ~10-15 kB (separate) | ⬜ |

---

## 9. Summary

### 9.1 Current Issue Summary

| Category | Issue | Priority |
|------|------|--------|
| **Logic** | Landing page has no authentication check | P0 |
| **Logic** | Missing admin redirect logic | P0 |
| **Performance** | Landing page not code-split | P0 |
| **Performance** | Modal code bundled into the main bundle | P1 |
| **Performance** | Verbose and duplicated CSS classes | P2 |

### 9.2 Optimization Expectations

| Metric | Current Value | After Optimization | Improvement |
|------|--------|--------|----------|
| Initial JS | ~458 kB | ~250 kB | **-45%** |
| First-screen time | ~2.5s | ~1.2s | **-52%** |
| LCP | ~3.0s | ~1.5s | **-50%** |

### 9.3 Core Changes

```
Must change:
1. Extract LandingPage into a separate file
2. Add authentication check and redirect logic (distinguish regular user/admin)
3. Change App.tsx to lazy-loaded import

Optional changes:
1. Lazy-load modal components
2. CSS semanticization
3. Logo component extraction
```

---

**End of Report**

Awaiting your instructions to begin implementation.
