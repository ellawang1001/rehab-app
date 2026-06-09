# Rehab Assistant - Unified UI Style Design Analysis Report

## Executive Summary

Building on the previous architecture analysis, this report conducts an in-depth analysis **specifically targeting the unified style of popups/dialogs/modals**, and provides a complete design system redesign plan.

**Core Problem**: The current project has multiple popup styles and lacks a unified design specification:

| Component | File Location | Backdrop Overlay | Corner Radius | Width | Issue |
|------|----------|----------|------|------|------|
| ConfirmModal | `components/ConfirmModal.tsx` | `bg-black/90 backdrop-blur` | `rounded-2xl` | `w-[90%] max-w-sm` | Standalone implementation |
| Dialog | `components/ui/Dialog.tsx` | `bg-black/50` | `rounded-lg` | `max-w-sm` | Simple wrapper |
| Sheet | `components/ui/Sheet.tsx` | `bg-black/90` | - | `w-3/4` | Radix UI wrapper |
| PoseMonitorModal | `PlanDetailPage.tsx:259` | `bg-black bg-opacity-50` | `rounded-lg` | `max-w-4xl` | Inline implementation |
| MediaPreviewModal | `PlanDetailPage.tsx:1102` | `bg-black bg-opacity-50` | `rounded-lg` | `max-w-4xl` | Inline implementation |
| ExerciseGuideModal | `PlanDetailPage.tsx:1165` | `bg-black bg-opacity-50` | `rounded-lg` | `max-w-2xl` | Inline implementation |
| SurgeryDateModal | `ExercisesPage.tsx:286` | `bg-black/50 backdrop-blur-sm` | `rounded-2xl` | `max-w-md` | Inline implementation |

---

## Part One: Detailed Analysis of Existing Popup Components

### 1.1 ConfirmModal (Confirmation Dialog)

**Location**: `components/ConfirmModal.tsx`

**Current Implementation**:
```tsx
<div className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 fade-in">
  <div className="bg-white rounded-2xl w-[90%] max-w-xs sm:max-w-sm mx-auto p-4 sm:p-6 shadow-2xl scale-in">
    <h3 className="text-lg font-medium mb-3 text-gradient">{title}</h3>
    {description && <p className="text-sm text-gray-600 mb-6">{description}</p>}
    <div className="flex gap-2 justify-end">
      <Button variant="outline" onClick={onCancel} className="flex-1">{cancelText}</Button>
      <Button variant={variant} onClick={onConfirm} className="flex-1">{confirmText}</Button>
    </div>
  </div>
</div>
```

**Characteristics**:
- ✅ Uses `backdrop-blur` frosted glass effect
- ✅ Responsive design (`w-[90%]` + `max-w-sm`)
- ✅ Animation effects (`fade-in`, `scale-in`)
- ✅ Supports `destructive` variant
- ❌ Hardcoded styles, cannot be reused

### 1.2 Dialog (Basic Dialog)

**Location**: `components/ui/Dialog.tsx`

**Current Implementation**:
```tsx
<Dialog>
  <div className="fixed inset-0 z-50 bg-black/50" />
  <div className="fixed inset-0 z-50 flex items-center justify-center">
    <div className="relative max-w-sm rounded-lg border bg-white p-6 shadow-lg">
      {children}
    </div>
  </div>
</Dialog>
```

**Characteristics**:
- ✅ Simple compositional component
- ✅ Supports child components like `DialogHeader`, `DialogFooter`
- ❌ Overlay opacity fixed at `50%`
- ❌ No animation effects
- ❌ Fixed size `max-w-sm`

### 1.3 Sheet (Side Drawer)

**Location**: `components/ui/Sheet.tsx`

**Current Implementation**: A wrapper based on Radix UI, supporting four directions.

**Characteristics**:
- ✅ Complete animation support
- ✅ Multi-direction support (top/bottom/left/right)
- ✅ Dark mode support (`bg-background`)
- ✅ Accessibility support
- ❌ Complex, high learning curve

