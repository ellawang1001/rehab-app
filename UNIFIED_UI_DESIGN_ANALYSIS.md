# 康复助手 - 统一 UI 风格设计分析报告

## 执行摘要

本报告在之前架构分析的基础上，**特别针对弹窗/对话框/模态框的统一风格**进行深入分析，并提供完整的设计系统改造方案。

**核心问题**: 当前项目存在多种弹窗样式，缺乏统一的设计规范：

| 组件 | 文件位置 | 背景遮罩 | 圆角 | 宽度 | 问题 |
|------|----------|----------|------|------|------|
| ConfirmModal | `components/ConfirmModal.tsx` | `bg-black/90 backdrop-blur` | `rounded-2xl` | `w-[90%] max-w-sm` | 独立实现 |
| Dialog | `components/ui/Dialog.tsx` | `bg-black/50` | `rounded-lg` | `max-w-sm` | 简单封装 |
| Sheet | `components/ui/Sheet.tsx` | `bg-black/90` | - | `w-3/4` | Radix UI 封装 |
| PoseMonitorModal | `PlanDetailPage.tsx:259` | `bg-black bg-opacity-50` | `rounded-lg` | `max-w-4xl` | 内联实现 |
| MediaPreviewModal | `PlanDetailPage.tsx:1102` | `bg-black bg-opacity-50` | `rounded-lg` | `max-w-4xl` | 内联实现 |
| ExerciseGuideModal | `PlanDetailPage.tsx:1165` | `bg-black bg-opacity-50` | `rounded-lg` | `max-w-2xl` | 内联实现 |
| SurgeryDateModal | `ExercisesPage.tsx:286` | `bg-black/50 backdrop-blur-sm` | `rounded-2xl` | `max-w-md` | 内联实现 |

---

## 第一部分：现有弹窗组件详细分析

### 1.1 ConfirmModal（确认对话框）

**位置**: `components/ConfirmModal.tsx`

**当前实现**:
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

**特点**:
- ✅ 使用 `backdrop-blur` 毛玻璃效果
- ✅ 响应式设计 (`w-[90%]` + `max-w-sm`)
- ✅ 动画效果 (`fade-in`, `scale-in`)
- ✅ 支持 `destructive` 变体
- ❌ 硬编码样式，无法复用

### 1.2 Dialog（基础对话框）

**位置**: `components/ui/Dialog.tsx`

**当前实现**:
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

**特点**:
- ✅ 简单的组合式组件
- ✅ 支持 `DialogHeader`, `DialogFooter` 等子组件
- ❌ 遮罩透明度固定 `50%`
- ❌ 无动画效果
- ❌ 尺寸固定 `max-w-sm`

### 1.3 Sheet（侧边抽屉）

**位置**: `components/ui/Sheet.tsx`

**当前实现**: 基于 Radix UI 的封装，支持四个方向。

**特点**:
- ✅ 完整的动画支持
- ✅ 多方向支持 (top/bottom/left/right)
- ✅ 暗色模式支持 (`bg-background`)
- ✅ 可访问性支持
- ❌ 复杂，学习成本高

### 1.4 内联模态框（三个详情页面）

**位置**: 
- `PlanDetailPage.tsx` (3 个：PoseMonitor, MediaPreview, ExerciseGuide)
- `RehabPlanDetailPage.tsx` (1 个：PoseMonitor)
- `FitnessPlanDetailPage.tsx` (1 个：PoseMonitor)
- `ExercisesPage.tsx` (1 个：SurgeryDate)

**共同问题**:
- ❌ 代码重复 - 相同的遮罩层结构写了 6 次
- ❌ 样式不统一 - 有的用 `bg-opacity-50`, 有的用 `backdrop-blur`
- ❌ 尺寸不一致 - `max-w-2xl`, `max-w-4xl`, `max-w-md`
- ❌ 关闭按钮不统一 - 有的用 SVG，有的没关闭按钮
- ❌ 暗色模式不支持 - 硬编码 `bg-white`

---

## 第二部分：统一设计系统方案

### 2.1 设计原则

1. **单一来源** - 所有弹窗共享同一套基础样式
2. **变体系统** - 通过 `variant` 和 `size` 支持不同场景
3. **暗色模式** - 使用 CSS 变量，自动适配主题
4. **响应式** - 移动端优先，桌面端自适应
5. **动画一致** - 统一的进入/退出动画

### 2.2 统一 Modal 组件架构

```
components/ui/Modal/
├── Modal.tsx           # 基础 Modal 组件
├── ModalTrigger.tsx    # 触发器（可选）
├── ModalContent.tsx    # 内容区域
├── ModalHeader.tsx     # 头部（标题 + 关闭按钮）
├── ModalBody.tsx       # 主体内容
├── ModalFooter.tsx     # 底部按钮区
└── index.ts            # 统一导出

components/ModalPresets/
├── ConfirmModal.tsx    # 确认对话框（基于基础 Modal）
├── AlertDialog.tsx     # 警告对话框
├── FormModal.tsx       # 表单对话框
├── MediaPreviewModal.tsx # 媒体预览
└── CameraMonitorModal.tsx # 摄像头监测
```

