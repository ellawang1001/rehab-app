import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const skeletonVariants = cva(
  "animate-pulse rounded-md bg-muted",
  {
    variants: {
      variant: {
        default: "",
        text: "h-4 w-full",
        title: "h-6 w-2/3",
        heading: "h-8 w-3/4",
        circle: "rounded-full",
        card: "h-32 w-full",
        cardHeader: "h-8 w-3/4",
        cardContent: "h-4 w-full",
        avatar: "h-10 w-10 rounded-full",
        button: "h-10 w-24",
        image: "h-48 w-full rounded-lg",
        thumbnail: "h-20 w-20 rounded",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {}

function Skeleton({ className, variant, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(skeletonVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Skeleton }
