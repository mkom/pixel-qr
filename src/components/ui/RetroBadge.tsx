import type { ReactNode } from 'react'

export interface RetroBadgeProps {
  children: ReactNode
  variant?: 'default' | 'accent' | 'dark' | 'outline'
  className?: string
}

export function RetroBadge({
  children,
  variant = 'default',
  className = '',
}: RetroBadgeProps) {
  const variantStyles = {
    default: 'bg-[#242424] text-[#E8E8E8] border-[#3A3A3A]',
    accent: 'bg-[#B7C49B] text-[#171717] border-[#171717] font-bold',
    dark: 'bg-[#171717] text-[#E8E8E8] border-[#3A3A3A]',
    outline: 'bg-transparent text-[#E8E8E8] border-[#3A3A3A]',
  }[variant]

  return (
    <span
      className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase px-1.5 py-0.5 border shadow-[1px_1px_0px_#000000] tracking-wider select-none ${variantStyles} ${className}`}
    >
      {children}
    </span>
  )
}
