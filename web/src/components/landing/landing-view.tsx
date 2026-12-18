import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Database,
  GraduationCap,
  Lock,
  Moon,
  Sun,
  Upload,
  Wrench
} from 'lucide-react'
import { useState } from 'react'
import talapLogo from '../../assets/talap-logo.png'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import type { LandingMetrics, UserRole } from '../../types/talap'
import { useTheme } from '../layout/use-theme'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog'
import { Button } from '../ui/primitives'
import { PipelineStage } from './pipeline-stage'
import { RegistrationCard, type RegistrationPayload } from './registration-card'

/**
 * Public contract for the landing page.
 * Receives live verified snapshot metrics plus auth/demo callbacks.
 */
export interface LandingViewProps {
  readonly metrics: LandingMetrics
  readonly onCompleteAuth: (payload: RegistrationPayload) => void
  readonly onQuickDemo: (role: UserRole) => void
}

export function LandingView({ metrics, onCompleteAuth, onQuickDemo }: LandingViewProps) {
  const { locale, setLocale, t } = useI18n()
  const { resolvedTheme: landingTheme, toggleTheme: toggleLandingTheme } = useTheme()
  const [previewRole, setPreviewRole] = useState<UserRole>('methodologist')
  const [selectedRole, setSelectedRole] = useState<UserRole>('methodologist')
  const [authDialogOpen, setAuthDialogOpen] = useState(false)

  function openAuthDialog(roleToSelect?: UserRole) {
    if (roleToSelect) {
      setSelectedRole(roleToSelect)
    }
    setAuthDialogOpen(true)
  }

  const roleShowcases: Record<
    UserRole,
    {
      readonly id: UserRole
      readonly title: string
      readonly focus: string
      readonly icon: typeof GraduationCap
      readonly navItems: readonly string[]
      readonly showUploadPill: boolean
      readonly bullets: readonly string[]
      readonly highlightLabel: string
      readonly highlightValue: string
    }
  > = {
    methodologist: {
      id: 'methodologist',
      title: t.roles.methodologist,
      focus: t.landing.methodologistFocus,
      icon: GraduationCap,
      navItems: [t.roles.tabGaps, t.roles.tabCurriculumEdit],
      showUploadPill: false,
      bullets: [
        t.landing.methodologistBulletOne,
        t.landing.methodologistBulletTwo,
        t.landing.methodologistBulletThree
      ],
      highlightLabel: t.landing.proofGapLabel,
      highlightValue: metrics.prioritySkillLabel
        ? `${t.integration.proposal} · ${metrics.prioritySkillLabel}`
        : t.integration.none
    },
    instructor: {
      id: 'instructor',
      title: t.roles.instructor,
      focus: t.landing.instructorFocus,
      icon: Wrench,
      navItems: [t.roles.tabStandTasks],
      showUploadPill: false,
      bullets: [
        t.landing.instructorBulletOne,
        t.landing.instructorBulletTwo,
        t.landing.instructorBulletThree
      ],
      highlightLabel: t.roles.tabStandTasks,
      highlightValue: metrics.defenseSkillLabel
        ? `${metrics.prioritySkillLabel} · ${metrics.defenseSkillLabel}`
        : metrics.prioritySkillLabel
    },
    analyst: {
      id: 'analyst',
      title: t.roles.analyst,
      focus: t.landing.analystFocus,
      icon: BarChart3,
      navItems: [t.roles.tabDemand, `${t.roles.tabSources} (${metrics.sourcesCount})`],
      showUploadPill: true,
      bullets: [
        t.landing.analystBulletOne,
        t.landing.analystBulletTwo,
        t.landing.analystBulletThree
      ],
      highlightLabel: t.roles.tabSources,
      highlightValue: `${metrics.sourcesCount} · ${metrics.regionName}`
    },
    student: {
      id: 'student',
      title: t.roles.student,
      focus: t.landing.studentFocus,
      icon: BookOpen,
      navItems: [t.roles.tabStudentPlan],
      showUploadPill: false,
      bullets: [
        t.landing.studentBulletOne,
        t.landing.studentBulletTwo,
        t.landing.studentBulletThree
      ],
      highlightLabel: t.roles.tabStudentPlan,
      highlightValue: `${metrics.specialtyCode} · ${metrics.skills}`
    }
  }

  const roleOrder: readonly UserRole[] = ['methodologist', 'instructor', 'analyst', 'student']
  const activeShowcase = roleShowcases[previewRole]

  const honestyRules = [
    { index: '01', title: t.landing.honestyRuleOneTitle, body: t.landing.honestyRuleOneBody },
    { index: '02', title: t.landing.honestyRuleTwoTitle, body: t.landing.honestyRuleTwoBody },
    { index: '03', title: t.landing.honestyRuleThreeTitle, body: t.landing.honestyRuleThreeBody },
    { index: '04', title: t.landing.honestyRuleFourTitle, body: t.landing.honestyRuleFourBody }
  ] as const

  const logoClass = cn(
    'w-auto object-contain select-none transition-opacity brightness-0',
    landingTheme === 'dark' && 'invert'
  )

  return (
    <div
      data-landing-theme={landingTheme}
      className="talap-landing-mono min-h-dvh flex flex-col bg-[var(--surface-canvas)] text-[var(--text-primary)] overflow-x-clip"
    >
      {/* Flat AI-Lab Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/92 backdrop-blur-md">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a href="#top" className="inline-flex items-center gap-2.5 shrink-0">
              <img src={talapLogo} alt={t.brand.name} className={cn(logoClass, 'h-6 sm:h-7')} />
            </a>
          </div>

          <nav
            aria-label={t.brand.name}
            className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[var(--text-secondary)]"
          >
            <a
              href="#mechanism"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              {t.landing.navMechanism}
            </a>
            <a
              href="#workspaces"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              {t.landing.navWorkspaces}
            </a>
            <a
              href="#honesty"
              className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              {t.landing.navHonesty}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={t.topbar.languageLabel}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setLocale('ru')}
                aria-pressed={locale === 'ru'}
                className={cn(
                  'h-6.5 rounded-md px-2 text-[11px] font-semibold transition-colors cursor-pointer',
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
                  'h-6.5 rounded-md px-2 text-[11px] font-semibold transition-colors cursor-pointer',
                  locale === 'kk'
                    ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                KZ
              </button>
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={toggleLandingTheme}
              aria-label={
                landingTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark
              }
              title={landingTheme === 'dark' ? t.topbar.switchToLight : t.topbar.switchToDark}
              className="h-8 w-8 rounded-lg"
            >
              {landingTheme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => openAuthDialog()}
              className="rounded-lg h-8 px-3.5"
            >
              <span>{t.landing.navEntry}</span>
              <ArrowRight className="h-3.5 w-3.5 hidden sm:inline-block" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* SECTION 1: CENTERED DISPLAY HERO + MONOCHROME HORIZON + INTERACTIVE PIPELINE STAGE */}
        <section id="mechanism" className="relative pt-8 pb-14 sm:pt-11 lg:pt-12 lg:pb-20">
          <div className="max-w-[1220px] mx-auto px-4 sm:px-6">
            {/* Centered Display Thesis */}
            <div className="relative z-10 mx-auto max-w-[920px] text-center space-y-4">
              <h1 className="text-[30px] sm:text-[40px] lg:text-[46px] font-semibold tracking-[-0.035em] leading-[1.08] text-[var(--text-primary)]">
                {t.landing.headline}
              </h1>
              <p className="mx-auto max-w-[66ch] text-[15px] sm:text-[16px] text-[var(--text-secondary)] leading-[1.55] [text-wrap:balance]">
                {t.landing.subheadline}
              </p>

              <div className="pt-1.5 flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => openAuthDialog()}
                  className="talap-landing-cta rounded-xl h-11 px-6 font-semibold"
                >
                  <span>{t.landing.openWorkspace}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <a
                  href="#workspaces"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]/90 px-5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] transition-colors"
                >
                  <span>{t.landing.exploreMechanism}</span>
                  <ArrowDown className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Interactive Lightning-Style Monochrome Pipeline Canvas + Floating Cards */}
            <PipelineStage metrics={metrics} />

            {/* Verified Snapshot Ledger (Architectural Hairline Row) */}
            <div className="mt-14 lg:mt-16 max-w-[1000px] mx-auto">
              <dl className="grid grid-cols-2 sm:grid-cols-4 border-y border-[var(--border-subtle)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
                <div className="py-5 sm:px-5 first:sm:pl-0">
                  <dt className="text-xs text-[var(--text-muted)]">{t.landing.statPublications}</dt>
                  <dd className="mt-1.5 text-2xl sm:text-[28px] font-semibold font-mono-data tracking-[-0.02em] text-[var(--text-primary)]">
                    {metrics.publications}
                  </dd>
                </div>
                <div className="py-5 px-4 sm:px-5">
                  <dt className="text-xs text-[var(--text-muted)]">
                    {t.landing.statOrganizations}
                  </dt>
                  <dd className="mt-1.5 text-2xl sm:text-[28px] font-semibold font-mono-data tracking-[-0.02em] text-[var(--text-primary)]">
                    {metrics.organizations}
                  </dd>
                </div>
                <div className="py-5 sm:px-5">
                  <dt className="text-xs text-[var(--text-muted)]">{t.landing.statSkills}</dt>
                  <dd className="mt-1.5 text-2xl sm:text-[28px] font-semibold font-mono-data tracking-[-0.02em] text-[var(--text-primary)]">
                    {metrics.hasAnalysis ? metrics.skills : '—'}
                  </dd>
                </div>
                <div className="py-5 px-4 sm:px-5 last:sm:pr-0">
                  <dt className="text-xs text-[var(--text-muted)]">{t.landing.statCovered}</dt>
                  <dd className="mt-1.5 text-2xl sm:text-[28px] font-semibold font-mono-data tracking-[-0.02em] text-[var(--text-primary)]">
                    {metrics.hasAnalysis ? `${metrics.coveredSkills} / ${metrics.skills}` : '—'}
                  </dd>
                </div>
              </dl>

              {metrics.hasAnalysis && (
                <p className="mt-3.5 font-mono-data text-xs leading-relaxed text-[var(--text-muted)]">
                  {t.integration.moduleCount} · {metrics.modules} · {t.integration.program} ·{' '}
                  {t.integration.gaps} {metrics.gapSkills} · {t.statuses.partial}{' '}
                  {metrics.partialSkills} · {t.statuses.review} {metrics.reviewSkills}
                  {metrics.unassessedSkills > 0 &&
                    ` · ${t.statuses.unassessed} ${metrics.unassessedSkills}`}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* SECTION 2: INTERACTIVE ROLE WORKSPACE SHOWCASE */}
        <section
          id="workspaces"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] py-16 lg:py-24"
        >
          <div className="max-w-[1220px] mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
                {t.landing.rolesHeading}
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {t.landing.rolesSubheading}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left 5 cols: Monochrome Role Selector Tabs */}
              <div
                role="tablist"
                aria-label={t.roles.switcherLabel}
                className="lg:col-span-5 flex flex-col gap-2.5"
              >
                {roleOrder.map((roleId) => {
                  const item = roleShowcases[roleId]
                  const Icon = item.icon
                  const isActive = previewRole === roleId
                  return (
                    <button
                      key={roleId}
                      type="button"
                      role="tab"
                      id={`landing-role-tab-${roleId}`}
                      aria-selected={isActive}
                      aria-controls={`landing-role-panel-${roleId}`}
                      onClick={() => setPreviewRole(roleId)}
                      className={cn(
                        'text-left rounded-xl border p-4 sm:p-5 transition-colors duration-150 flex items-start gap-3.5 cursor-pointer',
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--surface-card)] [box-shadow:var(--shadow-card)]'
                          : 'border-[var(--border-subtle)] bg-transparent hover:bg-[var(--surface-card)]/70 hover:border-[var(--border-strong)]'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors',
                          isActive
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                            : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.85} />
                      </span>
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block text-base font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </span>
                        <span className="block text-xs sm:text-sm text-[var(--text-secondary)] leading-snug">
                          {item.focus}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Right 7 cols: Live Adaptive Workspace Preview Plate */}
              <div
                key={activeShowcase.id}
                role="tabpanel"
                id={`landing-role-panel-${activeShowcase.id}`}
                aria-labelledby={`landing-role-tab-${activeShowcase.id}`}
                className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 sm:p-7 [box-shadow:var(--shadow-card)] flex flex-col justify-between gap-6 talap-panel-reveal"
              >
                <div className="space-y-6">
                  {/* Simulated Live Header Preview */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[var(--surface-card)] p-1 border border-[var(--border-subtle)]">
                      {activeShowcase.navItems.map((label, idx) => (
                        <span
                          key={label}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium',
                            idx === 0
                              ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                              : 'text-[var(--text-secondary)]'
                          )}
                        >
                          {activeShowcase.id === 'methodologist' && idx === 1 && (
                            <BookOpen className="h-3 w-3" aria-hidden="true" />
                          )}
                          {activeShowcase.id === 'analyst' && idx === 1 && (
                            <Database className="h-3 w-3" aria-hidden="true" />
                          )}
                          {label}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {activeShowcase.showUploadPill && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                          <Upload className="h-3 w-3" aria-hidden="true" />
                          <span>{t.topbar.uploadJson}</span>
                        </span>
                      )}
                      {activeShowcase.id === 'instructor' && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          <span>{t.integration.teacher}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]">
                        {activeShowcase.title}
                      </span>
                    </div>
                  </div>

                  {/* Role-Specific Capabilities */}
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                      <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                        {activeShowcase.title} — {activeShowcase.focus}
                      </h3>
                      <span className="text-xs font-mono-data text-[var(--text-secondary)]">
                        {activeShowcase.highlightValue}
                      </span>
                    </div>

                    <ul className="space-y-3">
                      {activeShowcase.bullets.map((line) => (
                        <li
                          key={line}
                          className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)] leading-relaxed"
                        >
                          <Check
                            className="mt-1 h-4 w-4 shrink-0 text-[var(--text-primary)]"
                            aria-hidden="true"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Direct Actions for Previewed Role */}
                <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => openAuthDialog(activeShowcase.id)}
                    className="rounded-xl"
                  >
                    <span>
                      {t.landing.roleEnterPrefix}: {activeShowcase.title}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => onQuickDemo(activeShowcase.id)}
                    className="rounded-xl"
                  >
                    <span>{t.landing.roleDemoAction}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: ARCHITECTURAL MONOCHROME HONESTY BAND */}
        <section
          id="honesty"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] py-16 lg:py-24"
        >
          <div className="max-w-[1220px] mx-auto px-4 sm:px-6 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--text-primary)]">
                  {t.landing.honestyHeading}
                </h2>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-[1.65] max-w-[46ch]">
                  {t.landing.honestyLead}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
                {honestyRules.map((rule) => (
                  <div
                    key={rule.title}
                    className="border-t border-[var(--border-subtle)] pt-4 space-y-2"
                  >
                    <span className="block font-mono-data text-[11px] text-[var(--text-muted)]">
                      {rule.index}
                    </span>
                    <h3 className="text-base font-semibold text-[var(--text-primary)] leading-snug">
                      {rule.title}
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {rule.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Minimal Monochrome Final CTA Bar */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-[58ch]">
                <h3 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  {t.landing.entryHeading}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {t.landing.entryLead}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => openAuthDialog()}
                  className="rounded-xl"
                >
                  <span>{t.auth.submitButton}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => onQuickDemo('methodologist')}
                  className="rounded-xl"
                >
                  <span>{t.landing.roleDemoAction}</span>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Auth Modal — Scoped to Monochrome Landing Theme */}
      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent
          landingTheme={landingTheme}
          closeLabel={t.sources.closeDialog}
          className="w-[min(94vw,33rem)] p-0 border-0 bg-transparent shadow-none"
        >
          <DialogTitle className="sr-only">{t.auth.registerTitle}</DialogTitle>
          <DialogDescription className="sr-only">{t.auth.registerSubtitle}</DialogDescription>
          <RegistrationCard
            selectedRole={selectedRole}
            onRoleChange={setSelectedRole}
            metrics={metrics}
            onCompleteAuth={(payload) => {
              setAuthDialogOpen(false)
              onCompleteAuth(payload)
            }}
            onQuickDemo={(role) => {
              setAuthDialogOpen(false)
              onQuickDemo(role)
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Anchored Monochrome Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] py-6 px-4 sm:px-6">
        <div className="max-w-[1220px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <img src={talapLogo} alt={t.brand.name} className={cn(logoClass, 'h-5')} />
            <span className="font-mono-data">
              {metrics.regionName} · {metrics.specialtyCode}{' '}
              {metrics.capturedOn && `· ${t.overview.capturedOnLabel} ${metrics.capturedOn}`}
            </span>
          </div>
          <span className="font-mono-data">{t.landing.footerOffline}</span>
        </div>
      </footer>
    </div>
  )
}
