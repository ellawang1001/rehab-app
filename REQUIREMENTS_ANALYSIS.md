# 需求分析报告：用户语言与路由逻辑优化

**分析日期**: 2026-04-04  
**需求来源**: 用户提出的三点要求

---

## 一、需求理解

### 需求原文

1. **新用户看到缺省看到英文版**
2. **老用户如果没有主动 logout 的直接跳转到 dashboard 页**
3. **老用户点击了 logout 的跳到落地页**

---

## 二、当前实现分析

### 2.1 语言设置机制

#### 当前实现 (i18n.ts)
```typescript
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',  // 默认英文
    debug: false,
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage'],  // 只检测 localStorage
      caches: ['localStorage']
    }
  })
```

**问题**: 
- `fallbackLng: 'en'` 已设置默认英文
- 但 `detection.order: ['localStorage']` 优先检测 localStorage
- 如果 localStorage 中有 `i18nextLng`，会使用该值而非默认英文
- **新用户首次访问时，若 localStorage 为空，会使用 fallbackLng 'en'**

#### 当前行为
| 用户类型 | localStorage.i18nextLng | 显示语言 |
|----------|------------------------|----------|
| 新用户 (首次访问) | null | 英文 (fallbackLng) ✅ |
| 老用户 (访问过) | 'zh' | 中文 |
| 老用户 (访问过) | 'en' | 英文 |

**结论**: 需求 1 已部分实现，但需确认"新用户"的定义

---

### 2.2 老用户路由跳转机制

#### 当前实现 (useAuth.ts)
```typescript
// 应用启动时初始化认证状态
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
        // 根据用户语言偏好设置界面语言
        if (user.languagePreference === 'EN') {
          i18n.changeLanguage('en')
        } else {
          i18n.changeLanguage('zh')
        }
      } catch (err) {
        // Token 过期/无效时清除，网络错误时保留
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

#### 当前行为 (DashboardPage 为例)
```typescript
// DashboardPage.tsx
const { user, isAuthenticated, loading: authLoading } = useAuth()

// 认证加载中显示 loading
if (authLoading) {
  return <div>验证用户...</div>
}

// 未登录跳转到登录页
if (!isAuthenticated) {
  navigate('/login')
  return null
}

// 已登录渲染 Dashboard
return <DashboardContent />
```

**问题**: 
- 老用户有 token → useAuth 验证成功 → isAuthenticated = true
- DashboardPage 检查 isAuthenticated = true → 渲染内容 ✅
- **但落地页 (/) 没有重定向逻辑，老用户访问 "/" 仍显示落地页** ❌

---

### 2.3 登出实现

#### 当前实现 (useAuth.ts)
```typescript
const logout = useCallback(() => {
  logoutApi()         // localStorage.removeItem('auth_token')
  setUser(null)
  authUser = null
  authInitialized = false
  setError(null)
}, [])
```

#### 当前实现 (ProfilePage.tsx)
```typescript
const handleLogout = () => {
  logout()
  window.location.href = '/'  // 硬跳转到落地页
}
```

**结论**: 需求 3 已实现 ✅

---

## 三、需求详细分析

### 需求 1: 新用户缺省显示英文版

#### 需求解读
- "新用户"定义需要明确：
  - **定义 A**: 从未访问过网站的用户 (localStorage 为空)
  - **定义 B**: 从未注册/登录的用户 (无 auth_token)
  - **定义 C**: 首次访问落地页的所有用户

#### 当前行为分析

| 场景 | localStorage.i18nextLng | localStorage.auth_token | 显示语言 | 是否符合需求 |
|------|------------------------|------------------------|----------|-------------|
| 首次访问 (全新用户) | null | null | 英文 (fallback) | ✅ 符合 |
| 访问过但未登录 | 'zh' (之前切换过) | null | 中文 | ❌ 不符合 |
| 访问过但未登录 | 'en' (之前切换过) | null | 英文 | ✅ 符合 |
| 已登录用户 | - | JWT Token | 用户偏好 | ✅ 符合 |

#### 问题点

**问题 1**: "新用户"定义模糊
- 如果用户之前访问过并切换了语言，但未登录，算新用户还是老用户？
- 当前实现：只要 localStorage.i18nextLng 有值，就使用该值

**问题 2**: 语言切换的持久化
- 用户在落地页切换语言 → 保存到 localStorage
- 刷新页面 → 语言会保留
- 这可能不是用户期望的"缺省英文"行为

#### 建议实现

**方案 A**: 严格的新用户定义 (localStorage 完全为空)
```typescript
// i18n.ts - 修改检测顺序
detection: {
  order: ['localStorage'],
  caches: ['localStorage'],
  // 只有当 localStorage 为空时才使用 fallbackLng
}
// 当前已实现：localStorage 为空时使用 fallbackLng 'en'
```
**结论**: 当前实现已符合方案 A

**方案 B**: 未登录用户 = 新用户 (忽略语言切换历史)
```typescript
// 根据是否登录决定语言
const { isAuthenticated } = useAuth()

