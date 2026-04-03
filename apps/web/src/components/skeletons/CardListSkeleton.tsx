import { Skeleton } from '@/components/ui/Skeleton'
import { Card, CardContent } from '@/components/ui/Card'

/**
 * 通用卡片列表骨架屏 - 用于 Dashboard, Stats 等页面
 */
export function CardListSkeleton({
  count = 4,
  height = 'default',
}: {
  count?: number
  height?: 'sm' | 'default' | 'lg'
}) {
  const heights = {
    sm: 'h-24',
    default: 'h-32',
    lg: 'h-48',
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="bg-card border-border">
          <CardContent className={heights[height]}>
            <div className="space-y-3">
              <Skeleton variant="title" className="h-6 w-2/3" />
              <Skeleton variant="text" className="h-4 w-full" />
              <Skeleton variant="text" className="h-4 w-3/4" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/**
 * 统计卡片骨架屏
 */
export function StatsCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="bg-card border-border">
          <CardContent className="py-6">
            <div className="space-y-3">
              <Skeleton variant="circle" className="h-10 w-10" />
              <Skeleton variant="text" className="h-4 w-1/2" />
              <Skeleton variant="title" className="h-8 w-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

/**
 * 表格列表骨架屏 - 用于 Admin 管理页面
 */
export function TableListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <Card className="bg-card border-border">
      <div className="overflow-hidden">
        <table className="w-full">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="p-3 text-left"><Skeleton variant="text" className="h-4 w-24" /></th>
              <th className="p-3 text-left"><Skeleton variant="text" className="h-4 w-32" /></th>
              <th className="p-3 text-left"><Skeleton variant="text" className="h-4 w-20" /></th>
              <th className="p-3 text-left"><Skeleton variant="text" className="h-4 w-20" /></th>
              <th className="p-3 text-left"><Skeleton variant="text" className="h-4 w-28" /></th>
              <th className="p-3 text-left"><Skeleton variant="text" className="h-4 w-24" /></th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className="border-b">
                <td className="p-3"><Skeleton variant="text" className="h-4 w-full" /></td>
                <td className="p-3"><Skeleton variant="text" className="h-4 w-3/4" /></td>
                <td className="p-3"><Skeleton variant="text" className="h-6 w-16 rounded" /></td>
                <td className="p-3"><Skeleton variant="text" className="h-6 w-16 rounded" /></td>
                <td className="p-3"><Skeleton variant="text" className="h-4 w-24" /></td>
                <td className="p-3"><div className="flex gap-2"><Skeleton variant="button" className="w-16" /><Skeleton variant="button" className="w-12" /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
