import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

export function DialogContent({
  children,
  className,
  restoreFocus,
  closeLabel = 'Закрыть',
  landingTheme
}: {
  readonly children: ReactNode
  readonly className?: string
  readonly closeLabel?: string
  readonly restoreFocus?: () => void
  readonly landingTheme?: 'dark' | 'light'
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          'fixed inset-0 z-50 backdrop-blur-[2px]',
          landingTheme === 'dark' ? 'bg-black/75' : 'bg-black/50'
        )}
      />
      <DialogPrimitive.Content
        data-landing-theme={landingTheme}
        onCloseAutoFocus={restoreFocus ? e=>{e.preventDefault();restoreFocus()} : undefined}
        className={cn(
          'talap-dialog-surface fixed left-1/2 top-1/2 z-50 max-h-[88dvh] w-[min(94vw,44rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-2xl',
          landingTheme && 'talap-landing-mono',
          className
        )}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ children, className }: { readonly children: ReactNode; readonly className?: string }) {
  return <div className={cn('pr-8', className)}>{children}</div>
}

export function DialogTitle({ children, className }: { readonly children: ReactNode; readonly className?: string }) {
  return (
    <DialogPrimitive.Title
      className={cn('text-lg font-semibold tracking-tight text-[var(--text-primary)]', className)}
    >
      {children}
    </DialogPrimitive.Title>
  )
}

export function DialogDescription({
  children,
  className
}: {
  readonly children: ReactNode
  readonly className?: string
}) {
  return (
    <DialogPrimitive.Description className={cn('mt-1 text-sm text-[var(--text-secondary)]', className)}>
      {children}
    </DialogPrimitive.Description>
  )
}