### 1.4 Inline Modals (Three Detail Pages)

**Locations**: 
- `PlanDetailPage.tsx` (3: PoseMonitor, MediaPreview, ExerciseGuide)
- `RehabPlanDetailPage.tsx` (1: PoseMonitor)
- `FitnessPlanDetailPage.tsx` (1: PoseMonitor)
- `ExercisesPage.tsx` (1: SurgeryDate)

**Common Issues**:
- ❌ Code duplication - the same overlay layer structure is written 6 times
- ❌ Inconsistent styles - some use `bg-opacity-50`, some use `backdrop-blur`
- ❌ Inconsistent sizes - `max-w-2xl`, `max-w-4xl`, `max-w-md`
- ❌ Inconsistent close buttons - some use SVG, some have no close button
- ❌ No dark mode support - hardcoded `bg-white`

---

## Part Two: Unified Design System Plan

### 2.1 Design Principles

1. **Single source** - All popups share the same set of base styles
2. **Variant system** - Support different scenarios via `variant` and `size`
3. **Dark mode** - Use CSS variables to automatically adapt to the theme
4. **Responsive** - Mobile-first, desktop adaptive
5. **Consistent animation** - Unified enter/exit animations

### 2.2 Unified Modal Component Architecture

```
components/ui/Modal/
├── Modal.tsx           # Base Modal component
├── ModalTrigger.tsx    # Trigger (optional)
├── ModalContent.tsx    # Content area
├── ModalHeader.tsx     # Header (title + close button)
├── ModalBody.tsx       # Main body content
├── ModalFooter.tsx     # Footer button area
└── index.ts            # Unified export

components/ModalPresets/
├── ConfirmModal.tsx    # Confirmation dialog (based on base Modal)
├── AlertDialog.tsx     # Alert dialog
├── FormModal.tsx       # Form dialog
├── MediaPreviewModal.tsx # Media preview
└── CameraMonitorModal.tsx # Camera monitoring
```

### 2.3 Base Modal Component Implementation

```tsx
// components/ui/Modal/Modal.tsx
import * as React from 'react'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

export interface ModalProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
  className?: string
  overlayClassName?: string
  showCloseButton?: boolean
  onClose?: () => void
}

export const Modal: React.FC<ModalProps> = ({
  open = false,
  onOpenChange,
  children,
  className,
  overlayClassName,
  showCloseButton = true,
  onClose,
}) => {
  if (!open) return null

  const handleClose = () => {
    onOpenChange?.(false)
    onClose?.()
  }

  return (
    <>
      {/* Overlay/Backdrop - unified overlay layer */}
      <div
        className={cn(
          'fixed inset-0 z-50 bg-black/80 backdrop-blur-sm',
          'animate-in fade-in-0 duration-200',
          overlayClassName
        )}
        onClick={handleClose}
      />
      
      {/* Modal Container - unified container */}
      <div
        className={cn(
          'fixed inset-0 z-50 flex items-center justify-center',
          'p-4 sm:p-6',
          'animate-in zoom-in-95 duration-200'
        )}
        role="dialog"
        aria-modal="true"
      >
        <div
          className={cn(
            // Base styles - dark mode support
            'relative w-full bg-card text-card-foreground',
            'border border-border shadow-2xl',
            'rounded-2xl',
            // Responsive size
            'max-w-[90vw] sm:max-w-md',
            // Custom class name
            className
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button - optional */}
          {showCloseButton && (
            <button
              onClick={handleClose}
              className={cn(
                'absolute right-4 top-4',
                'rounded-lg p-1.5',
                'text-muted-foreground hover:text-foreground',
                'hover:bg-accent transition-colors',
                'touch-target min-h-[36px] min-w-[36px]'
              )}
              aria-label="关闭"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          {children}
        </div>
      </div>
    </>
  )
}

Modal.displayName = 'Modal'
```

### 2.4 Size Variants

