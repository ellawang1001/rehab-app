# Requirements Analysis Report: User Language and Routing Logic Optimization

**Analysis Date**: 2026-04-04  
**Requirement Source**: Three requirements raised by the user

---

## I. Requirements Understanding

### Original Requirements

1. **New users should see the English version by default**
2. **Existing users who have not actively logged out should be redirected directly to the dashboard page**
3. **Existing users who have clicked logout should go to the landing page**

---

## II. Analysis of Current Implementation

### 2.1 Language Setting Mechanism

#### Current Implementation (i18n.ts)
```typescript
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',  // Default English
    debug: false,
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage'],  // Only detect localStorage
      caches: ['localStorage']
    }
  })
```

**Issues**:
- `fallbackLng: 'en'` already sets the default to English
- But `detection.order: ['localStorage']` prioritizes detecting localStorage
- If `i18nextLng` exists in localStorage, that value is used instead of the default English
- **When a new user visits for the first time, if localStorage is empty, the fallbackLng 'en' is used**

#### Current Behavior
| User Type | localStorage.i18nextLng | Display Language |
|----------|------------------------|----------|
| New user (first visit) | null | English (fallbackLng) ✅ |
| Existing user (has visited) | 'zh' | Chinese |
| Existing user (has visited) | 'en' | English |

**Conclusion**: Requirement 1 is partially implemented, but the definition of "new user" needs to be confirmed

---

### 2.2 Existing User Routing Redirect Mechanism

#### Current Implementation (useAuth.ts)
```typescript
// Initialize authentication state when the app starts
useEffect(() => {
  if (authInitialized) {
    setLoading(false)
    return
  }

  const initAuth = async () => {
    const token = getAuthToken()  // localStorage.getItem('auth_token')
    if (token) {
      try {
        const { user } = await getMe()
        setUser(user)
        authUser = user
        // Set the UI language based on the user's language preference
        if (user.languagePreference === 'EN') {
          i18n.changeLanguage('en')
        } else {
          i18n.changeLanguage('zh')
        }
      } catch (err) {
        // Clear when the token is expired/invalid, retain on network error
        const errorMessage = err instanceof Error ? err.message : ''
        if (errorMessage.includes('过期') || 
            errorMessage.includes('无效') ||
            errorMessage.includes('Token') || 
            errorMessage.includes('Unauthorized')) {
          logoutApi()
          authUser = null
        } else {
          console.warn('验证用户信息失败，但保留登录状态:', err)
        }
      }
    }
    authInitialized = true
    setLoading(false)
  }

  initAuth()
}, [])
```

#### Current Behavior (using DashboardPage as an example)
```typescript
// DashboardPage.tsx
const { user, isAuthenticated, loading: authLoading } = useAuth()

// Show loading while authentication is in progress
if (authLoading) {
  return <div>Verifying user...</div>
}

// Redirect to login page if not logged in
if (!isAuthenticated) {
  navigate('/login')
  return null
}

// Render Dashboard if logged in
return <DashboardContent />
```

**Issues**:
- Existing user has a token → useAuth verifies successfully → isAuthenticated = true
- DashboardPage checks isAuthenticated = true → renders content ✅
- **But the landing page (/) has no redirect logic; existing users visiting "/" still see the landing page** ❌

---

### 2.3 Logout Implementation

#### Current Implementation (useAuth.ts)
```typescript
const logout = useCallback(() => {
  logoutApi()         // localStorage.removeItem('auth_token')
  setUser(null)
  authUser = null
  authInitialized = false
  setError(null)
}, [])
```

#### Current Implementation (ProfilePage.tsx)
```typescript
const handleLogout = () => {
  logout()
  window.location.href = '/'  // Hard redirect to the landing page
}
```

**Conclusion**: Requirement 3 is implemented ✅

---

## III. Detailed Requirements Analysis

### Requirement 1: New users default to English version

#### Requirement Interpretation
- The definition of "new user" needs clarification:
  - **Definition A**: A user who has never visited the site (localStorage is empty)
  - **Definition B**: A user who has never registered/logged in (no auth_token)
  - **Definition C**: All users visiting the landing page for the first time

#### Current Behavior Analysis

| Scenario | localStorage.i18nextLng | localStorage.auth_token | Display Language | Meets Requirement |
|------|------------------------|------------------------|----------|-------------|
| First visit (brand new user) | null | null | English (fallback) | ✅ Yes |
| Has visited but not logged in | 'zh' (switched before) | null | Chinese | ❌ No |
| Has visited but not logged in | 'en' (switched before) | null | English | ✅ Yes |
| Logged-in user | - | JWT Token | User preference | ✅ Yes |

