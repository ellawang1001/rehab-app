import type { CSSProperties } from 'react'

// 有图标的部位（髋 HIP 暂不展示，无图则不渲染）
const HAS_ICON = new Set(['neck', 'shoulder', 'elbow', 'wrist', 'lumbar', 'knee', 'ankle'])

/** 部位图标：解剖插画 PNG（public/bodyparts/*.png）。无对应图（如髋）则不渲染。 */
export default function BodyPartIcon({
  part,
  className,
  style,
}: {
  part?: string | null
  className?: string
  style?: CSSProperties
}) {
  const key = (part || '').toLowerCase()
  if (!HAS_ICON.has(key)) return null
  return <img src={`/bodyparts/${key}.png`} alt="" className={className} style={style} draggable={false} />
}
