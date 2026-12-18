import { ArrowLeft, ArrowRight, Download, Sparkles } from 'lucide-react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import { defenseLabel, download, moduleOptions, reportMarkdown, resolve, skippedReason } from '../../lib/materials'
import type { Mode } from '../../types/analysis'
import type { TalapSnapshot, UserProfile } from '../../types/talap'
import {
  CoverageBadge,
  OriginBadge,
  PublisherRoleBadge,
  VacancyStatusBadge
} from '../shared/origin-badges'
import { SourceButton } from '../shared/source-dialog'
import { Badge, Button, Card, SectionHeader } from '../ui/primitives'
import { CurriculumView } from './curriculum-view'

interface CurriculumEditViewProps {
  readonly snapshot: TalapSnapshot
  readonly selectedConceptId: string | null
  readonly moduleId?: string | null
  readonly mode?: Mode
  readonly author?: Pick<UserProfile, 'name' | 'organization'>
  readonly onSelectConcept: (conceptId: string, mode: Mode) => void
  readonly onOpenStandTask: (conceptId: string, mode: Mode) => void
  readonly onInspectInAnalyst: (conceptId: string, trigger: string) => void
  readonly onAskAi?: (prompt: string, targetModuleId?: string | null) => void
  readonly onBack: () => void
}

