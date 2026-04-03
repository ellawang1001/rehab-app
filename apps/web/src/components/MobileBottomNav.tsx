import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { Home, Calendar, BookOpen, User } from 'lucide-react'
import { cn } from '@/lib/utils'

export function MobileBottomNav() {
  const { t } = useTranslation()
  const location = useLocation()

  const menuItems = [
    { icon: Home, label: t('nav.dashboard'), path: '/dashboard' },
    { icon: Calendar, label: t('nav.checkins'), path: '/checkins' },
    { icon: BookOpen, label: t('nav.myPlans'), path: '/my-plans' },
    { icon: User, label: t('nav.profile'), path: '/profile' },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 glass border-t safe-area-pb md:hidden z-40">
      <div className="grid grid-cols-5 h-16">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex flex-col items-center justify-center gap-1 transition-all duration-300',
                isActive
                  ? 'text-primary scale-110'
                  : 'text-gray-400 hover:text-gray-600'
              )}
            >
              <div className={cn(
                'relative',
                isActive && 'animate-bounce'
              )}>
                <item.icon className={cn(
                  'h-5 w-5',
                  isActive && 'drop-shadow-md'
                )} />
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary rounded-full" />
                )}
              </div>
              <span className={cn(
                'text-xs font-medium',
                isActive && 'text-primary'
              )}>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
