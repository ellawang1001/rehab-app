# User Authentication Scenario Implementation Logic Analysis Report

**Analysis Date**: 2026-04-04
**Analysis Scope**: Frontend authentication flow, localStorage storage, route guards

---

## 1. Authentication Mechanism Overview

### 1.1 Authentication Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client (Browser)                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    localStorage                          │   │
│  │  ┌─────────────────────────────────────────────────┐    │   │
│  │  │  auth_token: JWT (7-day validity)                 │    │   │
│  │  └─────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   useAuth Hook                          │   │
│  │  - Checks localStorage.auth_token on app startup         │   │
│  │  - Calls GET /api/auth/me to verify user info            │   │
│  │  - Updates React state (user, isAuthenticated, loading)  │   │
│  │  - Auto-logout when token is expired/invalid             │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Bearer Token
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Server (Express)                          │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              authMiddleware (JWT verification)           │   │
│  │  - Verifies Authorization: Bearer <token>                │   │
│  │  - jwt.verify(token, JWT_SECRET)                         │   │
│  │  - Decodes payload: { userId, email, role }              │   │
│  │  - Attaches req.user = decoded                           │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 Core Code Files

| File | Role | Lines |
|------|------|------|
| `apps/web/src/hooks/useAuth.ts` | Authentication state management Hook | 164 lines |
| `apps/web/src/lib/api.ts` | API client + Token management | 160 lines |
| `apps/api/src/middleware/auth.middleware.ts` | JWT verification middleware | 50 lines |
| `apps/api/src/utils/token.ts` | Token generation/verification utilities | 71 lines |
| `apps/web/src/pages/LoginPage.tsx` | Login page | 147 lines |
| `apps/web/src/pages/RegisterPage.tsx` | Registration page | 168 lines |

---

## 2. User Scenario Analysis

### Scenario 1: First-time New User (never registered)

#### User Behavior Path
```
User opens app → Landing page (/) → Clicks "Register" → Registration page → Fills in info → Submits
→ Registration succeeds → token stored in localStorage → Redirect to Dashboard
```

#### Implementation Logic Flow

```tsx
// 1. User opens the app, visits /
// App.tsx - Landing page does not require login
<Route path="/" element={<LandingPage />} />

// 2. User clicks the register button
<a href="/register">Register</a>

// 3. RegisterPage.tsx executes
const { register, error: authError } = useAuth()

// useAuth.ts initialization
let authInitialized = false
let authUser: User | null = null

// On component mount
useEffect(() => {
  const token = getAuthToken()  // localStorage.getItem('auth_token')
  if (token) {
    // New user has no token, skip verification
  }
  authInitialized = true
  setLoading(false)
}, [])

// 4. User fills in the registration form and submits
const handleSubmit = async (e: FormEvent) => {
  e.preventDefault()
  const { user, token } = await registerApi({
    email,
    password,
    name,
    language: i18n.language === 'en' ? 'EN' : 'ZH'
  })

  // 5. Save token to localStorage
  setAuthToken(token)  // localStorage.setItem('auth_token', token)

  // 6. Update authentication state
  setUser(user)
  authUser = user
  authInitialized = true

  // 7. Set UI language
  if (user.languagePreference === 'EN') {
    i18n.changeLanguage('en')
  } else {
    i18n.changeLanguage('zh')
  }

  // 8. Redirect to home
  navigate('/')
}
```

#### State Changes
| Stage | localStorage.auth_token | isAuthenticated | loading |
|------|------------------------|-----------------|---------|
| Initial | null | false | true → false |
| Registering | null | false | false |
| Registration succeeded | JWT Token | true | false |

#### Key Code
```typescript
// apps/web/src/hooks/useAuth.ts - register function
const register = useCallback(async (data: RegisterData) => {
  setError(null)
  try {
    const { user, token } = await registerApi(data)
    setAuthToken(token)      // ← Save token
    setUser(user)            // ← Update state
    authUser = user
    authInitialized = true   // ← Mark as initialized

    // Set UI language
    if (user.languagePreference === 'EN') {
      i18n.changeLanguage('en')
    } else {
      i18n.changeLanguage('zh')
    }
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Registration failed')
    throw err
  }
}, [])
```

---

### Scenario 2: Already Logged-in User (page refresh / reopen app)

