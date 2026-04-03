import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import ExerciseListPage from './pages/admin/ExerciseListPage'
import ExerciseFormPage from './pages/admin/ExerciseFormPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AnalyticsPage from './pages/admin/AnalyticsPage'
import RehabTemplatesPage from './pages/admin/RehabTemplatesPage'
import RehabTemplateDetailPage from './pages/admin/RehabTemplateDetailPage'
import RehabPlanDetailPage from './pages/RehabPlanDetailPage'
import CheckinsPage from './pages/CheckinsPage'
import CheckinHistoryPage from './pages/CheckinHistoryPage'
import CheckinStatsPage from './pages/CheckinStatsPage'
import ProfilePage from './pages/ProfilePage'
import ProgressPage from './pages/ProgressPage'
import UserRehabTemplateDetailPage from './pages/UserRehabTemplateDetailPage'
import MyPlansPage from './pages/MyPlansPage'
import ExercisesPage from './pages/ExercisesPage'
import FitnessPlanDetailPage from './pages/FitnessPlanDetailPage'
import PlanDetailPage from './pages/PlanDetailPage'
import RecoveryEffectPage from './pages/RecoveryEffectPage'
import { LanguageSwitcher } from './components/ui/LanguageSwitcher'

// ScrollToTop 组件：路由变化时滚动到顶部
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

// 重定向组件：处理旧路由重定向到新的锻炼资源页面
function FitnessPlanNewRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

// 重定向组件：处理旧路由重定向到新的锻炼资源页面
function RehabPlanNewRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

// 重定向组件：康复计划列表重定向到我的锻炼计划
function RehabPlansRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/my-plans', { replace: true })
  }, [navigate])
  return null
}

// 重定向组件：锻炼计划列表重定向到我的锻炼计划
function FitnessPlansRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/my-plans', { replace: true })
  }, [navigate])
  return null
}

// 重定向组件：康复资源重定向到锻炼资源
function RehabResourcesRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

// 重定向组件：锻炼资源重定向到锻炼资源
function FitnessResourcesRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/exercises', { replace: true })
  }, [navigate])
  return null
}

// 重定向组件：手术记录重定向到主页
function SurgeriesRedirect() {
  const navigate = useNavigate()
  useEffect(() => {
    navigate('/', { replace: true })
  }, [navigate])
  return null
}
function LandingPage() {
  const { t } = useTranslation()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="container flex h-14 items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {/* Logo - 康复之路，象征康复历程 */}
            <svg
              className="h-8 w-8"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
            </svg>
            <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
          </div>
          <LanguageSwitcher />
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="container flex flex-col items-center justify-center gap-6 py-20 md:py-32">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl text-center">
            {t('landing.welcome')}
          </h2>
          <p className="max-w-[42rem] text-center text-lg text-muted-foreground sm:text-xl">
            {t('landing.tagline')}
          </p>

          {/* Feature Points */}
          <div className="flex flex-wrap justify-center gap-6 md:gap-8 pt-4">
            <div className="flex items-center gap-2 text-sm md:text-base">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">📋</span>
              <span className="font-medium">{t('exercises.title')}</span>
            </div>
            <div className="flex items-center gap-2 text-sm md:text-base">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">📊</span>
              <span className="font-medium">{t('recovery.title')}</span>
            </div>
            <div className="flex items-center gap-2 text-sm md:text-base">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">🔔</span>
              <span className="font-medium">{t('profile.notificationSettings')}</span>
            </div>
          </div>

          <div className="flex gap-4 pt-8">
            <a
              href="/login"
              className="inline-flex items-center justify-center rounded-lg bg-red-500 px-8 py-3 text-sm font-medium text-white shadow-lg shadow-red-500/30 transition-all hover:bg-red-600 hover:shadow-red-600/40"
            >
              {t('common.login')}
            </a>
            <a
              href="/register"
              className="inline-flex items-center justify-center rounded-lg border-2 border-red-500 px-8 py-3 text-sm font-medium text-red-500 transition-all hover:bg-red-500 hover:text-white"
            >
              {t('common.register')}
            </a>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-gray-500">
              © 2026 {t('app.name')}. All rights reserved.
            </p>
            <div className="flex gap-6 text-sm text-gray-500">
              <a href="#" onClick={(e) => { e.preventDefault(); setShowPrivacyModal(true) }} className="hover:text-gray-700 transition-colors">{t('landing.privacy')}</a>
              <a href="#" onClick={(e) => { e.preventDefault(); setShowTermsModal(true) }} className="hover:text-gray-700 transition-colors">{t('landing.terms')}</a>
              <a href="#" onClick={(e) => { e.preventDefault(); setShowContactModal(true) }} className="hover:text-gray-700 transition-colors">{t('landing.contact')}</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4" onClick={() => setShowPrivacyModal(false)}>
          <div className="bg-white rounded-lg w-[95%] max-w-2xl max-h-[85vh] overflow-y-auto p-4 sm:p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">隐私政策</h3>
              <button onClick={() => setShowPrivacyModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <div className="space-y-4 text-gray-700">
              <p><strong>1. 信息收集</strong></p>
              <p>我们收集您在使用康复助手服务时提供的个人信息，包括姓名、电子邮件、手术信息、康复进度等，以为您提供个性化的康复计划。</p>

              <p><strong>2. 信息使用</strong></p>
              <p>我们使用收集的信息来生成专属康复计划、追踪您的训练进度、发送训练提醒，并持续优化服务质量。</p>

              <p><strong>3. 信息保护</strong></p>
              <p>我们采取严格的安全措施保护您的个人信息，未经授权不会向任何第三方披露。</p>

              <p><strong>4. 用户权利</strong></p>
              <p>您有权访问、更正、删除您的个人信息，也可以随时注销账户。</p>

              <p><strong>5. 政策更新</strong></p>
              <p>我们可能会不时更新本隐私政策，并在页面上发布更新版本。</p>
            </div>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4" onClick={() => setShowTermsModal(false)}>
          <div className="bg-white rounded-lg w-[95%] max-w-2xl max-h-[85vh] overflow-y-auto p-4 sm:p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">服务条款</h3>
              <button onClick={() => setShowTermsModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <div className="space-y-4 text-gray-700">
              <p><strong>1. 服务说明</strong></p>
              <p>康复助手提供专业的康复训练指导服务，但不能替代专业医生的诊断和治疗建议。</p>

              <p><strong>2. 用户责任</strong></p>
              <p>用户应如实提供健康信息，并按照康复计划进行训练。如有不适，请立即停止训练并咨询医生。</p>

              <p><strong>3. 免责声明</strong></p>
              <p>因用户未按照指导进行训练或隐瞒健康状况而导致的任何损害，本平台不承担责任。</p>

              <p><strong>4. 知识产权</strong></p>
              <p>本平台所有内容、设计、代码均受版权保护，未经授权不得转载或使用。</p>
            </div>
          </div>
        </div>
      )}

      {/* Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-4" onClick={() => setShowContactModal(false)}>
          <div className="bg-white rounded-lg w-[90%] max-w-sm mx-auto p-4 sm:p-6" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">联系我们</h3>
              <button onClick={() => setShowContactModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <div className="space-y-4 text-gray-700">
              <div className="flex items-center gap-3">
                <span className="text-xl">📧</span>
                <div>
                  <p className="font-medium">邮箱</p>
                  <p className="text-sm">rehab_admin@163.com</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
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
        {/* 旧页面保留路由支持重定向 */}
        <Route path="/body-measurements" element={<ProfilePage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/notifications" element={<ProfilePage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
