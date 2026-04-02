import * as React from 'react'

export interface DialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  if (!open) return null

  const handleClose = () => onOpenChange?.(false)

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={handleClose}
      />
      {/* Dialog Content */}
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        <div className="relative max-w-sm rounded-lg border bg-white p-6 shadow-lg">
          {children}
        </div>
      </div>
    </>
  )
}

export function DialogContent({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`relative z-50 max-w-sm rounded-lg border bg-white p-6 shadow-lg ${className || ''}`} {...props}>
      {children}
    </div>
  )
}

export function DialogHeader({ children, className }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`text-center ${className || ''}`}>{children}</div>
}

export function DialogTitle({ children, className }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={`text-lg font-semibold ${className || ''}`}>{children}</h2>
}

export function DialogDescription({ children, className }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`text-sm text-gray-600 mt-2 ${className || ''}`}>{children}</p>
}

export function DialogFooter({ children, className }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`flex gap-2 justify-center mt-4 ${className || ''}`}>{children}</div>
}
