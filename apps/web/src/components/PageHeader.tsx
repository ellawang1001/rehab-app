import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

/**
 * 统一页头：app 图标 + 页名（可带副标题）。固定在顶部，滚动不动。
 * - 主 tab 页：默认大标题（text-2xl）。
 * - 详情/子页：传 `back`（可选 `backTo`），图标左侧出现返回箭头，标题用较小字号。
 * 用法：放在页面容器（px-4，不要 pt）的最上方。
 */
export function PageHeader({
  title,
  subtitle,
  back,
  backTo,
}: {
  title: string
  subtitle?: string
  back?: boolean
  backTo?: string
}) {
  const navigate = useNavigate()
  return (
    <div className="pt-safe-header sticky top-0 z-30 -mx-4 mb-3 flex items-center gap-2.5 border-b border-gray-200/60 bg-[#F6F7F9]/85 px-4 pb-3 backdrop-blur">
      {back && (
        <button
          type="button"
          onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
          aria-label="back"
          className="-ml-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-600 transition-transform active:scale-90"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}
      <img
        src="/favicon-192.png"
        alt=""
        className={`${back ? 'h-8 w-8' : 'h-9 w-9'} shrink-0 rounded-xl shadow-sm`}
        draggable={false}
      />
      <div className="min-w-0">
        <h1 className={`font-bold leading-tight text-[#34322E] ${back ? 'line-clamp-2 text-lg' : 'text-2xl'}`}>
          {title}
        </h1>
        {subtitle && <p className="truncate text-xs text-gray-400">{subtitle}</p>}
      </div>
    </div>
  )
}

export default PageHeader
