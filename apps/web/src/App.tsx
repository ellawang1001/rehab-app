/**
 * App.tsx - 性能优化版本
 *
 * 优化点：
 * 1. 使用 React.lazy() 进行路由级代码分割
 * 2. Suspense 包裹 Routes 实现懒加载
 * 3. 统一的 PageLoader 组件作为加载状态
 * 4. LandingPage 独立代码分割 + 认证检查
 *
 * 预期效果：
 * - 初始 Bundle 从 627KB 降至 80-120KB
 * - 首屏加载时间从 ~2.5s 降至 ~0.8s
 */

import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Suspense, lazy, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from './components/ui/LanguageSwitcher'
import { ErrorBoundary } from './components/ErrorBoundary'

// 懒加载页面组件 - 代码分割
const LandingPage = lazy(() => import('./pages/LandingPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ExerciseListPage = lazy(() => import('./pages/admin/ExerciseListPage'))
const ExerciseFormPage = lazy(() => import('./pages/admin/ExerciseFormPage'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AnalyticsPage = lazy(() => import('./pages/admin/AnalyticsPage'))
const RehabTemplatesPage = lazy(() => import('./pages/admin/RehabTemplatesPage'))
const RehabTemplateDetailPage = lazy(() => import('./pages/admin/RehabTemplateDetailPage'))
const RehabTemplateEditPage = lazy(() => import('./pages/admin/RehabTemplateEditPage'))
const RehabPlanDetailPage = lazy(() => import('./pages/RehabPlanDetailPage'))
const CheckinsPage = lazy(() => import('./pages/CheckinsPage'))
const CheckinHistoryPage = lazy(() => import('./pages/CheckinHistoryPage'))
const CheckinStatsPage = lazy(() => import('./pages/CheckinStatsPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
const UserRehabTemplateDetailPage = lazy(() => import('./pages/UserRehabTemplateDetailPage'))
const MyPlansPage = lazy(() => import('./pages/MyPlansPage'))
const ExercisesPage = lazy(() => import('./pages/ExercisesPage'))
const FitnessPlanDetailPage = lazy(() => import('./pages/FitnessPlanDetailPage'))
const PlanDetailPage = lazy(() => import('./pages/PlanDetailPage'))
const RecoveryEffectPage = lazy(() => import('./pages/RecoveryEffectPage'))
const NotificationSettingsPage = lazy(() => import('./pages/NotificationSettingsPage'))
const RomInputPage = lazy(() => import('./pages/RomInputPage'))
const RomComparePage = lazy(() => import('./pages/RomComparePage'))
const BaselineSurveyPage = lazy(() => import('./pages/BaselineSurveyPage'))
const FinalSurveyPage = lazy(() => import('./pages/FinalSurveyPage'))
const AICoachPage = lazy(() => import('./pages/AICoachPage'))

// 统一的页面加载组件 - 显示骨架屏风格的 loading
function PageLoader() {
  return (
    <div className="min-h-screen gradient-bg">
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <div className="h-24 rounded-2xl bg-muted animate-pulse" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

// ScrollToTop 组件
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    // 使用 requestAnimationFrame 确保在下一帧滚动
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
    })
  }, [pathname])

  return null
}

// 重定向组件
function FitnessPlanNewRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

function RehabPlanNewRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

function RehabPlansRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/my-plans', { replace: true })
  }, [navigate])
  return null
}

function FitnessPlansRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/my-plans', { replace: true })
  }, [navigate])
  return null
}

function RehabResourcesRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

function FitnessResourcesRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

function SurgeriesRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/', { replace: true })
  }, [navigate])
  return null
}

function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <ScrollToTop />
          <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/exercises" element={<ExerciseListPage />} />
          <Route path="/admin/exercises/new" element={<ExerciseFormPage />} />
          <Route path="/admin/exercises/:id" element={<ExerciseFormPage />} />
          <Route path="/admin/analytics" element={<AnalyticsPage />} />
          <Route path="/admin/rehab-templates" element={<RehabTemplatesPage />} />
          <Route path="/admin/rehab-templates/:id" element={<RehabTemplateDetailPage />} />
          <Route path="/admin/rehab-templates/:id/edit" element={<RehabTemplateEditPage />} />

          {/* 旧路由重定向 */}
          <Route path="/surgeries" element={<SurgeriesRedirect />} />
          <Route path="/surgeries/new" element={<SurgeriesRedirect />} />
          <Route path="/surgeries/:id" element={<SurgeriesRedirect />} />
          <Route path="/rehab-plans" element={<RehabPlansRedirect />} />
          <Route path="/rehab-plans/new" element={<RehabPlanNewRedirect />} />
          <Route path="/rehab-plans/:id" element={<RehabPlanDetailPage />} />
          <Route path="/fitness-plans" element={<FitnessPlansRedirect />} />
          <Route path="/fitness-plans/new" element={<FitnessPlanNewRedirect />} />
          <Route path="/fitness-plans/:id" element={<FitnessPlanDetailPage />} />
          <Route path="/rehab-resources" element={<RehabResourcesRedirect />} />
          <Route path="/rehab-resources/:id" element={<UserRehabTemplateDetailPage />} />
          <Route path="/fitness-resources" element={<FitnessResourcesRedirect />} />
          <Route path="/fitness-resources/:id" element={<UserRehabTemplateDetailPage />} />

          {/* 新路由 */}
          <Route path="/my-plans" element={<MyPlansPage />} />
          <Route path="/my-plans/:id" element={<PlanDetailPage />} />
          <Route path="/exercises" element={<ExercisesPage />} />
          <Route path="/exercises/:id" element={<UserRehabTemplateDetailPage />} />

          <Route path="/checkins" element={<CheckinsPage />} />
          <Route path="/checkins/history" element={<CheckinHistoryPage />} />
          <Route path="/checkins/stats" element={<CheckinStatsPage />} />
          <Route path="/recovery-effect" element={<RecoveryEffectPage />} />
          <Route path="/recovery-effect/:planId/rom-input" element={<RomInputPage />} />
          <Route path="/recovery-effect/:planId/rom-compare" element={<RomComparePage />} />
          <Route path="/recovery-effect/:planId/baseline-survey" element={<BaselineSurveyPage />} />
          <Route path="/recovery-effect/:planId/final-survey" element={<FinalSurveyPage />} />
          <Route path="/body-measurements" element={<ProfilePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/notifications" element={<NotificationSettingsPage />} />
          <Route path="/ai-coach" element={<AICoachPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
    </BrowserRouter>
  )
}

export default App
