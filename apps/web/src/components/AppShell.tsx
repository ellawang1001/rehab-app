import { Outlet, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { NAV_TABS, activeTabKey } from './nav-config'

/**
 * App-style layout shell: a centered phone-width column over a neutral canvas,
 * with a fixed bottom tab bar (same on mobile and desktop). Wraps the 4 main
 * tabs and their sub-pages via React Router's <Outlet/>.
 */
export function AppShell() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const active = activeTabKey(pathname)

  return (
    <div className="min-h-screen bg-[#F6F7F9]">
      <div className="relative mx-auto w-full max-w-[28rem] min-h-screen bg-[#F6F7F9] shadow-sm">
        {/* page content; pb clears the fixed tab bar */}
        <main className="min-h-screen pb-24">
          <Outlet />
        </main>

        {/* bottom tab bar — centered & width-clamped to the column */}
        <nav className="fixed bottom-0 left-1/2 z-40 w-full max-w-[28rem] -translate-x-1/2 border-t border-gray-200/80 bg-white/90 backdrop-blur safe-area-pb">
          <div className="grid h-16 grid-cols-4">
            {NAV_TABS.map((tab) => {
              const isActive = tab.key === active
              const Icon = tab.icon
              return (
                <Link
                  key={tab.key}
                  to={tab.path}
                  className={cn(
                    'relative flex flex-col items-center justify-center gap-1 transition-transform active:scale-95',
                    isActive ? 'text-[#E0A111]' : 'text-gray-400'
                  )}
                >
                  {isActive && (
                    <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#E0A111]" />
                  )}
                  <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
                  <span className={cn('text-[11px] leading-none', isActive ? 'font-semibold' : 'font-medium')}>
                    {t(tab.labelKey)}
                  </span>
                </Link>
              )
            })}
          </div>
        </nav>
      </div>
    </div>
  )
}