```tsx
// components/ui/Modal/variants.ts
export const modalSizes = {
  sm: 'max-w-[90vw] sm:max-w-sm',
  md: 'max-w-[90vw] sm:max-w-md',
  lg: 'max-w-[90vw] sm:max-w-lg',
  xl: 'max-w-[90vw] sm:max-w-xl',
  '2xl': 'max-w-[90vw] sm:max-w-2xl',
  '3xl': 'max-w-[90vw] sm:max-w-3xl',
  '4xl': 'max-w-[90vw] sm:max-w-4xl',
  full: 'max-w-[95vw] sm:max-w-[90vw]',
}

export const modalVariants = {
  sizes: {
    sm: modalSizes.sm,
    md: modalSizes.md,
    lg: modalSizes.lg,
    xl: modalSizes.xl,
    '2xl': modalSizes['2xl'],
    '3xl': modalSizes['3xl'],
    '4xl': modalSizes['4xl'],
    full: modalSizes.full,
  },
  // Preset scenario variants
  presets: {
    confirm: 'sm',      // Confirmation dialog - small
    form: 'md',         // Form input - medium
    media: 'lg',        // Media preview - large
    camera: '3xl',      // Camera monitoring - extra large
    guide: '2xl',       // Exercise guide - large
  }
}
```

### 2.5 Compositional Child Components

```tsx
// components/ui/Modal/ModalHeader.tsx
export function ModalHeader({ 
  children, 
  className,
  title,
  description 
}: React.HTMLAttributes<HTMLDivElement> & { 
  title?: string
  description?: string 
}) {
  return (
    <div className={cn('px-6 py-4 border-b border-border', className)}>
      {title && (
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      )}
      {description && (
        <p className="text-sm text-muted-foreground mt-1">{description}</p>
      )}
      {children}
    </div>
  )
}

// components/ui/Modal/ModalBody.tsx
export function ModalBody({ 
  children, 
  className 
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('px-6 py-4', className)}>
      {children}
    </div>
  )
}

// components/ui/Modal/ModalFooter.tsx
export function ModalFooter({ 
  children, 
  className,
  align = 'end'
}: React.HTMLAttributes<HTMLDivElement> & { 
  align?: 'start' | 'center' | 'end' | 'stretch'
}) {
  return (
    <div 
      className={cn(
        'px-6 py-4 border-t border-border',
        'flex gap-2',
        align === 'start' && 'justify-start',
        align === 'center' && 'justify-center',
        align === 'end' && 'justify-end',
        align === 'stretch' && 'flex-col sm:flex-row',
        className
      )}
    >
      {children}
    </div>
  )
}
```

### 2.6 Preset Component: ConfirmModal

```tsx
// components/ModalPresets/ConfirmModal.tsx
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

export interface ConfirmModalProps {
  isOpen: boolean
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'destructive' | 'success'
  loading?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  icon?: React.ReactNode
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmText = '确认',
  cancelText = '取消',
  variant = 'default',
  loading = false,
  onConfirm,
  onCancel,
  icon,
}: ConfirmModalProps) {
  const handleConfirm = async () => {
    if (loading) return
    await onConfirm()
  }

  const buttonVariant = {
    default: 'default',
    destructive: 'destructive',
    success: 'default',
  }[variant]

  const buttonClassName = {
    default: 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white',
    destructive: '',
    success: 'bg-gradient-to-r from-green-500 to-emerald-500 text-white',
  }[variant]

  return (
    <Modal 
      open={isOpen} 
      onOpenChange={(open) => !open && onCancel()}
      size="sm"
      showCloseButton={false}
    >
      <ModalHeader>
        <div className="flex items-center gap-3">
          {icon && <span className="text-2xl">{icon}</span>}
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
      </ModalHeader>
      
      <ModalBody>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </ModalBody>
      
      <ModalFooter align="end">
        <Button 
          variant="outline" 
          onClick={onCancel}
          disabled={loading}
          className="flex-1 sm:flex-none"
        >
          {cancelText}
        </Button>
        <Button 
          variant={buttonVariant}
          onClick={handleConfirm}
          disabled={loading}
          className={cn('flex-1 sm:flex-none', buttonClassName)}
        >
          {loading ? '处理中...' : confirmText}
        </Button>
      </ModalFooter>
    </Modal>
  )
}
```