### 2.3 基础 Modal 组件实现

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
      {/* Overlay/Backdrop - 统一遮罩层 */}
      <div
        className={cn(
          'fixed inset-0 z-50 bg-black/80 backdrop-blur-sm',
          'animate-in fade-in-0 duration-200',
          overlayClassName
        )}
        onClick={handleClose}
      />
      
      {/* Modal Container - 统一容器 */}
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
            // 基础样式 - 暗色模式支持
            'relative w-full bg-card text-card-foreground',
            'border border-border shadow-2xl',
            'rounded-2xl',
            // 响应式尺寸
            'max-w-[90vw] sm:max-w-md',
            // 自定义类名
            className
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* 关闭按钮 - 可选 */}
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

### 2.4 尺寸变体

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
  // 预设场景变体
  presets: {
    confirm: 'sm',      // 确认对话框 - 小号
    form: 'md',         // 表单输入 - 中号
    media: 'lg',        // 媒体预览 - 大号
    camera: '3xl',      // 摄像头监测 - 超大号
    guide: '2xl',       // 动作指导 - 大号
  }
}
```

### 2.5 组合式子组件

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

### 2.6 预设组件：ConfirmModal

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

## 第三部分：特殊场景模态框设计

### 3.1 摄像头监测模态框 (CameraMonitorModal)

**使用场景**: PlanDetailPage, RehabPlanDetailPage, FitnessPlanDetailPage 的实时动作监测

**统一设计**:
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

  // ... 摄像头逻辑 ...

  return (
    <Modal 
      open={open} 
      onOpenChange={onOpenChange}
      size="3xl"  // 超大尺寸
      className="bg-card"  // 暗色模式支持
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
            {/* 并排视频区域 */}
            <div className="grid md:grid-cols-2 gap-4">
              {/* 用户摄像头 */}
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
              
              {/* 标准动作 */}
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
            
            {/* 提示信息 */}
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

### 3.2 媒体预览模态框 (MediaPreviewModal)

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

### 3.3 表单输入模态框 (FormModal)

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

## 第四部分：暗色模式适配方案

### 4.1 遮罩层颜色变量

```css
/* globals.css */
:root {
  --modal-overlay: rgba(0, 0, 0, 0.8);
  --modal-bg: oklch(1 0 0);  /* 白色 */
  --modal-border: oklch(0.9 0.02 240);
  --modal-foreground: oklch(0.2 0.02 240);
}

.dark {
  --modal-overlay: rgba(0, 0, 0, 0.85);  /* 暗色模式更深 */
  --modal-bg: oklch(0.2 0.02 240);       /* 深灰色 */
  --modal-border: oklch(0.3 0.02 240);
  --modal-foreground: oklch(0.95 0.01 240);
}
```

### 4.2 Modal 组件暗色适配

```tsx
// Modal.tsx 暗色模式版本
<div
  className={cn(
    'relative w-full',
    // 使用 CSS 变量
    'bg-[var(--modal-bg)] text-[var(--modal-foreground)]',
    'border-[var(--modal-border)]',
    // ... 其他样式
  )}
>
```

### 4.3 子组件样式继承

所有子组件使用 `text-muted-foreground`, `border-border` 等语义化类名，自动继承暗色模式。

---

## 第五部分：移动端优化

### 5.1 移动端特殊处理

```tsx
// Modal.tsx 移动端优化
<div
  className={cn(
    'fixed inset-0 z-50 flex items-center justify-center',
    // 移动端内边距
    'p-3 sm:p-4 md:p-6',
    // 底部对齐（可选，适合选择器类弹窗）
    'sm:items-center',
    className
  )}
>
  <div
    className={cn(
      // 移动端全宽
      'w-full sm:max-w-md',
      // 最大高度 + 滚动
      'max-h-[85vh] sm:max-h-none overflow-y-auto',
      // 圆角
      'rounded-t-2xl sm:rounded-2xl',
      // 阴影
      'shadow-2xl'
    )}
  >
