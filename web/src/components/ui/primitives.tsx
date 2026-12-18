import { cva, type VariantProps } from 'class-variance-authority'
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref
} from 'react'
import { cn } from '../../lib/cn'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors duration-150 cursor-pointer disabled:pointer-events-none disabled:opacity-45 select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)]',
        ink:
          'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] hover:opacity-90',
        surface:
          'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]',
        secondary:
          'bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-subtle)]',
        outline:
          'bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/60',
        ghost:
          'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
      },
      size: {
        sm: 'h-8 px-3.5 text-xs',
        md: 'h-9 px-4 text-sm',
        lg: 'h-10 px-5 text-sm',
        icon: 'h-9 w-9 p-0'
      }
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md'
    }
  }
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap leading-4',
  {
    variants: {
      tone: {
        neutral: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]',
        accent: 'bg-[var(--accent-soft)] text-[var(--accent-text)]',
        covered: 'bg-[var(--status-covered-bg)] text-[var(--status-covered-text)]',
        partial: 'bg-[var(--status-partial-bg)] text-[var(--status-partial-text)]',
        gap: 'bg-[var(--status-gap-bg)] text-[var(--status-gap-text)]',
        archive: 'bg-[var(--status-archive-bg)] text-[var(--status-archive-text)]',
        agency: 'bg-[var(--status-agency-bg)] text-[var(--status-agency-text)]',
        example: 'bg-[var(--status-example-bg)] text-[var(--status-example-text)]'
      }
    },
    defaultVariants: {
      tone: 'neutral'
    }
  }
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] [box-shadow:var(--shadow-card)]',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pt-5 pb-3', className)} {...props} />
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        'text-base font-semibold tracking-[-0.015em] text-[var(--text-primary)]',
        className
      )}
      {...props}
    />
  )
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('mt-1 max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)]', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 pb-5', className)} {...props} />
}

export function Input({
  className,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] focus:border-[var(--accent)]',
        className
      )}
      {...props}
    />
  )
}

export function SectionHeader({
  title,
  subtitle,
  actions
}: {
  readonly title: string
  readonly subtitle?: string
  readonly actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-[var(--border-subtle)]">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--text-primary)] sm:text-[1.75rem] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">{actions}</div>}
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  readonly icon?: ReactNode
  readonly title: string
  readonly description: string
  readonly action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface-card)] px-6 py-12 text-center">
      {icon && <div className="mb-3 text-[var(--text-muted)]">{icon}</div>}
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