---

## Part Three: Special Scenario Modal Design

### 3.1 Camera Monitoring Modal (CameraMonitorModal)

**Use Case**: Real-time movement monitoring in PlanDetailPage, RehabPlanDetailPage, FitnessPlanDetailPage

**Unified Design**:
```tsx
// components/ModalPresets/CameraMonitorModal.tsx
interface CameraMonitorModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  exerciseName: string
  videoUrl?: string | null
  mediaUrl?: string | null
  t: (key: string) => string
  i18n: { language: string }
}

export function CameraMonitorModal({
  open,
  onOpenChange,
  exerciseName,
  videoUrl,
  mediaUrl,
  t,
  i18n,
}: CameraMonitorModalProps) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  // ... camera logic ...

  return (
    <Modal 
      open={open} 
      onOpenChange={onOpenChange}
      size="3xl"  // Extra large size
      className="bg-card"  // Dark mode support
    >
      <ModalHeader
        title={`${t('planDetail.realtimeMonitor')} - ${exerciseName}`}
        onClose={() => onOpenChange(false)}
      />
      
      <ModalBody className="space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTitle>错误</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
            <div className="flex gap-2 mt-2">
              <Button size="sm" onClick={handleRetry}>重试</Button>
              <Button size="sm" variant="outline" onClick={() => onOpenChange(false)}>关闭</Button>
            </div>
          </Alert>
        ) : (
          <>
            {/* Side-by-side video area */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* User camera */}
              <div>
                <p className="text-sm font-medium mb-2 text-center">{t('planDetail.yourMovement')}</p>
                <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              
              {/* Standard movement */}
              <div>
                <p className="text-sm font-medium mb-2 text-center">{t('planDetail.standardMovement')}</p>
                <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                  {videoUrl ? (
                    <video src={videoUrl} controls className="w-full h-full object-contain" />
                  ) : mediaUrl ? (
                    <img src={mediaUrl} alt={exerciseName} className="w-full h-full object-contain" />
                  ) : (
                    <p className="text-muted-foreground text-sm flex items-center justify-center h-full">
                      {t('planDetail.noDemo')}
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Tip information */}
            <Alert variant="info">
              <AlertTitle>💡 {t('planDetail.tips')}</AlertTitle>
              <AlertDescription>{t('planDetail.cameraTip')}</AlertDescription>
            </Alert>
          </>
        )}
      </ModalBody>
      
      <ModalFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          {t('planDetail.closeMonitor')}
        </Button>
      </ModalFooter>
    </Modal>
  )
}
```

### 3.2 Media Preview Modal (MediaPreviewModal)

```tsx
// components/ModalPresets/MediaPreviewModal.tsx
interface MediaPreviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: 'video' | 'image'
  url: string
  title: string
}

export function MediaPreviewModal({
  open,
  onOpenChange,
  type,
  url,
  title,
}: MediaPreviewModalProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="3xl">
      <ModalHeader
        title={title}
        onClose={() => onOpenChange(false)}
      />
      
      <ModalBody className="p-0">
        <div className="bg-black rounded-lg overflow-hidden">
          {type === 'video' ? (
            <video src={url} controls autoPlay className="w-full max-h-[70vh] object-contain" />
          ) : (
            <div className="flex items-center justify-center p-4">
              <img src={url} alt={title} className="max-w-full max-h-[70vh] object-contain" />
            </div>
          )}
        </div>
      </ModalBody>
      
      <ModalFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>关闭</Button>
      </ModalFooter>
    </Modal>
  )
}
```