```

### 5.2 触摸友好的按钮尺寸

```tsx
// ModalFooter 移动端优化
<div className={cn(
  'flex gap-2',
  // 移动端垂直排列
  'flex-col sm:flex-row',
  // 按钮最小高度
  '[&>button]:min-h-[44px]'
)}>
```

---

## 第六部分：迁移清单

### 6.1 需要创建的文件

| 文件 | 类型 | 内容 | 优先级 |
|------|------|------|--------|
| `components/ui/Modal/Modal.tsx` | 新增 | 基础 Modal 组件 | P0 |
| `components/ui/Modal/ModalHeader.tsx` | 新增 | 头部组件 | P0 |
| `components/ui/Modal/ModalBody.tsx` | 新增 | 主体组件 | P0 |
| `components/ui/Modal/ModalFooter.tsx` | 新增 | 底部组件 | P0 |
| `components/ui/Modal/index.ts` | 新增 | 统一导出 | P0 |
| `components/ModalPresets/ConfirmModal.tsx` | 新增 | 确认对话框 | P0 |
| `components/ModalPresets/CameraMonitorModal.tsx` | 新增 | 摄像头监测 | P1 |
| `components/ModalPresets/MediaPreviewModal.tsx` | 新增 | 媒体预览 | P1 |
| `components/ModalPresets/FormModal.tsx` | 新增 | 表单输入 | P1 |

### 6.2 需要修改的页面

| 页面 | 使用的模态框 | 改动 | 优先级 |
|------|-------------|------|--------|
| `MyPlansPage.tsx` | ConfirmModal | 使用新 ConfirmModal | P0 |
| `ExercisesPage.tsx` | SurgeryDateModal | 使用新 FormModal | P0 |
| `PlanDetailPage.tsx` | PoseMonitorModal | 使用新 CameraMonitorModal | P0 |
| `PlanDetailPage.tsx` | MediaPreviewModal | 使用新 MediaPreviewModal | P0 |
| `PlanDetailPage.tsx` | ExerciseGuideModal | 使用新 FormModal | P0 |
| `RehabPlanDetailPage.tsx` | PoseMonitorModal | 使用新 CameraMonitorModal | P1 |
| `FitnessPlanDetailPage.tsx` | PoseMonitorModal | 使用新 CameraMonitorModal | P1 |

### 6.3 废弃的文件

| 文件 | 处理方式 |
|------|----------|
| `components/ConfirmModal.tsx` | 删除（由 ModalPresets/ConfirmModal 替代） |
| `components/ui/Dialog.tsx` | 保留（简单场景仍可使用） |

---

## 第七部分：完整工作量估算

| 阶段 | 内容 | 预估时间 |
|------|------|----------|
| **阶段 1** | 创建基础 Modal 组件系统 | 3h |
| **阶段 2** | 创建预设组件 (Confirm, Form, Media, Camera) | 3h |
| **阶段 3** | 迁移 PlanDetailPage (3 个模态框) | 2h |
| **阶段 4** | 迁移 ExercisesPage + MyPlansPage | 1h |
| **阶段 5** | 迁移 Rehab/FitnessPlanDetailPage | 1h |
| **阶段 6** | 暗色模式适配测试 | 1h |
| **阶段 7** | 移动端适配测试 | 1h |
| **总计** | | **12 小时** |

---

## 第八部分：Runna 风格弹窗设计

### 8.1 颜色方案

| 元素 | 浅色模式 | 暗色模式 (Runna) |
|------|----------|-----------------|
| 遮罩 | `rgba(0,0,0,0.5)` | `rgba(0,0,0,0.85)` |
| 背景 | `#FFFFFF` | `#1E1E1E` |
| 边框 | `#E5E5E5` | `#333333` |
| 标题 | `#1A1A1A` | `#FFFFFF` |
| 描述 | `#666666` | `#A0A0A0` |

### 8.2 设计特征

```tsx
// Runna 风格确认对话框
<ConfirmModal
  isOpen={true}
  title="确认操作"
  description="这是一个使用 Runna 风格的确认对话框"
  variant="destructive"
  // 暗色模式下：
  // - 深色背景 #1E1E1E
  // - 淡色边框 #333333
  // - 白色标题
  // - 灰色描述
  // - 渐变按钮保持紫色
/>
```

---

## 第九部分：总结与建议

### 9.1 核心问题

1. **代码重复**: 6 处内联模态框，每处 ~80 行相似代码
2. **风格不统一**: 遮罩透明度、圆角大小、宽度不一致
3. **暗色模式不支持**: 硬编码 `bg-white`, `text-gray-600`
4. **移动端体验差**: 没有针对小屏幕优化

### 9.2 解决方案优势

1. **统一管理**: 所有弹窗共享基础组件
2. **风格一致**: 统一的遮罩、圆角、动画
3. **暗色模式**: 使用 CSS 变量，自动适配
4. **移动端友好**: 响应式尺寸，触摸优化

### 9.3 实施建议

1. **先创建基础组件**, 验证暗色模式效果
2. **从一个页面开始迁移** (建议 PlanDetailPage)
3. **逐步替换** 其他页面的内联模态框
4. **最后删除** 旧的 ConfirmModal.tsx

---

**等待您的指令开始实施。**
