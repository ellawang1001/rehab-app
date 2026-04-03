import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  text?: string
}

export function LoadingSpinner({ size = 'md', text }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  }

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div
        className={`${sizeClasses[size]} border-2 border-gray-200 border-t-primary rounded-full animate-spin`}
      />
      {text && <div className="text-sm text-gray-600">{text}</div>}
    </div>
  )
}

interface LoadingPageProps {
  text?: string
  fullScreen?: boolean
}

export function LoadingPage({ fullScreen = true, text }: LoadingPageProps) {
  const { t, i18n } = useTranslation()
  const containerClasses = fullScreen
    ? 'min-h-screen flex items-center justify-center bg-gray-50'
    : 'flex items-center justify-center py-12'

  // 使用传入的 text 或等待 i18n 就绪
  const loadingText = text || (i18n.isInitialized ? t('common.loading') : 'Loading...')

  return (
    <div className={containerClasses}>
      <LoadingSpinner size="lg" text={loadingText} />
    </div>
  )
}

interface LoadingButtonProps {
  loading: boolean
  children: ReactNode
  [key: string]: any
}

export function LoadingButton({ loading, children, ...props }: LoadingButtonProps) {
  const { t } = useTranslation()
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed ${props.className || ''}`}
    >
      {loading && (
        <div className="mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {loading ? t('common.loading') : children}
    </button>
  )
}
