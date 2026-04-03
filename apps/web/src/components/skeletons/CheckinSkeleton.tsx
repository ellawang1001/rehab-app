import { Skeleton } from '@/components/ui/Skeleton'
import { Card, CardContent } from '@/components/ui/Card'

/**
 * 打卡历史列表骨架屏 - 用于 CheckinHistoryPage
 */
export function CheckinItemSkeleton() {
  return (
    <Card className="bg-card border-border">
      <CardContent className="py-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-2 flex-1">
              <Skeleton variant="title" className="h-5 w-1/3" />
              <Skeleton variant="text" className="h-4 w-1/4" />
            </div>
            <Skeleton variant="button" className="w-16" />
          </div>
          <div className="flex gap-4">
            <Skeleton variant="text" className="h-4 w-32" />
            <Skeleton variant="text" className="h-4 w-24" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function CheckinListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <CheckinItemSkeleton key={i} />
      ))}
    </div>
  )
}

/**
 * 今日打卡任务骨架屏
 */
export function TodayCheckinSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="bg-card border-border">
          <CardContent className="py-4">
            <div className="flex items-center gap-4">
              <Skeleton variant="circle" className="h-10 w-10" />
              <div className="space-y-2 flex-1">
                <Skeleton variant="title" className="h-5 w-2/3" />
                <Skeleton variant="text" className="h-4 w-1/3" />
              </div>
              <Skeleton variant="button" className="w-20" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