#### Problem Points

**Issue 1**: "New user" definition is ambiguous
- If a user previously visited and switched the language but is not logged in, do they count as a new user or an existing user?
- Current implementation: As long as localStorage.i18nextLng has a value, that value is used

**Issue 2**: Persistence of language switching
- The user switches language on the landing page → saved to localStorage
- Refresh the page → the language is retained
- This may not be the "default English" behavior the user expects

#### Recommended Implementation

**Plan A**: Strict new-user definition (localStorage completely empty)
```typescript
// i18n.ts - modify detection order
detection: {
  order: ['localStorage'],
  caches: ['localStorage'],
  // Only use fallbackLng when localStorage is empty
}
// Already implemented: use fallbackLng 'en' when localStorage is empty
```
**Conclusion**: The current implementation already conforms to Plan A

**Plan B**: Not-logged-in user = new user (ignore language switching history)
```typescript
// Decide language based on login status
const { isAuthenticated } = useAuth()

useEffect(() => {
  if (!isAuthenticated) {
    // Force English for not-logged-in users
    i18n.changeLanguage('en')
  }
}, [isAuthenticated])
```

**Plan C**: Based on the user's explicit preference (recommended)
```typescript
// Keep the current implementation:
// 1. localStorage.i18nextLng takes priority
// 2. Use fallbackLng 'en' when empty
// 3. Logged-in users follow user.languagePreference
```

---

### Requirement 2: Existing users who have not actively logged out go directly to the Dashboard

#### Requirement Interpretation
- Definition of "existing user": there is a valid auth_token in localStorage
- "Has not actively logged out": the token still exists and is valid
- "Go directly to the dashboard": automatically redirect to the Dashboard when visiting "/" or other pages

#### Current Behavior Analysis

| Scenario | Visited URL | localStorage.auth_token | useAuth Verification Result | Actual Redirect | Meets Requirement |
|------|---------|------------------------|-----------------|---------|-------------|
| Existing user visits / | / | Valid | isAuthenticated = true | Shows landing page ❌ | ❌ No |
| Existing user visits /login | /login | Valid | isAuthenticated = true | Redirects to /dashboard ✅ | ✅ Yes |
| Existing user visits /dashboard | /dashboard | Valid | isAuthenticated = true | Shows Dashboard ✅ | ✅ Yes |
| Existing user visits other pages | /my-plans | Valid | isAuthenticated = true | Shows page content ✅ | ✅ Yes |

#### Problem Points

**Issue 1**: The landing page (/) has no redirect logic
```typescript
// App.tsx - landing page route
<Route path="/" element={<LandingPage />} />  // ❌ No authentication check

// The LandingPage component also has no authentication check
function LandingPage() {
  // No check on isAuthenticated
  // No redirect logic
  return (...)
}
```

**Issue 2**: Inconsistent patterns for protected pages
```typescript
// DashboardPage - has authentication check
if (!isAuthenticated) {
  navigate('/login')
  return null
}

// MyPlansPage - has authentication check
if (!isAuthenticated) {
  return <LoginRequiredCard />
}

// LandingPage - no authentication check ❌
// Existing users visiting the landing page see the landing page content instead of being redirected
```

#### Recommended Implementation

**Plan A**: Add an authentication check to the landing page (recommended)
```typescript
// LandingPage component in App.tsx
function LandingPage() {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  
  useEffect(() => {
    if (!loading && isAuthenticated) {
      // Redirect logged-in users to the Dashboard
      navigate('/dashboard')
      return
    }
  }, [isAuthenticated, loading, navigate])
  
  if (loading) {
    return <Loading />
  }
  
  return (...) // Landing page content
}
```

**Plan B**: Add a guard at the routing layer
```typescript
// App.tsx - create a ProtectedRoute component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/dashboard')
      return
    }
  }, [isAuthenticated, loading, navigate])
  
  if (loading) return <Loading />
  return <>{children}</>
}

// Usage
<Route path="/" element={
  <ProtectedRoute>
    <LandingPage />
  </ProtectedRoute>
} />
```

**Plan C**: Root route redirect
```typescript
// App.tsx - root route redirects directly
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <ScrollToTop />
        <Routes>
          {/* Root path redirects based on login status */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          // ...
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

// RootRedirect component
function RootRedirect() {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  
  useEffect(() => {
    if (!loading) {
      navigate(isAuthenticated ? '/dashboard' : '/landing')
    }
  }, [isAuthenticated, loading, navigate])
  
  return <Loading />
}
```

