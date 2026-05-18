interface LogoProps {
  className?: string
}

/** GymLog 品牌图标（单一来源）。className 控制尺寸，如 "h-8 w-8"。 */
export function Logo({ className = 'h-8 w-8' }: LogoProps) {
  return (
    <img
      src="/favicon-192.png"
      alt="GymLog"
      className={`${className} rounded-lg object-contain`}
    />
  )
}
