import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  Database,
  GraduationCap,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Upload,
  Wrench
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import talapLogo from '../../assets/talap-logo.png'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { profileInitials } from '../../lib/user-profile'
import type { NavTab, SnapshotProfile, UserProfile, UserRole } from '../../types/talap'
import { Button } from '../ui/primitives'
import { useTheme } from './use-theme'

interface AppShellProps {
  readonly userProfile: UserProfile
  readonly returnToSetup?: boolean
  readonly returnToEdit?: boolean
  readonly activeTab: NavTab
  readonly onSelectTab: (tab: NavTab) => void
  readonly onSwitchRole: (role: UserRole) => void
  readonly onSetup?: () => void
  readonly onSignOut: () => void
  readonly snapshotProfile: SnapshotProfile
  readonly sourcesCount: number
  readonly onOpenUpload: () => void
  readonly onResetDemo: () => void
  readonly limited: boolean
  readonly children: ReactNode
}

export function AppShell({
  userProfile,
  activeTab,
  returnToEdit,
  returnToSetup,
  onSelectTab,
  onSwitchRole,
  onSetup,
  onSignOut,
  snapshotProfile,
  sourcesCount,
  onOpenUpload,
  onResetDemo,
  limited,
  children
}: AppShellProps) {
  const { locale, setLocale, t } = useI18n()
  const { resolvedTheme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const effectiveRole: UserRole = limited ? 'analyst' : userProfile.role

  const allRoles: readonly {
    readonly id: UserRole
    readonly label: string
    readonly icon: typeof GraduationCap
  }[] = [
    { id: 'methodologist', label: t.roles.methodologist, icon: GraduationCap },
    { id: 'instructor', label: t.roles.instructor, icon: Wrench },
    { id: 'analyst', label: t.roles.analyst, icon: BarChart3 },
    { id: 'student', label: t.roles.student, icon: BookOpen }
  ]

  const switchableRoles = limited ? allRoles.filter((r) => r.id === 'analyst') : allRoles
  const currentRoleLabel =
    allRoles.find((r) => r.id === effectiveRole)?.label ?? t.roles.methodologist

  const isMethodologistCrossView =
    !limited &&
    effectiveRole === 'methodologist' &&
    activeTab !== 'gaps' &&
    activeTab !== 'curriculum-edit'

  const crossViewLabel =
    activeTab === 'stand-tasks'
      ? t.roles.tabStandTasks
      : activeTab === 'demand'
        ? t.roles.tabDemand
        : t.roles.tabSources

  const showHeaderUpload = limited || effectiveRole === 'analyst'
  const showMenuUpload = !limited && effectiveRole === 'methodologist'

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      {/* Adaptive Role Header */}
      <header className="no-print sticky top-0 z-30 bg-[var(--surface-canvas)] pt-3 pb-2 px-4 sm:px-6">
        <div className="max-w-[1260px] mx-auto rounded-2xl lg:rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 sm:px-4 py-2 [box-shadow:var(--shadow-card)] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Left: Brand + Mode Pill */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={talapLogo}
              alt={t.brand.name}
              className="h-6 sm:h-7 w-auto object-contain select-none shrink-0 brightness-0 dark:invert"
            />
            {snapshotProfile.sourceMode === 'uploaded' && (
              <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-xs min-w-0">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full shrink-0 bg-[var(--accent)]"
                />
                <span className="font-medium text-[var(--text-primary)] whitespace-nowrap">
                  {t.topbar.uploadedMode}
                </span>
                {snapshotProfile.sourceLabel && (
                  <span className="hidden xl:inline truncate text-[var(--text-muted)] max-w-[160px]">
                    · {snapshotProfile.sourceLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Center: Role-Specific Workspace Navigation */}
          <nav
            aria-label={t.roles.switcherLabel}
            className="order-3 lg:order-2 w-full lg:w-auto flex items-center justify-center"
          >
            {limited ? (
              <div className="inline-flex items-center rounded-full bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => onSelectTab('sources')}
                  aria-current="page"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] px-3.5 py-1.5 text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer"
                >
                  <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {t.roles.tabSources} ({sourcesCount})
                  </span>
                </button>
              </div>
            ) : isMethodologistCrossView ? (
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-[var(--surface-subtle)] px-2 py-1">
                <button
                  type="button"
                  onClick={() => onSelectTab('gaps')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{returnToSetup ? t.workflow.returnSetup : returnToEdit ? t.integration.toEdit : t.auth.returnToMethodologist}</span>
                </button>
                <span className="px-2 text-xs font-medium text-[var(--text-secondary)]">
                  {crossViewLabel}
                </span>
              </div>
            ) : effectiveRole === 'methodologist' ? (
              <div className="grid grid-cols-2 w-full sm:inline-flex sm:w-auto items-center rounded-full bg-[var(--surface-subtle)] p-1 gap-0.5">
                {(
                  [
                    { id: 'gaps' as const, label: t.roles.tabGaps, icon: GraduationCap },
                    {
                      id: 'curriculum-edit' as const,
                      label: t.roles.tabCurriculumEdit,
                      icon: BookOpen
                    }
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  const isActive = activeTab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'inline-flex items-center justify-center gap-1.5 rounded-full px-1.5 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium sm:whitespace-nowrap transition-colors duration-150 cursor-pointer',
                        isActive
                          ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Icon className="hidden sm:inline-block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>
            ) : effectiveRole === 'instructor' ? (
              <div className="inline-flex items-center rounded-full bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => onSelectTab('stand-tasks')}
                  aria-current="page"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)] px-4 py-1.5 text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer"
                >
                  <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.roles.tabStandTasks}</span>
                </button>
              </div>
            ) : effectiveRole === 'student' ? (
              <div className="grid grid-cols-2 w-full sm:inline-flex sm:w-auto items-center rounded-full bg-[var(--surface-subtle)] p-1 gap-0.5">
                {(
                  [
                    { id: 'student-plan' as const, label: t.roles.tabStudentPlan, icon: BookOpen },
                    {
                      id: 'student-learning' as const,
                      label: t.roles.tabStudentLearning,
                      icon: GraduationCap
                    }
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  const isActive = activeTab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'inline-flex items-center justify-center gap-1.5 rounded-full px-2 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium sm:whitespace-nowrap transition-colors duration-150 cursor-pointer',
                        isActive
                          ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Icon className="hidden sm:inline-block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 w-full sm:inline-flex sm:w-auto items-center rounded-full bg-[var(--surface-subtle)] p-1 gap-0.5">
                {(
                  [
                    { id: 'demand' as const, label: t.roles.tabDemand, icon: BarChart3 },
                    {
                      id: 'sources' as const,
                      label: `${t.roles.tabSources} (${sourcesCount})`,
                      icon: Database
                    }
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  const isActive = activeTab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'inline-flex items-center justify-center gap-1.5 rounded-full px-1.5 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-medium sm:whitespace-nowrap transition-colors duration-150 cursor-pointer',
                        isActive
                          ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Icon className="hidden sm:inline-block h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </nav>

          {/* Right: Contextual Actions + Locale + Theme + Profile Menu */}
          <div className="order-2 lg:order-3 flex items-center gap-1.5 sm:gap-2 shrink-0">
            {snapshotProfile.sourceMode === 'uploaded' && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={t.topbar.resetDemo}
                onClick={onResetDemo}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{t.topbar.resetDemo}</span>
              </Button>
            )}

            {showHeaderUpload && (
              <Button variant="outline" size="sm" onClick={onOpenUpload}>
                <Upload className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <span className="hidden md:inline">{t.topbar.uploadJson}</span>
                <span className="md:hidden">JSON</span>
              </Button>
            )}

            <div
              role="group"
              aria-label={t.topbar.languageLabel}
              className="inline-flex h-8 items-center rounded-full bg-[var(--surface-subtle)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setLocale('ru')}
                aria-pressed={locale === 'ru'}
                className={cn(
                  'h-7 rounded-full px-2 text-[11px] font-semibold transition-colors cursor-pointer',
                  locale === 'ru'
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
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
                  'h-7 rounded-full px-2 text-[11px] font-semibold transition-colors cursor-pointer',
                  locale === 'kk'
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                KZ
              </button>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                resolvedTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark
              }
              title={resolvedTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark}
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {/* Profile & Role Switcher Menu */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label={t.auth.profileMenuLabel}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] pl-1 pr-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[10px] font-semibold text-[var(--accent-foreground)] shrink-0"
                >
                  {profileInitials(userProfile.name)}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">{currentRoleLabel}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 text-[var(--text-muted)] transition-transform',
                    menuOpen && 'rotate-180'
                  )}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label={t.auth.profileMenuLabel}
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3 [box-shadow:var(--shadow-card-hover)] z-50 space-y-3"
                >
                  {/* Profile Identity */}
                  <div className="pb-2.5 border-b border-[var(--border-subtle)] space-y-0.5">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {userProfile.name}
                    </p>
                    {userProfile.organization && (
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {userProfile.organization}
                      </p>
                    )}
                    <p className="text-[11px] font-medium text-[var(--accent)]">
                      {currentRoleLabel}
                    </p>
                  </div>

                  {/* Quick Role Switcher */}
                  <div className="space-y-1">
                    <p className="px-2 text-[11px] font-semibold text-[var(--text-muted)]">
                      {t.auth.switchRoleHeading}
                    </p>
                    {switchableRoles.map((item) => {
                      const Icon = item.icon
                      const isCurrent = effectiveRole === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isCurrent}
                          onClick={() => {
                            onSwitchRole(item.id)
                            setMenuOpen(false)
                          }}
                          className={cn(
                            'w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                            isCurrent
                              ? 'bg-[var(--surface-sky)] text-[var(--accent)]'
                              : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
                          )}
                        >
                          <span className="inline-flex items-center gap-2">
                            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </span>
                          {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        </button>
                      )
                    })}
                  </div>

                  {/* Methodologist Data Action */}
                  {showMenuUpload && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
                      <p className="px-2 text-[11px] font-semibold text-[var(--text-muted)]">
                        {t.auth.dataSectionHeading}
                      </p>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false)
                          onOpenUpload()
                        }}
                        className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        <Upload className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                        <span>{t.topbar.uploadJson}</span>
                      </button>
                    </div>
                  )}

                  {onSetup && (
                    <button type="button" role="menuitem"
                      className="w-full rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--surface-subtle)]"
                      onClick={() => { setMenuOpen(false); onSetup() }}>
                      {t.workflow.setup}
                    </button>
                  )}
                  {/* Sign Out to Landing */}
                  <div className="pt-2 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onSignOut()
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.auth.signOut}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={cn(
          'flex-1 w-full mx-auto px-4 pt-4 pb-10 sm:px-6',
          activeTab === 'student-learning' ? 'max-w-[1540px]' : 'max-w-[1260px]'
        )}
      >
        {children}
      </main>
    </div>
  )
}