#### User Behavior Path
```
User opens app → useAuth initializes → Checks localStorage → Finds token
→ Calls GET /api/auth/me → Verification succeeds → Automatically stays logged in
```

#### Implementation Logic Flow

```tsx
// 1. App starts, useAuth Hook initializes
export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(() => authUser)
  const [loading, setLoading] = useState(!authInitialized)

  // 2. Check login state
  useEffect(() => {
    if (authInitialized) {
      // Already initialized, return directly
      setLoading(false)
      return
    }

    const initAuth = async () => {
      const token = getAuthToken()  // ← Read from localStorage

      if (token) {
        try {
          // 3. Call API to verify user info
          const { user } = await getMe()  // GET /api/auth/me

          // 4. Verification succeeded, update state
          setUser(user)
          authUser = user

          // 5. Set UI language
          if (user.languagePreference === 'EN') {
            i18n.changeLanguage('en')
          } else {
            i18n.changeLanguage('zh')
          }
        } catch (err) {
          // 6. Handle verification failure
          const errorMessage = err instanceof Error ? err.message : ''
          if (errorMessage.includes('过期') ||
              errorMessage.includes('无效') ||
              errorMessage.includes('Token') ||
              errorMessage.includes('Unauthorized')) {
            // Token expired/invalid: clear token
            logoutApi()
            authUser = null
          } else {
            // Network error: keep token, stay logged in
            console.warn('验证用户信息失败，但保留登录状态:', err)
          }
        }
      }
      authInitialized = true
      setLoading(false)
    }

    initAuth()
  }, [])

  return { user, loading, isAuthenticated, ... }
}

// 7. Protected route check
// DashboardPage.tsx
if (authLoading) {
  return <div>Verifying user...</div>  // Loading state
}

if (!isAuthenticated) {
  navigate('/login')  // Redirect if not logged in
  return null
}

// 8. Render dashboard
return <DashboardContent user={user} />
```

#### State Changes
| Stage | localStorage.auth_token | isAuthenticated | loading |
|------|------------------------|-----------------|---------|
| Initial | JWT Token | false (derived) | true |
| Verifying | JWT Token | false (derived) | true |
| Verification succeeded | JWT Token | true | false |
| Verification failed (expired) | null | false | false |

#### Key Code
```typescript
// apps/web/src/hooks/useAuth.ts - initialization logic
useEffect(() => {
  const initAuth = async () => {
    const token = getAuthToken()

    if (token) {
      try {
        const { user } = await getMe()
        setUser(user)
        authUser = user

        // Set UI language based on the user's language preference
        if (user.languagePreference === 'EN') {
          i18n.changeLanguage('en')
        } else {
          i18n.changeLanguage('zh')
        }
      } catch (err) {
        // Clear when token expired/invalid, keep on network error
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

#### Backend Verification Flow
```typescript
// apps/api/src/middleware/auth.middleware.ts
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '未授权：请提供访问令牌' })
    return
  }

  const token = authHeader.substring(7)  // Remove "Bearer " prefix
  const decoded = verifyToken(token)     // jwt.verify()

  if (!decoded) {
    res.status(401).json({ error: '无效的令牌或令牌已过期' })
    return
  }

  req.user = decoded
  next()
}

// GET /api/auth/me
export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: '未授权' })
    return
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      languagePreference: true,
      createdAt: true,
      lastLoginAt: true,
    },
  })

  if (!user) {
    res.status(404).json({ error: '用户不存在' })
    return
  }

  res.json({ user })
}
```

---

### Scenario 3: Logged-in User Logs Out Manually

#### User Behavior Path
```
User on any page → Clicks "Log out" → logout() executes
→ Clears localStorage → State reset → Redirect to landing page
```

#### Implementation Logic Flow

```tsx
// 1. User clicks the logout button
// ProfilePage.tsx
const handleLogout = () => {
  logout()
  window.location.href = '/'
}

// 2. logout() function executes
// apps/web/src/lib/api.ts
export function logout(): void {
  localStorage.removeItem('auth_token')  // ← Clear token
}