---

### Requirement 3: Existing users who click logout go to the landing page

#### Requirement Interpretation
- After the user actively logs out, they should return to the landing page (rather than the login page)

#### Current Behavior Analysis

```typescript
// ProfilePage.tsx - logout handling
const handleLogout = () => {
  logout()
  window.location.href = '/'  // ✅ Hard redirect to the landing page
}
```

| Scenario | Action | Current Behavior | Meets Requirement |
|------|------|----------|-------------|
| Logout on Profile page | Click "Log Out" | window.location.href = '/' ✅ | ✅ Yes |
| Logout on other pages | Call logout() | Clears token, manual redirect needed | ⚠️ Depends on the caller |

#### Problem Points

**Issue 1**: The logout() function itself does not handle redirection
```typescript
// useAuth.ts
const logout = useCallback(() => {
  logoutApi()         // Only clears localStorage
  setUser(null)
  authUser = null
  authInitialized = false
  // ❌ No redirect logic
}, [])
```

**Issue 2**: Page state after logout
- If the user clicks logout on the Dashboard → redirected to the landing page ✅
- But if the landing page has an authentication check (the implementation for Requirement 2), what happens?

#### Potential Conflict

```
User clicks logout → window.location.href = '/' 
                → Landing page loads 
                → useAuth initialization check 
                → auth_token has been cleared 
                → isAuthenticated = false 
                → Landing page displays normally ✅
```

**Conclusion**: The current implementation meets Requirement 3 and does not conflict with the implementation of Requirement 2

---

## IV. Complete User Flow Analysis