export function CurriculumEditView({
  snapshot,
  selectedConceptId: id,
  mode = 'automatic',
  moduleId,
  author,
  onSelectConcept,
  onOpenStandTask,
  onInspectInAnalyst,
  onAskAi,
  onBack
}: CurriculumEditViewProps) {
  const { t, locale } = useI18n()
  const i = t.integration
  const labels = t.recommendation
  const index = snapshot.analysis!
  const pack = index.pack
  const { selection, manual, defense } = pack.recommendation
  const options = moduleId ? moduleOptions(pack, moduleId) : []
  const card = moduleId
    ? options.find(o => o.mode === mode && o.card.conceptId === id)?.card
    : resolve(pack, mode, id)
  const concept = id ? index.skills.get(id) : null
  const skill = selection.considered.find((x) => x.conceptId === id)
  const decision = mode === 'manual' ? manual?.decision : null
  const before = card?.place.before

  const routes: { type: Mode; label: string; target: string }[] = [
    { type: 'automatic', label: i.priority, target: selection.conceptId ?? '' },
    { type: 'defense', label: i.defense, target: defense.conceptId }
  ]
  if (manual) {
    routes.push({ type: 'manual', label: i.manual, target: manual.card?.conceptId ?? '' })
  }

  const counts = card?.evidence.counts ?? skill?.counts
  const status =
    mode === 'defense'
      ? defenseLabel(pack, t)
      : mode === 'manual' && !card
        ? manual?.status === 'stale'
          ? i.stale
          : i.conflict
        : null
  const selectedTitle = card?.label ?? concept?.label
  const targetModuleTitle = card?.place.moduleId
    ? index.modules.get(card.place.moduleId)?.title
    : undefined
  const skippedHigher =
    mode === 'automatic' && card
      ? selection.considered.filter((s) => s.rank && s.rank < (skill?.rank ?? 0))
      : []

  if (moduleId && !card) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> {t.roles.tabGaps}
        </Button>
        <SectionHeader
          title={t.roles.tabCurriculumEdit}
          subtitle={options.length ? i.chooseEdit : i.noModuleEdit}
          actions={
            onAskAi ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onAskAi(t.methodologistAi.quickModuleDraft, moduleId)}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.methodologistAi.askAboutEdit}</span>
              </Button>
            ) : undefined
          }
        />
        {options.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {options.map(option => (
              <Button key={option.mode} variant="outline"
                onClick={() => onSelectConcept(option.card.conceptId, option.mode)}>
                {routes.find(r => r.type === option.mode)?.label} · {option.card.label}
              </Button>
            ))}
          </div>
        )}
        <CurriculumView snapshot={snapshot} moduleId={moduleId}
          onInspectSkill={onInspectInAnalyst} onOpenRecommendation={onSelectFromMatrix} />
      </div>
    )
  }

  function onSelectFromMatrix(conceptId: string) {
    onSelectConcept(conceptId, conceptId === defense.conceptId ? 'defense' : 'automatic')
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <button
          type="button"
          onClick={onBack}
          className="no-print inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.roles.tabGaps}</span>
        </button>

        <SectionHeader
          title={t.roles.tabCurriculumEdit}
          subtitle={labels.subtitle}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {card?.status === 'ready' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenStandTask(id ?? selection.conceptId ?? '', mode)}
                >
                  <span>{t.overview.openRecommendation}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
              {card && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    download(reportMarkdown(pack, card, mode, t, author), 'talap-report.md')
                  }
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{i.export}</span>
                </Button>
              )}
              {onAskAi && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    onAskAi(
                      mode === 'defense' ? t.methodologistAi.quickPlc : t.methodologistAi.quickMemo,
                      card?.place.moduleId ?? moduleId ?? null
                    )
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.methodologistAi.askAboutEdit}</span>
                </Button>
              )}
            </div>
          }
        />
      </div>

      {/* Route Switcher */}
      <div
        role="group"
        aria-label={t.roles.tabCurriculumEdit}
        className="inline-flex flex-wrap rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-1 gap-0.5"
      >
        {routes.map((r) => {
          const active = mode === r.type && r.target === (id ?? '')
          return (
            <button
              key={r.type}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectConcept(r.target, r.type)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {r.label}
            </button>
          )
        })}
      </div>

      {/* Curriculum Diff & Justification Sheet */}
      <Card className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--border-subtle)] space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5 max-w-[66ch]">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                {selectedTitle ?? status ?? i.none}
              </h2>
              {targetModuleTitle && (
                <p className="text-sm text-[var(--text-secondary)]">
                  <span className="text-[var(--text-muted)]">{labels.targetModuleLabel}:</span>{' '}
                  <span className="font-medium text-[var(--text-primary)]">
                    {targetModuleTitle}
                  </span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {concept && <CoverageBadge status={concept.status} />}
              {status && selectedTitle && <Badge tone="archive">{status}</Badge>}
              {before?.[0] && (
                <OriginBadge origin={index.modules.get(before[0].moduleId)!.origin} />
              )}
              {skill?.rank && (
                <span className="text-xs font-mono-data text-[var(--text-muted)]">
                  {i.rank} №{skill.rank}
                </span>
              )}
              {locale === 'kk' && <Badge tone="neutral">RU</Badge>}
            </div>
          </div>

          {counts && (
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-0 sm:divide-x divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] py-3.5">
              <div className="sm:pr-5">
                <dt className="text-xs text-[var(--text-muted)]">{i.verified}</dt>
                <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                  <span className="font-mono-data font-semibold">{counts.verifiedEmployers}</span>{' '}
                  <span className="font-normal text-[var(--text-secondary)]">
                    ({i.active} {counts.activeEmployers})
                  </span>
                </dd>
              </div>
              <div className="sm:px-5">
                <dt className="text-xs text-[var(--text-muted)]">{i.groups}</dt>
                <dd className="mt-1 text-sm font-mono-data font-semibold text-[var(--text-primary)]">
                  {counts.groups}
                </dd>
              </div>
              <div className="sm:pl-5">
                <dt className="text-xs text-[var(--text-muted)]">
                  {t.overview.kpiEmployers} / {t.overview.kpiPublications}
                </dt>
                <dd className="mt-1 text-sm font-mono-data text-[var(--text-primary)]">
                  {counts.publishers} / {counts.publications}
                </dd>
              </div>
            </dl>
          )}

          <div className="space-y-2 text-sm text-[var(--text-secondary)] max-w-[72ch]">
            {card && (
              <p className="leading-relaxed">
                <strong className="font-medium text-[var(--text-primary)]">
                  {card.status === 'choose-module'
                    ? i.choose
                    : card.status === 'ready'
                      ? i.ready
                      : t.statuses[card.status]}
                  :
                </strong>{' '}
                {card.reason}
              </p>
            )}
            {counts?.activeEmployers === 0 && <p className="text-xs">{i.noActive}</p>}
            {card?.limitation && (
              <p className="text-xs leading-relaxed text-[var(--status-gap-text)]">
                {card.limitation}
              </p>
            )}
            {decision && (
              <p className="text-xs">
                {decision.author} · {decision.date} · {decision.reason} ·{' '}
                <span className="font-mono-data">{decision.basisKey}</span>
              </p>
            )}
            {mode === 'manual' &&
              manual?.conflicts?.map((d, n) => (
                <p key={n} className="text-xs text-[var(--status-gap-text)]">
                  {d.author} · {d.reason} · {d.date} · {d.moduleId}
                </p>
              ))}
            {skippedHigher.length > 0 && (
              <div className="space-y-1 text-xs text-[var(--text-muted)] pt-1">
                {skippedHigher.map((s) => (
                  <p key={s.conceptId}>
                    {skippedReason(s, t)}
                  </p>
                ))}
              </div>
            )}
            {!card && concept && (
              <p className="text-sm">
                {i.unavailable}
                {skill?.holds.length ? ` · ${skill.holds.join(', ')}` : ''}
              </p>
            )}
            {!card && !id && mode === 'automatic' && (
              <div className="space-y-1 text-xs text-[var(--text-muted)]">
                {selection.considered.map((s) => (
                  <p key={s.conceptId}>
                    {s.label} · {s.holds.join(', ')}
                  </p>
                ))}
              </div>
            )}
            {!card &&
              concept?.pairIds
                .map((pid) => index.pairs.get(pid)!)
                .filter((p) => p.status === concept.status)
                .map((p) => (
                  <p key={p.id} className="text-xs leading-relaxed">
                    <span className="font-medium text-[var(--text-primary)]">{p.reason}</span> ·{' '}
                    {p.request.criterion}
                  </p>
                ))}
            {(card?.status === 'choose-module' || !card) &&
              concept?.options &&
              concept.options.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                  {concept.options.map((o) => (
                    <div key={o.moduleId} className="text-xs leading-relaxed">
                      <strong className="font-medium text-[var(--text-primary)]">
                        {index.modules.get(o.moduleId)?.title}
                      </strong>{' '}
                      · {o.basis.map((b) => b.reason).join(' ')}
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>

        {/* Before / After Diff */}
        {card && (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <div className="p-5 sm:p-6 bg-[var(--surface-canvas)]/70 space-y-3">
              <div>
                <Badge tone="archive">{labels.beforeLabel}</Badge>
              </div>
              {before && before.length > 0 ? (
                before.map((b) => (
                  <div key={b.pairId} className="space-y-1.5 text-sm">
                    <p className="font-medium leading-relaxed text-[var(--text-primary)]">
                      {b.outcome.text}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {b.outcome.criterion}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">{b.reason}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[var(--text-muted)]">{labels.noBeforeOutcome}</p>
              )}
              {card.place.retained?.map((p) => (
                <p key={p.pairId} className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {p.title} · {p.outcome.criterion} · {p.missing}
                </p>
              ))}
            </div>

            {card.addition && (
              <div className="p-5 sm:p-6 bg-[var(--surface-card)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="covered">{labels.afterLabel}</Badge>
                  <Badge tone="example">{t.statuses.example}</Badge>
                </div>
                <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                  {card.addition.outcome}
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {card.addition.criterion}
                </p>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Employer Evidence & Mentor Reviews */}
      {card && (
        <Card className="overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          <div className="lg:col-span-7 p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.demand.detailVacancyQuotes}
            </h3>
            <div className="divide-y divide-[var(--border-subtle)]">
              {card.evidence.quotes.map((q) => {
                const v = snapshot.vacancies.find((vac) => vac.id === q.sourceId)!
                return (
                  <article key={q.evidenceId} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                      <strong className="text-sm font-semibold text-[var(--text-primary)]">
                        {v.employer}
                      </strong>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <VacancyStatusBadge status={v.status} />
                        <PublisherRoleBadge role={v.publisherRole} />
                      </div>
                    </div>
                    <blockquote className="border-l-2 border-[var(--border-strong)] pl-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
                      {q.quote}
                    </blockquote>
                    <div>
                      <SourceButton fact={q} />
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-5 p-5 sm:p-6 bg-[var(--surface-canvas)]/60 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {labels.mentorTitle}
            </h3>
            <div className="divide-y divide-[var(--border-subtle)]">
              {card.evidence.reviews.map((q) => (
                <div key={q.evidenceId} className="py-3.5 first:pt-0 last:pb-0 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <OriginBadge origin={q.origin} />
                    {q.conceptId !== id && (
                      <span className="text-xs text-[var(--text-muted)]">{i.topic}</span>
                    )}
                  </div>
                  <p className="leading-relaxed text-[var(--text-primary)]">{q.quote}</p>
                  <SourceButton fact={q} />
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--text-muted)]">{t.demand.detailReviewNotice}</p>
          </div>
        </Card>
      )}

      {/* Full Curriculum Match Matrix (INT-08..10) */}
      <div className="pt-4 border-t border-[var(--border-subtle)]">
        <CurriculumView
          snapshot={snapshot}
          onInspectSkill={onInspectInAnalyst}
          moduleId={moduleId}
          onOpenRecommendation={onSelectFromMatrix}
        />
      </div>
    </div>
  )
}
