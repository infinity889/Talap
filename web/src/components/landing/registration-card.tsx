import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  GraduationCap,
  ShieldCheck,
  Wrench
} from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import type { LandingMetrics, UserRole } from '../../types/talap'
import { Button, Input } from '../ui/primitives'

export interface RegistrationPayload {
  readonly role: UserRole
  readonly name: string
  readonly organization?: string
  readonly isDemo?: boolean
}

export interface RegistrationCardProps {
  readonly defaultRole?: UserRole
  readonly selectedRole?: UserRole
  readonly onRoleChange?: (role: UserRole) => void
  readonly focusTrigger?: number
  readonly metrics?: Pick<
    LandingMetrics,
    | 'specialtyCode'
    | 'specialtyName'
    | 'qualificationName'
    | 'regionName'
    | 'skills'
    | 'modules'
    | 'publications'
    | 'sourcesCount'
  >
  readonly onCompleteAuth: (payload: RegistrationPayload) => void
  readonly onQuickDemo: (role: UserRole) => void
  readonly className?: string
}

export function RegistrationCard({
  defaultRole = 'methodologist',
  selectedRole,
  onRoleChange,
  focusTrigger = 0,
  metrics,
  onCompleteAuth,
  onQuickDemo,
  className
}: RegistrationCardProps) {
  const { t } = useI18n()
  const [internalRole, setInternalRole] = useState<UserRole>(defaultRole)
  const role = selectedRole ?? internalRole
  const [name, setName] = useState('')
  const [organization, setOrganization] = useState('')
  const [touchedName, setTouchedName] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focusTrigger > 0) {
      nameInputRef.current?.focus()
    }
  }, [focusTrigger])

  const trimmedName = name.trim()
  const showNameError = (touchedName || submitted) && !trimmedName

  function selectRole(next: UserRole) {
    setInternalRole(next)
    onRoleChange?.(next)
  }

  const roleOptions: readonly {
    readonly id: UserRole
    readonly title: string
    readonly desc: string
    readonly icon: typeof GraduationCap
  }[] = [
    {
      id: 'methodologist',
      title: t.roles.methodologist,
      desc: t.auth.methodologistDesc,
      icon: GraduationCap
    },
    {
      id: 'instructor',
      title: t.roles.instructor,
      desc: t.auth.instructorDesc,
      icon: Wrench
    },
    {
      id: 'analyst',
      title: t.roles.analyst,
      desc: t.auth.analystDesc,
      icon: BarChart3
    },
    {
      id: 'student',
      title: t.roles.student,
      desc: t.auth.studentDesc,
      icon: BookOpen
    }
  ]

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (!trimmedName) {
      nameInputRef.current?.focus()
      return
    }
    const trimmedOrg = organization.trim()
    onCompleteAuth({
      role,
      name: trimmedName,
      organization: trimmedOrg || undefined,
      isDemo: false
    })
  }

  return (
    <section
      aria-label={t.auth.registerTitle}
      className={cn(
        'rounded-[24px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-7 [box-shadow:var(--shadow-card)] space-y-5',
        className
      )}
    >
      <div className="space-y-1">
        <h3 className="pr-6 text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          {t.auth.registerTitle}
        </h3>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {t.auth.registerSubtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.auth.roleLabel}
          </legend>
          <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label={t.auth.roleLabel}>
            {roleOptions.map((option) => {
              const Icon = option.icon
              const selected = role === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => selectRole(option.id)}
                  className={cn(
                    'w-full text-left rounded-xl border p-3 transition-colors duration-150 flex items-start gap-3 cursor-pointer',
                    selected
                      ? 'border-[var(--accent)] bg-[var(--surface-sky)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-canvas)]/55 hover:border-[var(--border-strong)]'
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      selected
                        ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.85} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">
                        {option.title}
                      </span>
                      {selected && (
                        <Check
                          className="h-4 w-4 text-[var(--accent)] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-[var(--text-secondary)] leading-snug">
                      {option.desc}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>

        {/* Quick 1-click Demo Entry */}
        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <p className="text-[11px] font-medium text-[var(--text-muted)]">{t.auth.quickDemoTitle}</p>
          <div className="flex flex-wrap gap-2">
            {roleOptions.map((option) => (
              <Button
                key={option.id}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onQuickDemo(option.id)}
                className="flex-1 min-w-max whitespace-nowrap justify-center px-2 text-[11px]"
              >
                <span>{option.title}</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label
              htmlFor="talap-auth-name"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t.auth.nameLabel}
            </label>
            <Input
              ref={nameInputRef}
              id="talap-auth-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onBlur={() => setTouchedName(true)}
              onChange={(event) => setName(event.target.value)}
              placeholder={t.auth.namePlaceholder}
              aria-invalid={showNameError ? 'true' : 'false'}
              aria-describedby={showNameError ? 'talap-auth-name-error' : undefined}
              className="rounded-xl talap-field-input"
            />
            {showNameError && (
              <p
                id="talap-auth-name-error"
                role="alert"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-gap-text)]"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.auth.nameRequired}</span>
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="talap-auth-org"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              {t.auth.organizationLabel}
            </label>
            <Input
              id="talap-auth-org"
              name="organization"
              type="text"
              autoComplete="organization"
              value={organization}
              onChange={(event) => setOrganization(event.target.value)}
              placeholder={t.auth.organizationPlaceholder}
              className="rounded-xl"
            />
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full justify-center">
          <span>{t.auth.submitButton}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </form>

      {metrics && (
        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.auth.availableSpecialtyLabel} ·{' '}
            <span className="text-[var(--text-primary)]">
              {roleOptions.find((o) => o.id === role)?.title}
            </span>
          </p>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 p-3 space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-mono-data text-xs font-semibold text-[var(--accent-text)]">
                {metrics.specialtyCode}
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {metrics.specialtyName}
              </span>
            </div>
            {(metrics.qualificationName || metrics.regionName) && (
              <p className="text-[11px] text-[var(--text-muted)]">
                {[metrics.qualificationName, metrics.regionName].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {role === 'methodologist'
                ? `${t.auth.specialtyMethodologistPrefix}: ${metrics.skills} ${t.auth.specialtyMethodologistSkills}, ${metrics.modules} ${t.auth.specialtyMethodologistModules}.`
                : role === 'instructor'
                  ? t.auth.specialtyInstructorHint
                  : role === 'student'
                    ? t.auth.specialtyStudentHint
                    : `${t.auth.specialtyAnalystPrefix} ${metrics.publications} ${t.auth.specialtyAnalystPublications}, ${metrics.sourcesCount} ${t.auth.specialtyAnalystSources}.`}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">{t.auth.specialtyJsonHint}</p>
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-[var(--border-subtle)]">
        <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
          <span>{t.auth.localOnlyNote}</span>
        </p>
      </div>
    </section>
  )
}
