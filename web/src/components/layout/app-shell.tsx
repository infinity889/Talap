import {
  BarChart3,
  GraduationCap,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  Wrench
} from 'lucide-react'
import type { ReactNode } from 'react'
import talapLogo from '../../assets/talap-logo.png'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import type { SnapshotProfile, UserRole } from '../../types/talap'
import { Button } from '../ui/primitives'
import { useTheme } from './use-theme'

interface AppShellProps {
  readonly activeRole: UserRole
  readonly onSelectRole: (role: UserRole) => void
  readonly profile: SnapshotProfile
  readonly vacanciesCount: number
  readonly onOpenUpload: () => void
  readonly onResetDemo: () => void
  readonly children: ReactNode
}

export function AppShell({
  activeRole,
  onSelectRole,
  profile,
  vacanciesCount,
  onOpenUpload,
  onResetDemo,
  children
}: AppShellProps) {
  const { locale, setLocale, t } = useI18n()
  const { resolvedTheme, toggleTheme } = useTheme()

  const roles: readonly {
    id: UserRole
    label: string
    icon: typeof GraduationCap
  }[] = [
    { id: 'methodologist', label: t.roles.methodologist, icon: GraduationCap },
    { id: 'instructor', label: t.roles.instructor, icon: Wrench },
    { id: 'analyst', label: t.roles.analyst, icon: BarChart3 }
  ]

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Single Airy Top Bar (EasyLearn + EduLead style) */}
      <header className="no-print sticky top-0 z-30 bg-[var(--surface-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-3 pb-2">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 [box-shadow:var(--shadow-card)]">
            {/* Brand + Vacancy Count */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="inline-flex items-center rounded-lg dark:bg-[#eaf2ff] dark:px-2 dark:py-1 shrink-0">
                <img
                  src={talapLogo}
                  alt={t.brand.name}
                  className="h-7 w-auto object-contain select-none"
                />
              </div>

              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    profile.sourceMode === 'uploaded'
                      ? 'bg-[var(--accent)]'
                      : 'bg-[var(--status-covered-dot)]'
                  )}
                />
                <span>{vacanciesCount}</span>
                <span>{t.roles.vacanciesWord}</span>
              </span>
            </div>

            {/* Centered Pill Role Switcher */}
            <nav
              aria-label={t.roles.switcherLabel}
              className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center"
            >
              <div className="inline-flex w-full sm:w-auto rounded-full bg-[var(--surface-subtle)] p-1">
                {roles.map((role) => {
                  const Icon = role.icon
                  const isActive = activeRole === role.id
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => onSelectRole(role.id)}
                      aria-pressed={isActive}
                      className={cn(
                        'flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-150 cursor-pointer whitespace-nowrap',
                        isActive
                          ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isActive ? 'text-[var(--ink-pill-foreground)]' : 'text-[var(--text-muted)]'
                        )}
                      />
                      <span>{role.label}</span>
                    </button>
                  )
                })}
              </div>
            </nav>

            {/* Right Utility Controls */}
            <div className="order-2 lg:order-3 flex items-center gap-1.5">
              {profile.sourceMode === 'uploaded' && (
                <Button variant="ghost" size="sm" onClick={onResetDemo} title={t.topbar.resetDemo}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">{t.topbar.resetDemo}</span>
                </Button>
              )}

              <Button variant="outline" size="sm" onClick={onOpenUpload}>
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.topbar.uploadJson}</span>
              </Button>

              <div
                role="group"
                aria-label={t.topbar.languageLabel}
                className="inline-flex rounded-full bg-[var(--surface-subtle)] p-0.5"
              >
                {(['ru', 'kk'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLocale(lang)}
                    aria-pressed={locale === lang}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                      locale === lang
                        ? 'bg-[var(--accent)] text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {lang === 'kk' ? 'KZ' : 'RU'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  resolvedTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  )
}
