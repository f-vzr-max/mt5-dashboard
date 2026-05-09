import { cn } from '@/lib/utils'
import { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'ghost' | 'active' | 'outline'
  size?: 'sm' | 'md'
}

const variantClasses = {
  default: 'bg-slate-700 text-slate-200 hover:bg-slate-600',
  ghost: 'text-slate-400 hover:text-slate-200 hover:bg-slate-800',
  active: 'bg-blue-600 text-white hover:bg-blue-500',
  outline: 'border border-slate-700 text-slate-400 hover:text-slate-200 hover:bg-slate-800',
}

const sizeClasses = {
  sm: 'px-3 py-1.5 text-xs min-h-8',
  md: 'px-4 py-2 text-sm min-h-10',
}

export function Button({ variant = 'default', size = 'sm', className, children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded font-medium transition-colors',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