### Flow 1: New user's first visit

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User opens the app and visits "/"                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. i18n initialization                                        │
│    localStorage.i18nextLng = null                            │
│    → Use fallbackLng 'en'                                    │
│    → Landing page displays in English ✅                     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. useAuth initialization                                     │
│    localStorage.auth_token = null                            │
│    → isAuthenticated = false                                 │
│    → landing = true                                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Landing page displays normally (English UI)               │
│    - Welcome title                                           │
│    - Login/Register buttons                                  │
│    - Feature cards                                           │
└─────────────────────────────────────────────────────────────┘
```

### Flow 2: Existing user's visit (not logged out)

#### Current Behavior
```
┌─────────────────────────────────────────────────────────────┐
│ 1. User opens the app and visits "/"                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. useAuth initialization                                     │
│    localStorage.auth_token = JWT Token                       │
│    → Call GET /api/auth/me                                   │
│    → Verification succeeds                                   │
│    → setUser(user)                                           │
│    → isAuthenticated = true ✅                               │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Landing page displays ❌                                   │
│    - Current implementation: landing page displays normally, no redirect │
│    - Problem: existing user sees the landing page instead of the Dashboard ❌ │
└─────────────────────────────────────────────────────────────┘
```

#### Expected Behavior (Requirement 2)
```
┌─────────────────────────────────────────────────────────────┐
│ 3. Landing page checks authentication state                   │
│    isAuthenticated = true                                    │
│    → navigate('/dashboard')                                  │
│    → Redirect to Dashboard ✅                                │
└─────────────────────────────────────────────────────────────┘
```

### Flow 3: Existing user logout

```
┌─────────────────────────────────────────────────────────────┐
│ 1. User clicks "Log Out" on the Profile page                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. handleLogout() executes                                    │
│    logout()                                                   │
│    → localStorage.removeItem('auth_token')                   │
│    → setUser(null)                                            │
│    → isAuthenticated = false                                 │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. window.location.href = '/'                                │
│    → Hard redirect to the landing page                       │
│    → Landing page displays normally (user logged out) ✅     │
└─────────────────────────────────────────────────────────────┘
```

---

## V. Issues and Omissions Found

### Issues Summary

| # | Issue | Impact | Priority |
|---|------|------|--------|
| 1 | "New user" definition is ambiguous | May lead to misunderstanding of the requirement | P1 |
| 2 | Landing page has no authentication check | Existing users visiting "/" see the landing page instead of the Dashboard | P0 |
| 3 | logout() function has no redirect logic | Relies on the caller to handle the redirect | P2 |
| 4 | Language setting may conflict with user preference | After a not-logged-in user switches language and refreshes, the language is retained | P2 |

### Requirement Omissions

#### Omission 1: New user's language switching behavior
- A new user switches the language on the landing page (English→Chinese)
- Then the user registers/logs in
- **Question**: What language should the UI be after successful registration?
  - Option A: The user's language preference (user.languagePreference)
  - Option B: The language the user switched to on the landing page
  - Option C: Default English

**Current implementation**: After successful registration/login, use user.languagePreference

#### Omission 2: Existing user visiting a non-landing page
- An existing user directly visits /my-plans (rather than "/")
- **Current behavior**: The page content displays normally ✅
- **Whether the requirement covers this**: The requirement only mentions "redirect to dashboard" but does not specify which URL triggers the redirect

#### Omission 3: Existing user with an expired token
- localStorage.auth_token exists but has expired
- useAuth verification fails → clears the token → isAuthenticated = false
- **Question**: Does this type of user count as an "existing user" or a "new user"?
  - By the literal meaning of the requirement: has a token = existing user
  - By actual state: logged out = new user

**Recommendation**: Requirement 2 should be clarified as "a user with a **valid** token in localStorage"

#### Omission 4: Admin users
- After an admin logs in, they are redirected to /admin/dashboard
- After an admin logs out, they are redirected to the landing page
- **Question**: When an admin visits again (not logged out), where should they be redirected?
  - Option A: /dashboard (regular user Dashboard)
  - Option B: /admin/dashboard (admin Dashboard)

**Current implementation**: The role is checked and redirected at login, but there is no role check when visiting "/"

---

## VI. Recommended Implementation Plan

### Core Change: Landing page authentication check

```typescript
// LandingPage component in App.tsx
function LandingPage() {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  
  // Redirect logged-in users to the Dashboard
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/dashboard', { replace: true })
      return
    }
  }, [isAuthenticated, loading, navigate])
  
  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    )
  }
  
  // Show the landing page to not-logged-in users
  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      {/* Landing page content */}
    </div>
  )
}
```

### Optional Change: Unified handling in the logout function

```typescript
// useAuth.ts
const logout = useCallback(() => {
  logoutApi()
  setUser(null)
  authUser = null
  authInitialized = false
  setError(null)
  
  // Optional: unified redirect to the landing page
  // But ProfilePage currently handles the redirect; adding it here may cause a double redirect
  // window.location.href = '/'
}, [])
```

---

## VII. Requirement Confirmation Checklist

Before starting the implementation, it is recommended to confirm the following questions:

### Requirement 1: New users default to English
- [ ] What is the definition of "new user"?
  - [ ] Has never visited the site (localStorage is empty)
  - [ ] Not-logged-in user
  - [ ] First visit to the landing page
- [ ] If the user switches the language on the landing page and refreshes, is the language retained?
- [ ] After a user successfully registers/logs in, which language setting takes priority?
  - [ ] The user's languagePreference
  - [ ] The language switched on the landing page

### Requirement 2: Existing users redirect to Dashboard
- [ ] What is the definition of "existing user"?
  - [ ] localStorage has a valid token
  - [ ] isAuthenticated = true
- [ ] Which URLs require a redirect?
  - [ ] Only "/" (landing page)
  - [ ] All public pages (landing page, login page, register page)
  - [ ] All pages (including protected pages)
- [ ] Where should an admin user be redirected?
  - [ ] /dashboard
  - [ ] /admin/dashboard

### Requirement 3: Logout goes to the landing page
- [ ] The current implementation already meets the requirement; does it need adjustment?
- [ ] Is it necessary to have the logout() function handle the redirect uniformly?

---

## VIII. Summary

### Current Implementation Status

| Requirement | Current Status | Needs Change |
|------|----------|----------|
| 1. New users default to English | ✅ Basically implemented (fallbackLng: 'en') | Need to confirm "new user" definition |
| 2. Existing users redirect to Dashboard | ❌ Not implemented (landing page has no authentication check) | Need to add an authentication check |
| 3. Logout goes to landing page | ✅ Implemented (ProfilePage.handleLogout) | No change needed |

### Files That Must Be Changed

| File | Change Content |
|------|----------|
| `apps/web/src/App.tsx` | Add authentication check and redirect logic to the LandingPage component |

### Files That May Be Changed

| File | Change Content |
|------|----------|
| `apps/web/src/hooks/useAuth.ts` | Add redirect logic to the logout function (optional) |
| `apps/web/src/i18n.ts` | Adjust language detection logic (if the "new user" definition needs to change) |

---

**End of report**

Awaiting your instructions to confirm the requirement details and begin implementation.
