import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  Moon,
  RotateCcw,
  Sun,
  Upload
} from 'lucide-react'
import type { ReactNode } from 'react'
import talapLogo from '../../assets/talap-logo.png'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import type { NavTab, SnapshotProfile } from '../../types/talap'
import { Button } from '../ui/primitives'
import { useTheme } from './use-theme'

interface AppShellProps {
  readonly activeTab: NavTab
  readonly onSelectTab: (tab: NavTab) => void
  readonly profile: SnapshotProfile
  readonly counts: {
    readonly skills: number
    readonly modules: number
    readonly recommendations: number
    readonly sources: number
  }
  readonly onOpenUpload: () => void
  readonly onResetDemo: () => void
  readonly children: ReactNode
}

export function AppShell({
  activeTab,
  onSelectTab,
  profile,
  counts,
  onOpenUpload,
  onResetDemo,
  children
}: AppShellProps) {
  const { locale, setLocale, t } = useI18n()
  const { resolvedTheme, toggleTheme } = useTheme()

  const navItems: readonly {
    id: NavTab
    label: string
    icon: typeof LayoutDashboard
    badge?: number
  }[] = [
    { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { id: 'demand', label: t.nav.demand, icon: BarChart3, badge: counts.skills },
    { id: 'curriculum', label: t.nav.curriculum, icon: BookOpen, badge: counts.modules },
    {
      id: 'recommendation',
      label: t.nav.recommendation,
      icon: ClipboardCheck,
      badge: counts.recommendations
    },
    { id: 'sources', label: t.nav.sources, icon: Database, badge: counts.sources }
  ]

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar — clean Acadence white rail with solid cobalt active pill */}
      <aside className="no-print hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:sticky lg:top-0 lg:h-dvh border-r border-[var(--border-subtle)] bg-[var(--surface-sidebar)]">
        <div className="px-5 pt-5 pb-4">
          <div className="inline-flex flex-col items-start">
            <div className="inline-flex items-center rounded-xl dark:bg-[#eaf2ff] dark:px-2.5 dark:py-1.5">
              <img
                src={talapLogo}
                alt={t.brand.name}
                className="h-9 w-auto object-contain select-none"
              />
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              {t.brand.subtitle}
            </div>
          </div>
        </div>

        <nav aria-label={t.nav.mainNavLabel} className="flex-1 px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'w-full flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-all duration-150 cursor-pointer text-left',
                  isActive
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] [box-shadow:var(--shadow-active-nav)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-[var(--accent-foreground)]' : 'text-[var(--text-muted)]'
                    )}
                    strokeWidth={1.85}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px] font-mono-data tabular-nums',
                      isActive
                        ? 'bg-white/20 text-white font-semibold'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]'
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="mx-3 mb-3 rounded-2xl bg-[var(--surface-subtle)]/80 px-3.5 py-3 space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--text-primary)]">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[var(--status-covered-dot)] shrink-0"
            />
            <span>{t.brand.badgeOffline}</span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] font-mono-data pl-4">
            {profile.specialtyCode} · {profile.qualificationCode}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Airy Acadence Header Bar */}
        <header className="no-print sticky top-0 z-30 bg-[var(--surface-canvas)]/90 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex lg:hidden items-center shrink-0 rounded-md dark:bg-[#eaf2ff] dark:px-1.5 dark:py-0.5">
                <img
                  src={talapLogo}
                  alt={t.brand.name}
                  className="h-7 w-auto object-contain select-none"
                />
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] px-3 py-1.5 [box-shadow:var(--shadow-card)] min-w-0">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full shrink-0',
                    profile.sourceMode === 'uploaded'
                      ? 'bg-[var(--accent)]'
                      : 'bg-[var(--status-covered-dot)]'
                  )}
                />
                <span className="text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                  {profile.sourceMode === 'uploaded' ? t.topbar.uploadedMode : t.topbar.demoMode}
                </span>
                <span className="hidden md:inline truncate text-xs text-[var(--text-muted)] max-w-[480px]">
                  · {profile.sourceMode === 'demo' ? t.topbar.demoSourceSummary : profile.sourceLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {profile.sourceMode === 'uploaded' && (
                <Button variant="ghost" size="sm" onClick={onResetDemo}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.topbar.resetDemo}</span>
                </Button>
              )}

              <Button variant="surface" size="sm" onClick={onOpenUpload}>
                <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{t.topbar.uploadJson}</span>
              </Button>

              {/* Language Switcher RU / KZ */}
              <div
                role="group"
                aria-label={t.topbar.languageLabel}
                className="inline-flex h-8 items-center rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] p-0.5 [box-shadow:var(--shadow-card)]"
              >
                <button
                  type="button"
                  onClick={() => setLocale('ru')}
                  aria-pressed={locale === 'ru'}
                  className={cn(
                    'h-7 rounded-full px-2.5 text-[11px] font-semibold transition-colors duration-150 cursor-pointer',
                    locale === 'ru'
                      ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  RU
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('kk')}
                  aria-pressed={locale === 'kk'}
                  className={cn(
                    'h-7 rounded-full px-2.5 text-[11px] font-semibold transition-colors duration-150 cursor-pointer',
                    locale === 'kk'
                      ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  KZ
                </button>
              </div>

              {/* Theme Toggle */}
              <Button
                variant="surface"
                size="icon"
                onClick={toggleTheme}
                aria-label={
                  resolvedTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark
                }
                title={resolvedTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark}
              >
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Mobile/Tablet Navigation Strip */}
          <nav
            aria-label={t.nav.mainNavLabel}
            className="no-scrollbar flex lg:hidden overflow-x-auto px-4 pb-2.5 gap-1.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0',
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'bg-[var(--surface-card)] text-[var(--text-secondary)] [box-shadow:var(--shadow-card)]'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-3.5 w-3.5',
                      isActive ? 'text-[var(--accent-foreground)]' : 'text-[var(--text-muted)]'
                    )}
                    strokeWidth={1.85}
                  />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 pt-2 pb-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