### 3.3 Form Input Modal (FormModal)

```tsx
// components/ModalPresets/FormModal.tsx
interface FormModalProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: React.ReactNode
  submitText?: string
  cancelText?: string
  loading?: boolean
  onSubmit: (data: T) => void | Promise<void>
  onCancel: () => void
  isValid?: boolean
}

export function FormModal<T>({
  open,
  onOpenChange,
  title,
  description,
  children,
  submitText = '提交',
  cancelText = '取消',
  loading = false,
  onSubmit,
  onCancel,
  isValid = true,
}: FormModalProps<T>) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="md">
      <form onSubmit={(e) => { e.preventDefault(); onSubmit?.(null as unknown as T) }}>
        <ModalHeader title={title} description={description} />
        <ModalBody>{children}</ModalBody>
        <ModalFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button 
            type="submit" 
            disabled={loading || !isValid}
            className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
          >
            {loading ? '处理中...' : submitText}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}
```

---

## Part Four: Dark Mode Adaptation Plan

### 4.1 Overlay Layer Color Variables

```css
/* globals.css */
:root {
  --modal-overlay: rgba(0, 0, 0, 0.8);
  --modal-bg: oklch(1 0 0);  /* White */
  --modal-border: oklch(0.9 0.02 240);
  --modal-foreground: oklch(0.2 0.02 240);
}

.dark {
  --modal-overlay: rgba(0, 0, 0, 0.85);  /* Darker in dark mode */
  --modal-bg: oklch(0.2 0.02 240);       /* Dark gray */
  --modal-border: oklch(0.3 0.02 240);
  --modal-foreground: oklch(0.95 0.01 240);
}
```

### 4.2 Modal Component Dark Mode Adaptation

```tsx
// Modal.tsx dark mode version
<div
  className={cn(
    'relative w-full',
    // Use CSS variables
    'bg-[var(--modal-bg)] text-[var(--modal-foreground)]',
    'border-[var(--modal-border)]',
    // ... other styles
  )}
>
```

### 4.3 Child Component Style Inheritance

All child components use semantic class names such as `text-muted-foreground` and `border-border`, automatically inheriting dark mode.

---

## Part Five: Mobile Optimization

### 5.1 Special Mobile Handling

```tsx
// Modal.tsx mobile optimization
<div
  className={cn(
    'fixed inset-0 z-50 flex items-center justify-center',
    // Mobile padding
    'p-3 sm:p-4 md:p-6',
    // Bottom alignment (optional, suitable for picker-type popups)
    'sm:items-center',
    className
  )}
>
  <div
    className={cn(
      // Full width on mobile
      'w-full sm:max-w-md',
      // Max height + scrolling
      'max-h-[85vh] sm:max-h-none overflow-y-auto',
      // Corner radius
      'rounded-t-2xl sm:rounded-2xl',
      // Shadow
      'shadow-2xl'
    )}
  >
```

### 5.2 Touch-Friendly Button Sizes

```tsx
// ModalFooter mobile optimization
<div className={cn(
  'flex gap-2',
  // Vertical arrangement on mobile
  'flex-col sm:flex-row',
  // Minimum button height
  '[&>button]:min-h-[44px]'
)}>
```

---

## Part Six: Migration Checklist

### 6.1 Files to Create

| File | Type | Content | Priority |
|------|------|------|--------|
| `components/ui/Modal/Modal.tsx` | New | Base Modal component | P0 |
| `components/ui/Modal/ModalHeader.tsx` | New | Header component | P0 |
| `components/ui/Modal/ModalBody.tsx` | New | Body component | P0 |
| `components/ui/Modal/ModalFooter.tsx` | New | Footer component | P0 |
| `components/ui/Modal/index.ts` | New | Unified export | P0 |
| `components/ModalPresets/ConfirmModal.tsx` | New | Confirmation dialog | P0 |
| `components/ModalPresets/CameraMonitorModal.tsx` | New | Camera monitoring | P1 |
| `components/ModalPresets/MediaPreviewModal.tsx` | New | Media preview | P1 |
| `components/ModalPresets/FormModal.tsx` | New | Form input | P1 |