// 3. logout callback in useAuth Hook
// apps/web/src/hooks/useAuth.ts
const logout = useCallback(() => {
  logoutApi()                         // ← Clear localStorage
  setUser(null)                       // ← Clear user state
  authUser = null
  authInitialized = false             // ← Reset initialization flag
  setError(null)
}, [])

// 4. State change
// isAuthenticated = !!user = false (derived from user)

// 5. Page navigation
window.location.href = '/'  // Hard redirect to landing page
```

#### State Changes
| Stage | localStorage.auth_token | isAuthenticated | loading |
|------|------------------------|-----------------|---------|
| Before logout | JWT Token | true | false |
| Logging out | being removed | true | false |
| After logout | null | false | false |

#### Key Code
```typescript
// apps/web/src/hooks/useAuth.ts - logout function
const logout = useCallback(() => {
  logoutApi()           // Clear localStorage
  setUser(null)         // Clear React state
  authUser = null
  authInitialized = false  // Reset initialization flag
  setError(null)
}, [])
```

---

### Scenario 4: Token Expired/Invalid

#### Trigger Conditions
- JWT Token exceeds the 7-day validity period
- Server-side JWT_SECRET changed
- Token has been tampered with

#### Implementation Logic Flow

```tsx
// 1. User opens the app, localStorage contains an expired token
// 2. useAuth initializes, calls GET /api/auth/me
const token = getAuthToken()  // Expired token

// 3. Request carries the token
const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})

// 4. Backend verification fails
// apps/api/src/middleware/auth.middleware.ts
const decoded = jwt.verify(token, JWT_SECRET)
// Throws error: TokenExpiredError / JsonWebTokenError

// 5. Backend returns 401
res.status(401).json({ error: '无效的令牌或令牌已过期' })

// 6. Frontend catches the error
// apps/web/src/lib/api.ts
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    const errorMessages: Record<string, string> = {
      '未授权': 'Unauthorized',
      '无效的令牌': 'Token invalid',
      '令牌已过期': 'Token expired',
    }
    const errorMsg = data.error || '请求失败'
    const translatedError = errorMessages[errorMsg] || errorMsg
    throw new Error(translatedError)  // ← Throw error
  }

  return data
}

// 7. useAuth handles the error
try {
  const { user } = await getMe()
} catch (err) {
  const errorMessage = err instanceof Error ? err.message : ''

  // 8. Determined to be token expired/invalid, clear the token
  if (errorMessage.includes('过期') ||
      errorMessage.includes('无效') ||
      errorMessage.includes('Token') ||
      errorMessage.includes('Unauthorized')) {
    logoutApi()      // Clear localStorage
    authUser = null
  } else {
    // Network error etc., keep the token
    console.warn('验证用户信息失败，但保留登录状态:', err)
  }
}
```

#### State Changes
| Stage | localStorage.auth_token | isAuthenticated | loading |
|------|------------------------|-----------------|---------|
| Initial | Expired Token | false (derived) | true |
| Verifying | Expired Token | false (derived) | true |
| Verification failed | null | false | false |

---

### Scenario 5: Logged-in User Visits the Login/Register Page

#### User Behavior Path
```
User already logged in → Visits /login → useEffect detects isAuthenticated
→ true → navigate('/dashboard') → Redirect
```

#### Implementation Logic Flow

```tsx
// LoginPage.tsx
export default function LoginPage() {
  const { isAuthenticated } = useAuth()

  // Logged-in user is automatically redirected
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard')
      return
    }
  }, [isAuthenticated, navigate])

  // Render the login form
  return <LoginForm />
}

// RegisterPage.tsx is the same
```

---

## 3. Authentication State Management in Detail

### 3.1 useAuth Hook State Design

```typescript
interface UseAuthReturn {
  user: User | null           // User info object
  loading: boolean            // Initialization loading state
  error: string | null        // Error message
  login: (data) => Promise    // Login function
  register: (data) => Promise // Register function
  logout: () => void          // Logout function
  refreshUser: () => Promise  // Refresh user info
  isAuthenticated: boolean    // Whether logged in (derived from user)
}

