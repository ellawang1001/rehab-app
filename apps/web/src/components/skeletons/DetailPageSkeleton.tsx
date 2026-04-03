import { Skeleton } from '@/components/ui/Skeleton'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'

/**
 * 详情页面骨架屏 - 用于 PlanDetailPage, ProfilePage 等
 */
export function DetailPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="space-y-2">
        <Skeleton variant="heading" className="h-8 w-3/4" />
        <Skeleton variant="text" className="h-4 w-1/2" />
      </div>

      {/* Main Card */}
      <Card className="bg-card border-border">
        <CardHeader className="space-y-2">
          <Skeleton variant="title" className="h-6 w-2/3" />
          <Skeleton variant="text" className="h-4 w-full" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton variant="image" className="h-48 w-full" />
          <div className="space-y-2">
            <Skeleton variant="text" className="h-4 w-full" />
            <Skeleton variant="text" className="h-4 w-full" />
            <Skeleton variant="text" className="h-4 w-2/3" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * 表单页面骨架屏
 */
export function FormPageSkeleton() {
  return (
    <Card className="bg-card border-border max-w-2xl">
      <CardHeader className="space-y-2">
        <Skeleton variant="title" className="h-6 w-1/2" />
        <Skeleton variant="text" className="h-4 w-2/3" />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Skeleton variant="text" className="h-4 w-1/4" />
          <Skeleton variant="text" className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton variant="text" className="h-4 w-1/4" />
          <Skeleton variant="text" className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton variant="text" className="h-4 w-1/4" />
          <Skeleton variant="text" className="h-24 w-full" />
        </div>
        <div className="flex gap-2 pt-4">
          <Skeleton variant="button" className="w-24" />
          <Skeleton variant="button" className="w-24" />
        </div>
      </CardContent>
    </Card>
  )
}
