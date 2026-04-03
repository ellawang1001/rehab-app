import { Skeleton } from '@/components/ui/Skeleton'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'

/**
 * 单个计划卡片的骨架屏
 */
export function PlanCardSkeleton() {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="space-y-2">
        <Skeleton variant="title" className="h-6 w-3/4" />
        <Skeleton variant="text" className="h-4 w-1/2" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton variant="text" className="h-4 w-full" />
        <Skeleton variant="text" className="h-4 w-2/3" />
        <div className="flex gap-2 pt-2">
          <Skeleton variant="button" className="flex-1" />
          <Skeleton variant="button" className="w-20" />
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * 计划列表骨架屏 - 用于 MyPlansPage, ExercisesPage
 */
export function PlanListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <PlanCardSkeleton key={i} />
      ))}
    </div>
  )
}