### 6.2 Pages to Modify

| Page | Modal Used | Change | Priority |
|------|-------------|------|--------|
| `MyPlansPage.tsx` | ConfirmModal | Use the new ConfirmModal | P0 |
| `ExercisesPage.tsx` | SurgeryDateModal | Use the new FormModal | P0 |
| `PlanDetailPage.tsx` | PoseMonitorModal | Use the new CameraMonitorModal | P0 |
| `PlanDetailPage.tsx` | MediaPreviewModal | Use the new MediaPreviewModal | P0 |
| `PlanDetailPage.tsx` | ExerciseGuideModal | Use the new FormModal | P0 |
| `RehabPlanDetailPage.tsx` | PoseMonitorModal | Use the new CameraMonitorModal | P1 |
| `FitnessPlanDetailPage.tsx` | PoseMonitorModal | Use the new CameraMonitorModal | P1 |

### 6.3 Deprecated Files

| File | Handling |
|------|----------|
| `components/ConfirmModal.tsx` | Delete (replaced by ModalPresets/ConfirmModal) |
| `components/ui/Dialog.tsx` | Keep (still usable for simple scenarios) |

---

## Part Seven: Complete Effort Estimate

| Phase | Content | Estimated Time |
|------|------|----------|
| **Phase 1** | Create the base Modal component system | 3h |
| **Phase 2** | Create preset components (Confirm, Form, Media, Camera) | 3h |
| **Phase 3** | Migrate PlanDetailPage (3 modals) | 2h |
| **Phase 4** | Migrate ExercisesPage + MyPlansPage | 1h |
| **Phase 5** | Migrate Rehab/FitnessPlanDetailPage | 1h |
| **Phase 6** | Dark mode adaptation testing | 1h |
| **Phase 7** | Mobile adaptation testing | 1h |
| **Total** | | **12 hours** |

---

## Part Eight: Runna-Style Popup Design

### 8.1 Color Scheme

| Element | Light Mode | Dark Mode (Runna) |
|------|----------|-----------------|
| Overlay | `rgba(0,0,0,0.5)` | `rgba(0,0,0,0.85)` |
| Background | `#FFFFFF` | `#1E1E1E` |
| Border | `#E5E5E5` | `#333333` |
| Title | `#1A1A1A` | `#FFFFFF` |
| Description | `#666666` | `#A0A0A0` |

### 8.2 Design Characteristics

```tsx
// Runna-style confirmation dialog
<ConfirmModal
  isOpen={true}
  title="确认操作"
  description="这是一个使用 Runna 风格的确认对话框"
  variant="destructive"
  // In dark mode:
  // - Dark background #1E1E1E
  // - Light border #333333
  // - White title
  // - Gray description
  // - Gradient button stays purple
/>
```

---

## Part Nine: Summary and Recommendations

### 9.1 Core Issues

1. **Code duplication**: 6 inline modals, each ~80 lines of similar code
2. **Inconsistent styles**: Overlay opacity, corner radius, and width are inconsistent
3. **No dark mode support**: Hardcoded `bg-white`, `text-gray-600`
4. **Poor mobile experience**: No optimization for small screens

### 9.2 Advantages of the Solution

1. **Unified management**: All popups share base components
2. **Consistent style**: Unified overlay, corner radius, animation
3. **Dark mode**: Uses CSS variables, automatically adapts
4. **Mobile-friendly**: Responsive sizes, touch optimization

### 9.3 Implementation Recommendations

1. **Create the base components first**, validate the dark mode effect
2. **Start migrating from one page** (PlanDetailPage recommended)
3. **Gradually replace** the inline modals on other pages
4. **Finally delete** the old ConfirmModal.tsx

---

**Awaiting your instructions to begin implementation.**
