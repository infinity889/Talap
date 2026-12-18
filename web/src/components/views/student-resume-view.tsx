import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Download,
  FileText,
  Sparkles,
  Upload
} from 'lucide-react'
import { type ChangeEvent, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../../lib/demand'
import { download } from '../../lib/materials'
import {
  DEFAULT_AI_ENDPOINT,
  exportResumePlanMarkdown,
  extractResumeText,
  generateResumePlan,
  SAMPLE_STUDENT_RESUME,
  type ResumePlanResult,
  type StudentTargetGoal
} from '../../lib/resume-plan'
import type { TalapSnapshot, UserProfile } from '../../types/talap'
import { Dialog, DialogContent } from '../ui/dialog'
import { Badge, Button, Card, Input, SectionHeader } from '../ui/primitives'
import { SkillDetailPanel } from './skill-detail-panel'

interface StudentResumeViewProps {
  readonly snapshot: TalapSnapshot
  readonly userProfile: UserProfile
  readonly plan?: ResumePlanResult | null
  readonly doneIds?: readonly string[]
  readonly onPlanGenerated?: (plan: ResumePlanResult) => void
  readonly onToggleDone?: (stepId: string) => void
  readonly onGoToLearning?: () => void
}

export function StudentResumeView({
  snapshot,
  userProfile,
  plan: controlledPlan,
  doneIds: controlledDoneIds,
  onPlanGenerated,
  onToggleDone,
  onGoToLearning
}: StudentResumeViewProps) {
  const { locale, t, pick } = useI18n()
  const r = t.resumePlan
  const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:'

  const [resumeText, setResumeText] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [targetGoal, setTargetGoal] = useState<StudentTargetGoal>('practice')
  const [endpoint, setEndpoint] = useState(
    (import.meta.env.VITE_AI_API_URL as string | undefined) ?? DEFAULT_AI_ENDPOINT
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [localPlan, setLocalPlan] = useState<ResumePlanResult | null>(null)
  const [localDoneIds, setLocalDoneIds] = useState<string[]>([])
  const [downloadNotice, setDownloadNotice] = useState('')
  const [inspectConceptId, setInspectConceptId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const plan = controlledPlan !== undefined ? controlledPlan : localPlan
  const doneIds = controlledDoneIds !== undefined ? controlledDoneIds : localDoneIds

  function handleToggleStep(stepId: string) {
    if (onToggleDone) {
      onToggleDone(stepId)
    } else {
      setLocalDoneIds((prev) =>
        prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
      )
    }
  }

  const demandRows = useMemo(
    () => computeSkillDemandList(snapshot, DEFAULT_DEMAND_FILTERS, locale),
    [snapshot, locale]
  )
  const demandById = useMemo(
    () => new Map(demandRows.map((row) => [row.concept.conceptId, row])),
    [demandRows]
  )
  const inspectedDemand = inspectConceptId ? demandById.get(inspectConceptId) ?? null : null

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    try {
      const text = await extractResumeText(file)
      setResumeText(text)
      setFileName(file.name)
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      if (code === 'FILE_TOO_LARGE') setError(r.fileTooLargeError)
      else if (code === 'PDF_UNREADABLE') setError(r.pdfUnreadableError)
      else setError(r.emptyResumeError)
    }
  }

  async function handleGenerate() {
    const trimmed = resumeText.trim()
    if (!trimmed) {
      setError(r.emptyResumeError)
      return
    }
    setError('')
    setDownloadNotice('')
    setLoading(true)
    try {
      const result = await generateResumePlan(snapshot, trimmed, locale, targetGoal, {
        endpoint: isFileProtocol ? '' : endpoint
      })
      if (onPlanGenerated) {
        onPlanGenerated(result)
      } else {
        setLocalPlan(result)
        setLocalDoneIds([])
      }
    } finally {
      setLoading(false)
    }
  }

  function handleDownloadPlan() {
    if (!plan) return
    try {
      const md = exportResumePlanMarkdown(plan, snapshot, doneIds, locale, t)
      download(md, 'talap-student-plan.md')
      setDownloadNotice(r.planDownloaded)
    } catch {
      setDownloadNotice(t.workflow.failed)
    }
  }

  function openQuotesModal(conceptId: string, trigger: HTMLElement) {
    returnFocusRef.current = trigger
    setInspectConceptId(conceptId)
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={r.title}
        subtitle={`${userProfile.name}${userProfile.organization ? ` · ${userProfile.organization}` : ''} · ${snapshot.profile.specialtyCode} ${pick(snapshot.profile.specialtyName)}`}
      />

      {/* Resume Input Card */}
      <Card className="p-5 sm:p-6 space-y-5">
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[70ch]">
          {r.subtitle}
        </p>

        {/* Goal Switcher */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            {r.targetGoalLabel}
          </span>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={r.targetGoalLabel}>
            {(
              [
                { id: 'practice' as const, label: r.targetPractice, icon: BookOpen },
                { id: 'internship' as const, label: r.targetInternship, icon: Briefcase }
              ] as const
            ).map((option) => {
              const Icon = option.icon
              const active = targetGoal === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTargetGoal(option.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'border-[var(--accent)] bg-[var(--surface-sky)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* File Upload + Sample Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            id="talap-resume-file"
            type="file"
            accept=".txt,.md,.pdf,text/plain,application/pdf"
            aria-label={r.uploadLabel}
            onChange={handleFileChange}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{r.chooseFile}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError('')
              setFileName(null)
              setResumeText(SAMPLE_STUDENT_RESUME[locale])
            }}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{r.useSample}</span>
          </Button>
          {resumeText.trim().length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setResumeText('')
                setFileName(null)
                setError('')
              }}
            >
              {r.clearResume}
            </Button>
          )}
          {fileName && (
            <span className="text-xs font-mono-data text-[var(--text-muted)]">{fileName}</span>
          )}
        </div>

        {/* Resume Textarea */}
        <div className="space-y-1.5">
          <label
            htmlFor="talap-resume-text"
            className="block text-xs font-semibold text-[var(--text-secondary)]"
          >
            {r.textareaLabel}
          </label>
          <textarea
            id="talap-resume-text"
            rows={7}
            value={resumeText}
            onChange={(e) => {
              setResumeText(e.target.value)
              if (error) setError('')
            }}
            placeholder={r.textareaPlaceholder}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60 p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:border-[var(--accent)] focus:outline-none"
          />
          {error && (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-gap-text)]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
        </div>

        {/* Optional AI Endpoint Config (hidden in file:// offline bundle) */}
        {!isFileProtocol && (
          <details className="text-xs text-[var(--text-muted)]">
            <summary className="cursor-pointer font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] select-none">
              {r.aiSettingsToggle}
            </summary>
            <div className="mt-2.5 max-w-lg space-y-1.5">
              <label
                htmlFor="talap-ai-endpoint"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                {r.aiEndpointLabel}
              </label>
              <Input
                id="talap-ai-endpoint"
                type="url"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder={DEFAULT_AI_ENDPOINT}
                className="rounded-xl text-xs font-mono-data"
              />
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                {r.aiEndpointHint}
              </p>
            </div>
          </details>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <p className="text-xs text-[var(--text-muted)]">{r.privacyNote}</p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={loading}
            onClick={handleGenerate}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? r.generating : r.generateButton}</span>
          </Button>
        </div>
      </Card>

      {/* Generated Personal Plan */}
      {plan && (
        <div className="space-y-6">
          <Card className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5 max-w-[68ch]">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-semibold tracking-[-0.015em] text-[var(--text-primary)]">
                    {r.summaryTitle}
                  </h2>
                  <Badge tone={plan.mode === 'ai' ? 'covered' : 'archive'}>
                    {plan.mode === 'ai'
                      ? `${r.modeAiBadge}${plan.providerLabel ? ` · ${plan.providerLabel}` : ''}`
                      : r.modeOfflineBadge}
                  </Badge>
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {plan.summary}
                </p>
                {plan.mode === 'offline' && (
                  <p className="text-xs text-[var(--text-muted)]">
                    {plan.fallbackFromAi ? r.fallbackNotice : r.offlineOnlyNotice}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleDownloadPlan}>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{r.downloadPlan}</span>
                  </Button>
                  {onGoToLearning && (
                    <Button type="button" variant="ink" size="sm" onClick={onGoToLearning}>
                      <span>{r.goToLearning}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
                {downloadNotice && (
                  <span role="status" className="text-xs text-[var(--text-secondary)]">
                    {downloadNotice}
                  </span>
                )}
              </div>
            </div>

            {/* 3-column hairline fact strip */}
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-3.5">
              <div className="sm:pr-5">
                <dt className="text-xs text-[var(--text-muted)]">{r.matchedStat}</dt>
                <dd className="mt-1 text-base font-mono-data font-semibold text-[var(--text-primary)]">
                  {plan.matched.length} / {plan.totalMarketSkills}
                </dd>
              </div>
              <div className="sm:px-5">
                <dt className="text-xs text-[var(--text-muted)]">{r.gapsStat}</dt>
                <dd className="mt-1 text-base font-mono-data font-semibold text-[var(--text-primary)]">
                  {plan.gaps.length}
                </dd>
              </div>
              <div className="sm:pl-5">
                <dt className="text-xs text-[var(--text-muted)]">{r.progressStat}</dt>
                <dd className="mt-1 text-base font-mono-data font-semibold text-[var(--text-primary)]">
                  {doneIds.length} / {plan.steps.length}
                </dd>
              </div>
            </dl>

            {/* Step-by-step Plan */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{r.stepsTitle}</h3>
              <ol className="divide-y divide-[var(--border-subtle)]">
                {plan.steps.map((step, idx) => {
                  const checked = doneIds.includes(step.id)
                  return (
                    <li
                      key={step.id}
                      className="py-4 first:pt-1 last:pb-0 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-full bg-[var(--accent-soft)] px-2.5 text-xs font-semibold font-mono-data text-[var(--accent-text)]">
                            {t.onboarding.stepPrefix} {idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {step.title}
                          </span>
                          {step.hasStandTask && (
                            <Badge tone="covered">{r.hasStandPractice}</Badge>
                          )}
                        </div>
                        {step.moduleTitle && (
                          <p className="text-xs font-medium text-[var(--accent-text)]">
                            {step.moduleTitle}
                          </p>
                        )}
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)] max-w-[66ch]">
                          {step.rationale}
                        </p>
                        {step.actionHint && (
                          <p className="text-xs leading-relaxed text-[var(--text-muted)] max-w-[66ch]">
                            {step.actionHint}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2 shrink-0">
                        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
                          <input
                            type="checkbox"
                            className="accent-[var(--accent)]"
                            checked={checked}
                            aria-label={`${t.workflow.mark} · ${step.title}`}
                            onChange={() => handleToggleStep(step.id)}
                          />
                          <span>{checked ? t.workflow.done : t.workflow.mark}</span>
                        </label>
                        {demandById.has(step.conceptId) && (
                          <button
                            type="button"
                            onClick={(e) => openQuotesModal(step.conceptId, e.currentTarget)}
                            className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                          >
                            {r.openQuotes}
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          </Card>

          {/* Matched Skills & Top Gaps Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {r.matchedTitle}
                </h3>
                <span className="font-mono-data text-xs text-[var(--text-muted)]">
                  {plan.matched.length}
                </span>
              </div>
              {plan.matched.length === 0 ? (
                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  {r.noMatchedYet}
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {plan.matched.map((item) => (
                    <li key={item.conceptId} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-[var(--status-covered-text)]"
                            aria-hidden="true"
                          />
                          <span>
                            {item.rank ? `№${item.rank} · ` : ''}
                            {item.label}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => openQuotesModal(item.conceptId, e.currentTarget)}
                          className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                        >
                          {r.openQuotes}
                        </button>
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {r.foundInResume}: «{item.matchedSnippet}»
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">{r.gapsTitle}</h3>
                <span className="font-mono-data text-xs text-[var(--text-muted)]">
                  {plan.gaps.length}
                </span>
              </div>
              <ul className="divide-y divide-[var(--border-subtle)]">
                {plan.gaps.slice(0, 8).map((gap) => (
                  <li
                    key={gap.conceptId}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-sm font-medium text-[var(--text-primary)]">
                        {gap.rank ? `№${gap.rank} · ` : ''}
                        {gap.label}
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.integration.verified}: {gap.directCount} · {t.integration.groups}:{' '}
                        {gap.vacancyCount}
                        {gap.moduleTitle ? ` · ${gap.moduleTitle}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => openQuotesModal(gap.conceptId, e.currentTarget)}
                      className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer shrink-0"
                    >
                      {r.openQuotes}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                {r.rebuildHint}
              </p>
            </Card>
          </div>
        </div>
      )}

      {/* Skill Quotes Modal */}
      <Dialog
        open={inspectedDemand !== null}
        onOpenChange={(open) => !open && setInspectConceptId(null)}
      >
        <DialogContent
          closeLabel={t.sources.closeDialog}
          className="w-[min(94vw,56rem)] p-0"
          restoreFocus={() => returnFocusRef.current?.focus({ preventScroll: true })}
        >
          {inspectedDemand && (
            <SkillDetailPanel
              snapshot={snapshot}
              demand={inspectedDemand}
              inDialog
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
