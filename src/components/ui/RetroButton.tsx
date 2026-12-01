import type { ButtonHTMLAttributes, ReactNode } from 'react'

export interface RetroButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
}

export function RetroButton({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  className = '',
  disabled,
  ...props
}: RetroButtonProps) {
  const sizeStyles = {
    sm: 'text-xs px-2.5 py-1 gap-1.5',
    md: 'text-xs px-3.5 py-2 gap-2',
    lg: 'text-sm px-5 py-2.5 gap-2.5 font-bold',
  }[size]

  const variantStyles = {
    primary:
      'bg-[#B7C49B] text-[#171717] border-[#141414] hover:bg-[#c6d4ab] active:bg-[#a5b289] shadow-[2px_2px_0px_#000000]',
    secondary:
      'bg-[#242424] text-[#E8E8E8] border-[#3A3A3A] hover:bg-[#2E2E2E] hover:border-[#555555] shadow-[2px_2px_0px_#000000]',
    ghost:
      'bg-transparent text-[#E8E8E8] border-[#3A3A3A] hover:bg-[#242424] shadow-[1px_1px_0px_#000000]',
    danger:
      'bg-[#2A1E1E] text-[#FF8585] border-[#5A2E2E] hover:bg-[#3D2525] shadow-[2px_2px_0px_#000000]',
  }[variant]

  const disabledStyles = disabled
    ? 'opacity-40 cursor-not-allowed shadow-none active:translate-x-0 active:translate-y-0'
    : 'cursor-pointer active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#000000]'

  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center font-heading font-semibold uppercase tracking-wider border transition-colors select-none ${sizeStyles} ${variantStyles} ${disabledStyles} ${className}`}
      {...props}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  )
}