useEffect(() => {
  if (!isAuthenticated) {
    // 未登录用户强制使用英文
    i18n.changeLanguage('en')
  }
}, [isAuthenticated])
```

**方案 C**: 根据用户显式偏好 (推荐)
```typescript
// 保持当前实现：
// 1. localStorage.i18nextLng 优先
// 2. 为空时使用 fallbackLng 'en'
// 3. 已登录用户根据 user.languagePreference
```

---

### 需求 2: 老用户没有主动 logout 直接跳转到 Dashboard

#### 需求解读
- "老用户"定义：localStorage 中有有效的 auth_token
- "没有主动 logout"：token 仍然存在且有效
- "直接跳转到 dashboard"：访问 "/" 或其他页面时自动重定向到 Dashboard

#### 当前行为分析

| 场景 | 访问 URL | localStorage.auth_token | useAuth 验证结果 | 实际跳转 | 是否符合需求 |
|------|---------|------------------------|-----------------|---------|-------------|
| 老用户访问 / | / | 有效 | isAuthenticated = true | 显示落地页 ❌ | ❌ 不符合 |
| 老用户访问 /login | /login | 有效 | isAuthenticated = true | 跳转到 /dashboard ✅ | ✅ 符合 |
| 老用户访问 /dashboard | /dashboard | 有效 | isAuthenticated = true | 显示 Dashboard ✅ | ✅ 符合 |
| 老用户访问其他页面 | /my-plans | 有效 | isAuthenticated = true | 显示页面内容 ✅ | ✅ 符合 |

#### 问题点

**问题 1**: 落地页 (/) 没有重定向逻辑
```typescript
// App.tsx - 落地页路由
<Route path="/" element={<LandingPage />} />  // ❌ 无认证检查

// LandingPage 组件内也无认证检查
function LandingPage() {
  // 没有检查 isAuthenticated
  // 没有重定向逻辑
  return (...)
}
```

**问题 2**: 受保护页面的模式不统一
```typescript
// DashboardPage - 有认证检查
if (!isAuthenticated) {
  navigate('/login')
  return null
}

// MyPlansPage - 有认证检查
if (!isAuthenticated) {
  return <LoginRequiredCard />
}

// LandingPage - 无认证检查 ❌
// 老用户访问落地页会显示落地页内容，而非重定向
```

#### 建议实现

**方案 A**: 在落地页添加认证检查 (推荐)
```typescript
// App.tsx 中的 LandingPage 组件
function LandingPage() {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  
  useEffect(() => {
    if (!loading && isAuthenticated) {
      // 已登录用户重定向到 Dashboard
      navigate('/dashboard')
      return
    }
  }, [isAuthenticated, loading, navigate])
  
  if (loading) {
    return <Loading />
  }
  
  return (...) // 落地页内容
}
```

**方案 B**: 在路由层添加守卫
```typescript
// App.tsx - 创建 ProtectedRoute 组件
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

