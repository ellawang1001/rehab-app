import { useEffect, useState } from 'react'
import Lottie, { type LottieRefCurrentProps } from 'lottie-react'

/** 取 Lottie JSON 并渲染。autoplay=false 时停在第 0 帧当海报。 */
export default function LottieBox({
  src,
  autoplay = false,
  loop = true,
  className,
  lottieRef,
}: {
  src?: string
  autoplay?: boolean
  loop?: boolean
  className?: string
  lottieRef?: React.RefObject<LottieRefCurrentProps>
}) {
  const [data, setData] = useState<unknown | null>(null)

  useEffect(() => {
    let alive = true
    setData(null)
    if (!src) return
    fetch(src)
      .then((r) => (r.ok ? r.json() : null)) // 404/500 等不解析，避免拿到错误体
      .then((j) => {
        // 必须像 Lottie 动画（有 layers 数组），否则 lottie 读 layers.length 会崩
        if (alive && j && typeof j === 'object' && Array.isArray((j as { layers?: unknown }).layers)) {
          setData(j)
        }
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [src])

  if (!data) return <div className={className} />
  return (
    <Lottie
      lottieRef={lottieRef}
      animationData={data}
      autoplay={autoplay}
      loop={loop}
      className={className}
    />
  )
}
