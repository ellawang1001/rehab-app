import React, { Component, ErrorInfo, ReactNode } from 'react'
import i18n from '@/i18n'
import { displayError } from '@/lib/errors'
import { Button } from './ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

/**
 * 错误边界组件 - 捕获子组件树中的错误
 */
export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo)
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined })
    window.location.reload()
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      const zh = i18n.language === 'zh'
      return (
        <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
          <Card className="max-w-md w-full bg-white border-gray-200">
            <CardHeader>
              <CardTitle className="text-red-600">{zh ? '页面加载失败' : 'Failed to load page'}</CardTitle>
              <CardDescription>
                {displayError(this.state.error?.message, zh ? '未知错误，请尝试重新加载' : 'Unable to load this page. Please try reloading.')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button
                  onClick={this.handleRetry}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                >
                  {zh ? '重新加载' : 'Reload'}
                </Button>
                <Button
                  onClick={() => window.history.back()}
                  variant="outline"
                  className="flex-1"
                >
                  {zh ? '返回' : 'Back'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    return this.props.children
  }
}