// 使用
<Route path="/" element={
  <ProtectedRoute>
    <LandingPage />
  </ProtectedRoute>
} />
```

**方案 C**: 根路由重定向
```typescript
// App.tsx - 根路由直接重定向
function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <ScrollToTop />
        <Routes>
          {/* 根路径根据登录状态重定向 */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          // ...
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

// RootRedirect 组件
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

### 需求 3: 老用户点击 logout 跳到落地页

#### 需求解读
- 用户主动登出后，应返回落地页（而非登录页）

#### 当前行为分析

```typescript
// ProfilePage.tsx - 登出处理
const handleLogout = () => {
  logout()
  window.location.href = '/'  // ✅ 硬跳转到落地页
}
```

| 场景 | 操作 | 当前行为 | 是否符合需求 |
|------|------|----------|-------------|
| Profile 页面登出 | 点击"退出登录" | window.location.href = '/' ✅ | ✅ 符合 |
| 其他页面登出 | 调用 logout() | 清除 token，需手动跳转 | ⚠️ 依赖调用方 |

#### 问题点

**问题 1**: logout() 函数本身不处理跳转
```typescript
// useAuth.ts
const logout = useCallback(() => {
  logoutApi()         // 仅清除 localStorage
  setUser(null)
  authUser = null
  authInitialized = false
  // ❌ 无跳转逻辑
}, [])
```

**问题 2**: 登出后的页面状态
- 如果用户在 Dashboard 点击登出 → 跳转到落地页 ✅
- 但如果落地页有认证检查 (需求 2 的实现)，会出现什么情况？

#### 潜在冲突

```
用户点击 logout → window.location.href = '/' 
                → 落地页加载 
                → useAuth 初始化检查 
                → auth_token 已被清除 
                → isAuthenticated = false 
                → 落地页正常显示 ✅
```

**结论**: 当前实现符合需求 3，与需求 2 的实现无冲突

---

## 四、完整用户流程分析

### 流程 1: 新用户首次访问

```
┌─────────────────────────────────────────────────────────────┐
│ 1. 用户打开应用，访问 "/"                                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. i18n 初始化                                                 │
│    localStorage.i18nextLng = null                            │
│    → 使用 fallbackLng 'en'                                   │
│    → 落地页显示英文 ✅                                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. useAuth 初始化                                              │
│    localStorage.auth_token = null                            │
│    → isAuthenticated = false                                 │
│    → landing = true                                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. 落地页正常显示 (英文界面)                                   │
│    - 欢迎标题                                                 │
│    - 登录/注册按钮                                            │
│    - 特性卡片                                                 │
└─────────────────────────────────────────────────────────────┘
```

### 流程 2: 老用户访问 (未 logout)

#### 当前行为
```
┌─────────────────────────────────────────────────────────────┐
│ 1. 用户打开应用，访问 "/"                                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. useAuth 初始化                                              │
│    localStorage.auth_token = JWT Token                       │
│    → 调用 GET /api/auth/me                                   │
│    → 验证成功                                                │
│    → setUser(user)                                           │
│    → isAuthenticated = true ✅                               │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. 落地页显示 ❌                                               │
│    - 当前实现：落地页正常显示，无重定向                        │
│    - 问题：老用户看到落地页而非 Dashboard ❌                  │
└─────────────────────────────────────────────────────────────┘
```

#### 期望行为 (需求 2)
```
┌─────────────────────────────────────────────────────────────┐
│ 3. 落地页检查认证状态                                          │
│    isAuthenticated = true                                    │
│    → navigate('/dashboard')                                  │
│    → 重定向到 Dashboard ✅                                   │
└─────────────────────────────────────────────────────────────┘
```

### 流程 3: 老用户 logout

```
┌─────────────────────────────────────────────────────────────┐
│ 1. 用户在 Profile 页面点击"退出登录"                            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. handleLogout() 执行                                        │
│    logout()                                                   │
│    → localStorage.removeItem('auth_token')                   │
│    → setUser(null)                                            │
│    → isAuthenticated = false                                 │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. window.location.href = '/'                                │
│    → 硬跳转到落地页                                           │
│    → 落地页正常显示 (用户已登出) ✅                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 五、发现的问题与遗漏

### 问题汇总

| # | 问题 | 影响 | 优先级 |
|---|------|------|--------|
| 1 | "新用户"定义模糊 | 可能导致需求理解偏差 | P1 |
| 2 | 落地页无认证检查 | 老用户访问 "/" 显示落地页而非 Dashboard | P0 |
| 3 | logout() 函数无跳转逻辑 | 依赖调用方处理跳转 | P2 |
| 4 | 语言设置与用户偏好可能冲突 | 未登录用户切换语言后刷新，语言保留 | P2 |

### 需求遗漏点

#### 遗漏 1: 新用户的语言切换行为
- 新用户在落地页切换语言 (英文→中文)
- 然后用户注册/登录
- **问题**: 注册成功后，界面语言应该是什么？
  - 选项 A: 用户的语言偏好 (user.languagePreference)
  - 选项 B: 用户在落地页切换的语言
  - 选项 C: 默认英文

**当前实现**: 注册/登录成功后，使用 user.languagePreference

#### 遗漏 2: 老用户访问非落地页的情况
- 老用户直接访问 /my-plans (而非 "/")
- **当前行为**: 正常显示页面内容 ✅
- **需求是否覆盖**: 需求只提到"跳转到 dashboard"，但未明确是访问哪个 URL 时跳转

#### 遗漏 3: Token 过期的老用户
- localStorage.auth_token 存在但已过期
- useAuth 验证失败 → 清除 token → isAuthenticated = false
- **问题**: 这类用户算"老用户"还是"新用户"?
  - 按需求字面意思：有 token = 老用户
  - 按实际状态：已登出 = 新用户

**建议**: 需求 2 应明确为"localStorage 中有**有效**token 的用户"

#### 遗漏 4: 管理员用户
- 管理员登录后跳转到 /admin/dashboard
- 管理员 logout 后跳转到落地页
- **问题**: 管理员再次访问 (未 logout) 时，应该跳转到哪里？
  - 选项 A: /dashboard (普通用户 Dashboard)
  - 选项 B: /admin/dashboard (管理员 Dashboard)

**当前实现**: 登录时判断角色并跳转，但访问 "/" 时无角色判断

---

## 六、建议的实现方案

### 核心修改：落地页认证检查

```typescript
// App.tsx 中的 LandingPage 组件
function LandingPage() {
  const { isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  
  // 已登录用户重定向到 Dashboard
  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/dashboard', { replace: true })
      return
    }
  }, [isAuthenticated, loading, navigate])
  
  // Loading 状态
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    )
  }
  
  // 未登录用户显示落地页
  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      {/* 落地页内容 */}
    </div>
  )
}
```

### 可选修改：登出函数统一处理

```typescript
// useAuth.ts
const logout = useCallback(() => {
  logoutApi()
  setUser(null)
  authUser = null
  authInitialized = false
  setError(null)
  
  // 可选：统一跳转到落地页
  // 但当前 ProfilePage 已处理跳转，此处添加可能导致双重跳转
  // window.location.href = '/'
}, [])
```

---

## 七、需求确认清单

在开始实现前，建议确认以下问题：

### 需求 1: 新用户缺省英文
- [ ] "新用户"的定义是什么？
  - [ ] 从未访问过网站 (localStorage 为空)
  - [ ] 未登录用户
  - [ ] 首次访问落地页
- [ ] 如果用户在落地页切换语言后刷新，语言是否保留？
- [ ] 用户注册/登录成功后，语言设置优先使用哪个？
  - [ ] 用户的 languagePreference
  - [ ] 落地页切换的语言

### 需求 2: 老用户跳转 Dashboard
- [ ] "老用户"的定义是什么？
  - [ ] localStorage 有有效 token
  - [ ] isAuthenticated = true
- [ ] 访问哪些 URL 时需要跳转？
  - [ ] 仅 "/" (落地页)
  - [ ] 所有公开页面 (落地页、登录页、注册页)
  - [ ] 所有页面 (包括受保护页面)
- [ ] 管理员用户应该跳转到哪里？
  - [ ] /dashboard
  - [ ] /admin/dashboard

### 需求 3: logout 跳落地页
- [ ] 当前实现已符合需求，是否需要调整？
- [ ] 是否需要统一 logout() 函数处理跳转？

---

## 八、总结

### 当前实现状态

| 需求 | 当前状态 | 需要修改 |
|------|----------|----------|
| 1. 新用户缺省英文 | ✅ 基本实现 (fallbackLng: 'en') | 需确认"新用户"定义 |
| 2. 老用户跳转 Dashboard | ❌ 未实现 (落地页无认证检查) | 需要添加认证检查 |
| 3. logout 跳落地页 | ✅ 已实现 (ProfilePage.handleLogout) | 无需修改 |

### 必须修改的文件

| 文件 | 修改内容 |
|------|----------|
| `apps/web/src/App.tsx` | LandingPage 组件添加认证检查和重定向逻辑 |

### 可选修改的文件

| 文件 | 修改内容 |
|------|----------|
| `apps/web/src/hooks/useAuth.ts` | logout 函数添加跳转逻辑 (可选) |
| `apps/web/src/i18n.ts` | 调整语言检测逻辑 (如需修改"新用户"定义) |

---

**报告结束**

等待您的指令确认需求细节并开始实现。