// Module-level variables (state shared across components)
let authInitialized = false  // Authentication initialization complete flag
let authUser: User | null = null  // Cached user info
```

### 3.2 State Synchronization Mechanism

```typescript
export function useAuth(): UseAuthReturn {
  // 1. Use module-level variables as initial values to avoid inconsistent state across components
  const [user, setUser] = useState<User | null>(() => authUser)

  // 2. loading state is controlled by authInitialized
  const [loading, setLoading] = useState(!authInitialized)

  // 3. isAuthenticated is derived from user to avoid being out of sync
  const isAuthenticated = !!user

  // 4. Sync module-level variables after successful login/registration
  const login = useCallback(async (data: LoginData) => {
    const { user, token } = await loginApi(data)
    setAuthToken(token)
    setUser(user)
    authUser = user           // ← Update module-level cache
    authInitialized = true    // ← Mark as initialized
  }, [])

  // 5. Clear module-level variables on logout
  const logout = useCallback(() => {
    logoutApi()
    setUser(null)
    authUser = null           // ← Clear module-level cache
    authInitialized = false   // ← Reset flag
  }, [])

  return { user, loading, isAuthenticated, ... }
}
```

### 3.3 localStorage Storage Structure

```javascript
// Storage key: auth_token
// Storage value: JWT Token string

localStorage = {
  "auth_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiIxMjMiLCJlbWFpbCI6InVzZXJAZXhhbXBsZS5jb20iLCJyb2xlIjoiVVNFUiIsImlhdCI6MTcxMjIxNDQwMCwiZXhwIjoxNzEyODE5MjAwfQ.signature",
  "i18nextLng": "zh",  // Language preference (managed by i18n)
}
```

### 3.4 JWT Token Structure

```javascript
// Token Payload (after decoding)
{
  "userId": "User ID (UUID)",
  "email": "User email",
  "role": "USER" | "ADMIN",
  "iat": 1712214400,  // Issued-at timestamp
  "exp": 1712819200   // Expiration timestamp (7 days later)
}

