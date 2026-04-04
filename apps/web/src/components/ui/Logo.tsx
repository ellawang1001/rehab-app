import React from 'react'

interface LogoProps {
  className?: string
}

export function Logo({ className = '' }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
    </svg>
  )
}