// Validity configuration
// apps/api/src/utils/token.ts
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'
```

---

## 4. Route Guard Mechanism

### 4.1 Page-level Guard

```typescript
// Standard pattern for protected pages
export default function ProtectedPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  // 1. Show loading while authentication is loading
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-lg text-muted-foreground">Verifying user...</div>
      </div>
    )
  }

  // 2. Redirect / show login prompt if not logged in
  if (!isAuthenticated) {
    navigate('/login')  // or return <LoginRequired />
    return null
  }

  // 3. Render page content
  return <ProtectedContent user={user} />
}
```

### 4.2 Admin Guard

```typescript
// Admin-only page
export default function AdminDashboard() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  if (authLoading) {
    return <Loading />
  }

  // Must satisfy both: logged in + admin role
  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return <AccessDenied />
  }

  return <AdminContent />
}
```

### 4.3 Logged-in User Guard

```typescript
// Login/register page: logged-in users should not access it
export default function LoginPage() {
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard')
      return
    }
  }, [isAuthenticated, navigate])

  return <LoginForm />
}
```

---

## 5. Edge Case Handling

### 5.1 Categorized Handling of Token Verification Failures

```typescript
try {
  const { user } = await getMe()
} catch (err) {
  const errorMessage = err instanceof Error ? err.message : ''

  // Case A: Token expired/invalid → clear token, force logout
  if (errorMessage.includes('过期') ||
      errorMessage.includes('无效') ||
      errorMessage.includes('Token') ||
      errorMessage.includes('Unauthorized')) {
    logoutApi()
    authUser = null
  }
  // Case B: Network/server error → keep token, stay logged in
  else {
    console.warn('验证用户信息失败，但保留登录状态:', err)
    // Do not log out, wait for the next retry
  }
}
```

### 5.2 Special Handling for Admin Login

```typescript
// LoginPage.tsx
const handleSubmit = async (e: FormEvent) => {
  await login({ email, password })

  // Check whether the user is an admin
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

### 5.3 Language Setting Synchronization

```typescript
// On login/registration/initialization, set the UI language based on user preference
if (user.languagePreference === 'EN') {
  i18n.changeLanguage('en')
} else if (user.languagePreference === 'ZH') {
  i18n.changeLanguage('zh')
}
```

---

## 6. Summary of All Scenarios

### Scenario Comparison Table

| Scenario | localStorage | useAuth.loading | isAuthenticated | Final State | Page |
|------|-------------|-----------------|-----------------|----------|------|
| New user's first visit | null | true → false | false | Not logged in | Landing page |
| New user registers successfully | Token | false | true | Logged in | Dashboard |
| Logged-in user refreshes | Token | true → false | true | Stays logged in | Original page |
| Token expired | Token → null | true → false | false | Not logged in | Landing page/Login page |
| User logs out manually | Token → null | false | true → false | Not logged in | Landing page |
| Logged-in user visits login page | Token | false | true | Logged in | Redirect to Dashboard |

### Authentication State Machine

```
                    ┌─────────────┐
                    │ Initial state│
                    │ loading=true│
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
              ▼            ▼            ▼
      ┌───────────┐ ┌───────────┐ ┌───────────┐
      │ No Token   │ │ Token valid │ │Token invalid│
      │           │ │           │ │           │
      │ loading   │ │ loading   │ │ loading   │
      │ → false   │ │ → false   │ │ → false   │
      │           │ │           │ │           │
      │ isAuth    │ │ isAuth    │ │ isAuth    │
      │ = false   │ │ = true    │ │ = false   │
      │           │ │           │ │           │
      │ Guest     │ │ Logged in │ │ Guest     │
      └───────────┘ └───────────┘ └───────────┘
```

---

## 7. Potential Issues and Recommendations

### 7.1 Issues with the Current Implementation

| # | Issue | Impact | Recommendation |
|---|------|------|------|
| 1 | No token refresh mechanism | Forced logout after 7 days | Implement auto-refresh |
| 2 | Module-level variables may be out of sync | Inconsistent state across multiple tabs | Use BroadcastChannel |
| 3 | Still using a hard redirect after logout | Janky experience | Use a soft redirect |
| 4 | No CSRF protection | Security risk | Add a CSRF Token |

### 7.2 Suggested Improvements

#### Improvement 1: Automatic Token Refresh
```typescript
// Auto-refresh when the token is about to expire
const REFRESH_THRESHOLD = 24 * 60 * 60 * 1000  // Refresh 1 day early

function shouldRefreshToken(token: string): boolean {
  const decoded = jwt.decode(token) as any
  const expiresAt = decoded.exp * 1000
  const now = Date.now()
  return expiresAt - now < REFRESH_THRESHOLD
}
```

#### Improvement 2: Multi-tab State Synchronization
```typescript
// Use BroadcastChannel to sync login/logout state
const authChannel = new BroadcastChannel('auth')

authChannel.onmessage = (event) => {
  if (event.data.type === 'logout') {
    logoutApi()
    setUser(null)
  }
}

// Broadcast on logout
authChannel.postMessage({ type: 'logout' })
```

#### Improvement 3: Network Error Retry
```typescript
// Keep the token on network error and retry after the network recovers
useEffect(() => {
  const handleOnline = () => {
    if (getAuthToken() && !authInitialized) {
      initAuth()  // Retry verification
    }
  }

  window.addEventListener('online', handleOnline)
  return () => window.removeEventListener('online', handleOnline)
}, [])
```

---

## 8. Conclusion

### Authentication Flow Completeness Assessment

| Component | Status | Notes |
|------|------|------|
| Registration flow | ✅ Complete | Includes language preference setting |
| Login flow | ✅ Complete | Special handling for admins |
| Auto-login | ✅ Implemented | Based on localStorage + getMe |
| Token verification | ✅ Implemented | Auto-logout when expired/invalid |
| Manual logout | ✅ Implemented | Clears token + state |
| Route guards | ✅ Implemented | Page-level checks |
| Role permissions | ✅ Implemented | Admin guard |
| Token refresh | ❌ Missing | Forced logout after 7 days |
| Multi-tab sync | ❌ Missing | State may be inconsistent |
| CSRF protection | ❌ Missing | Acceptable for a decoupled frontend/backend |

### Implementation Highlights

1. ✅ **Module-level state cache**: `authUser` and `authInitialized` are shared across components
2. ✅ **State derivation**: `isAuthenticated` is derived from `user` to avoid being out of sync
3. ✅ **Network error tolerance**: Does not force logout on network problems
4. ✅ **Language sync**: Automatically sets the UI language on login
5. ✅ **Admin recognition**: Automatically determines role on login and redirects

---

**End of Report**

Awaiting your instructions for optimization or other work.
