import { Check, FileText, Play, Printer, Terminal } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../../i18n/use-i18n'
import { cn } from '../../lib/cn'
import type { LandingMetrics } from '../../types/talap'

type StageMode = 'pipeline' | 'evidence' | 'deliverables'

interface PipelineStageProps {
  readonly metrics: LandingMetrics
}

const STAR_COORDS: readonly { readonly x: number; readonly y: number; readonly r: number; readonly o: number }[] = [
  { x: 112, y: 245, r: 1.1, o: 0.55 },
  { x: 168, y: 215, r: 0.9, o: 0.4 },
  { x: 224, y: 182, r: 1.2, o: 0.65 },
  { x: 290, y: 158, r: 0.85, o: 0.45 },
  { x: 342, y: 144, r: 1.0, o: 0.5 },
  { x: 196, y: 256, r: 0.8, o: 0.35 },
  { x: 268, y: 204, r: 0.95, o: 0.42 },
  { x: 398, y: 126, r: 0.8, o: 0.35 },
  { x: 1052, y: 126, r: 0.8, o: 0.35 },
  { x: 1110, y: 146, r: 1.0, o: 0.5 },
  { x: 1168, y: 168, r: 0.9, o: 0.45 },
  { x: 1226, y: 196, r: 1.15, o: 0.6 },
  { x: 1284, y: 232, r: 0.9, o: 0.4 },
  { x: 1336, y: 264, r: 1.1, o: 0.5 },
  { x: 1192, y: 220, r: 0.8, o: 0.35 },
  { x: 1252, y: 250, r: 0.85, o: 0.38 }
]

export function PipelineStage({ metrics }: PipelineStageProps) {
  const { t } = useI18n()
  const [stageMode, setStageMode] = useState<StageMode>('pipeline')

  const formattedDate = metrics.priorityPublishedOn
    ? metrics.priorityPublishedOn.split('-').reverse().join('.')
    : t.integration.noDate

  const modeOptions: readonly { readonly id: StageMode; readonly label: string }[] = [
    { id: 'pipeline', label: t.landing.stageTabPipeline },
    { id: 'evidence', label: t.landing.stageTabEvidence },
    { id: 'deliverables', label: t.landing.stageTabDeliverables }
  ]

  return (
    <div className="relative mt-8 sm:mt-10 talap-horizon-reveal">
      {/* Full-bleed Monochrome Silver Horizon Arc Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -top-16 sm:-top-24 left-1/2 -translate-x-1/2 w-[min(1440px,135vw)] h-[360px] sm:h-[460px] overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 460"
          fill="none"
          preserveAspectRatio="xMidYMin slice"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="talap-arc-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--landing-arc-core)" stopOpacity="0" />
              <stop offset="18%" stopColor="var(--landing-arc-core)" stopOpacity="0.65" />
              <stop offset="50%" stopColor="var(--landing-arc-core)" stopOpacity="1" />
              <stop offset="82%" stopColor="var(--landing-arc-core)" stopOpacity="0.65" />
              <stop offset="100%" stopColor="var(--landing-arc-core)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="talap-arc-halo-stroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--landing-arc-halo)" stopOpacity="0" />
              <stop offset="22%" stopColor="var(--landing-arc-halo)" stopOpacity="0.7" />
              <stop offset="50%" stopColor="var(--landing-arc-halo)" stopOpacity="1" />
              <stop offset="78%" stopColor="var(--landing-arc-halo)" stopOpacity="0.7" />
              <stop offset="100%" stopColor="var(--landing-arc-halo)" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="talap-arc-mist" cx="50%" cy="32%" r="48%">
              <stop offset="0%" stopColor="var(--landing-arc-mist)" stopOpacity="1" />
              <stop offset="65%" stopColor="var(--landing-arc-mist)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--landing-arc-mist)" stopOpacity="0" />
            </radialGradient>
            <filter id="talap-arc-blur" x="-10%" y="-40%" width="120%" height="180%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
          </defs>

          <ellipse cx="720" cy="240" rx="640" ry="170" fill="url(#talap-arc-mist)" />

          <path
            d="M -60 400 Q 720 42 1500 400"
            stroke="url(#talap-arc-halo-stroke)"
            strokeWidth="34"
            filter="url(#talap-arc-blur)"
          />
          <path
            d="M -60 400 Q 720 42 1500 400"
            stroke="url(#talap-arc-stroke)"
            strokeWidth="2"
          />

          {STAR_COORDS.map((star) => (
            <circle
              key={`${star.x}-${star.y}`}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="var(--landing-star-color)"
              opacity={star.o}
            />
          ))}
        </svg>
      </div>

      {/* Interactive Stage Container */}
      <div className="relative mx-auto max-w-[1000px]">
        {/* Main Interactive Canvas Window */}
        <div className="relative z-10 mx-auto max-w-[880px] rounded-2xl border border-[var(--border-strong)]/70 bg-[var(--surface-card)]/95 [box-shadow:var(--shadow-card)] overflow-hidden">
          {/* Window Top Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5 text-[11px]">
            <div className="flex items-center gap-2 min-w-0 font-mono-data">
              <span className="font-semibold text-[var(--text-primary)]">{t.brand.name}</span>
              <span className="text-[var(--text-muted)]">/</span>
              <span className="text-[var(--text-secondary)]">{metrics.specialtyCode}</span>
              {metrics.prioritySkillLabel && (
                <>
                  <span className="hidden sm:inline text-[var(--text-muted)]">/</span>
                  <span className="hidden sm:inline text-[var(--text-primary)] truncate max-w-[260px]">
                    {metrics.prioritySkillLabel}
                  </span>
                </>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--status-covered-dot)]"
                />
                {t.landing.stageLiveBadge}
              </span>
            </div>
            <span className="font-mono-data text-[var(--text-muted)]">
              {metrics.capturedOn || metrics.regionName}
            </span>
          </div>

          {/* Window Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/55 px-4 py-2">
            <div className="inline-flex items-center gap-1">
              {modeOptions.map((item) => {
                const active = stageMode === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStageMode(item.id)}
                    aria-pressed={active}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                      active
                        ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]/70'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                    )}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2 py-0.5 font-mono-data text-[10px] text-[var(--text-muted)]">
              offline · local
            </span>
          </div>

          {/* Dot-Grid Canvas Body */}
          <div className="talap-landing-dotgrid px-4 sm:px-7 pt-7 pb-8 lg:pb-24 min-h-[250px] sm:min-h-[280px] flex items-center justify-center">
            {stageMode === 'pipeline' && (
              <div className="w-full flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-0 talap-panel-reveal">
                {/* Node 1: Start / Vacancies */}
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-3 py-2 text-xs flex items-center gap-2 shrink-0">
                  <Play
                    className="h-3 w-3 text-[var(--status-covered-dot)] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="font-medium text-[var(--text-primary)] leading-tight">
                      {t.landing.stageNodeStart}
                    </div>
                    <div className="font-mono-data text-[10px] text-[var(--text-muted)]">
                      {metrics.publications} {t.landing.stageUnitPubs}
                    </div>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="h-4 w-px lg:h-px lg:w-6 border-l lg:border-l-0 lg:border-t border-dashed border-[var(--landing-wire)]"
                />

                {/* Node 2: Deduplicate & Filter Roles */}
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-3 py-2 text-xs shrink-0 text-center lg:text-left">
                  <div className="font-mono-data text-[11px] text-[var(--text-primary)]">
                    /{t.landing.stageNodeFilter}
                  </div>
                  <div className="font-mono-data text-[10px] text-[var(--text-muted)]">
                    {metrics.organizations} {t.landing.stageUnitOrgs}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="h-4 w-px lg:h-px lg:w-6 border-l lg:border-l-0 lg:border-t border-dashed border-[var(--landing-wire)]"
                />

                {/* Node 3: Extract Action Skills */}
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-3 py-2 text-xs shrink-0 text-center lg:text-left">
                  <div className="font-mono-data text-[11px] text-[var(--text-primary)]">
                    /{t.landing.stageNodeExtract}
                  </div>
                  <div className="font-mono-data text-[10px] text-[var(--text-muted)]">
                    {metrics.hasAnalysis ? `${metrics.skills} ${t.landing.stageUnitSkills}` : '—'}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="h-4 w-px lg:h-px lg:w-6 border-l lg:border-l-0 lg:border-t border-dashed border-[var(--landing-wire-active)]"
                />

                {/* Node 4: Central Highlighted Match Node */}
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--landing-node-active-bg)] px-3.5 py-2.5 text-xs shrink-0 max-w-[205px] [box-shadow:var(--shadow-card)]">
                  <div className="flex items-center justify-between gap-2 font-mono-data text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    <span>{t.landing.stageNodeMatch}</span>
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[var(--status-gap-dot)]"
                    />
                  </div>
                  <div className="mt-1 font-semibold text-[var(--text-primary)] leading-snug">
                    {metrics.prioritySkillLabel || t.integration.none}
                  </div>
                  <div className="mt-0.5 font-mono-data text-[10px] text-[var(--text-secondary)]">
                    {metrics.modules} {t.landing.stageUnitModules} · {metrics.specialtyCode}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="h-4 w-px lg:h-px lg:w-6 border-l lg:border-l-0 lg:border-t border-dashed border-[var(--landing-wire)]"
                />

                {/* Node 5: Parallel Verification Group */}
                <div className="relative rounded-xl border border-dashed border-[var(--landing-wire)] bg-[var(--surface-canvas)]/45 p-2.5 space-y-1.5 shrink-0 min-w-[146px]">
                  <span className="absolute -top-2 left-2.5 bg-[var(--surface-card)] px-1.5 font-mono-data text-[9px] tracking-[0.1em] text-[var(--text-muted)]">
                    {t.landing.stageParallelLabel}
                  </span>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-2.5 py-1 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--status-covered-dot)]"
                      />
                      {t.landing.stageNodeCovered}
                    </span>
                    <span className="font-mono-data font-medium text-[var(--text-primary)]">
                      {metrics.hasAnalysis ? metrics.coveredSkills : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-2.5 py-1 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--status-gap-dot)]"
                      />
                      {t.landing.stageNodeGaps}
                    </span>
                    <span className="font-mono-data font-medium text-[var(--text-primary)]">
                      {metrics.hasAnalysis ? metrics.gapSkills : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-2.5 py-1 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--status-partial-dot)]"
                      />
                      {t.landing.stageNodeReview}
                    </span>
                    <span className="font-mono-data font-medium text-[var(--text-primary)]">
                      {metrics.hasAnalysis ? metrics.reviewSkills : '—'}
                    </span>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="h-4 w-px lg:h-px lg:w-6 border-l lg:border-l-0 lg:border-t border-dashed border-[var(--landing-wire)]"
                />

                {/* Node 6: Outputs */}
                <div className="flex lg:flex-col gap-1.5 shrink-0">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-2.5 py-1.5 text-[11px] font-mono-data text-[var(--text-primary)] inline-flex items-center gap-1.5">
                    <Check
                      className="h-3 w-3 text-[var(--status-covered-dot)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>/{t.landing.stageNodeEdit}</span>
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] px-2.5 py-1.5 text-[11px] font-mono-data text-[var(--text-primary)] inline-flex items-center gap-1.5">
                    <Check
                      className="h-3 w-3 text-[var(--status-covered-dot)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>/{t.landing.stageNodeStand}</span>
                  </div>
                </div>
              </div>
            )}

            {stageMode === 'evidence' && (
              <div className="w-full max-w-[680px] grid grid-cols-1 sm:grid-cols-2 gap-3.5 talap-panel-reveal">
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--landing-node-active-bg)] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-data text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      {t.landing.proofGapLabel}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[var(--status-gap-dot)]"
                    />
                  </div>
                  <p className="text-base font-semibold text-[var(--text-primary)] leading-snug">
                    {metrics.prioritySkillLabel || t.integration.none}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {metrics.priorityModuleTitle || t.integration.choose}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-data text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      {t.integration.defense}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-[var(--status-partial-dot)]"
                    />
                  </div>
                  <p className="text-base font-semibold text-[var(--text-primary)] leading-snug">
                    {metrics.defenseSkillLabel || t.integration.unavailable}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {t.integration.insufficient}
                  </p>
                </div>
              </div>
            )}

            {stageMode === 'deliverables' && (
              <div className="w-full max-w-[680px] grid grid-cols-1 sm:grid-cols-2 gap-3.5 talap-panel-reveal">
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--landing-node-active-bg)] p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                    <FileText className="h-4 w-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                    <span>{t.roles.methodologist}</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                    {t.landing.proofOutputMethodologist}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {t.landing.methodologistBulletTwo}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--landing-node-bg)] p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                    <Printer className="h-4 w-4 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
                    <span>{t.roles.instructor}</span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
                    {t.landing.proofOutputInstructor}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {t.landing.instructorBulletTwo}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Two Floating Overlapping Evidence & Audit Cards */}
        <div className="relative z-20 mt-4 lg:-mt-16 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Bottom-Left Floating Card: Live Verbatim Vacancy Quote */}
          <aside
            aria-label={t.landing.proofTitle}
            className="lg:col-span-6 rounded-xl border border-[var(--border-strong)]/80 bg-[var(--landing-float-bg)] backdrop-blur-md p-4 [box-shadow:var(--shadow-card)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)] text-[11px]">
              <span className="font-mono-data font-medium text-[var(--text-secondary)]">
                {t.landing.proofTitle}
              </span>
              {metrics.priorityVacancyId && (
                <span className="font-mono-data rounded border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-primary)]">
                  {metrics.priorityVacancyId}
                </span>
              )}
            </div>

            {metrics.priorityQuote && metrics.priorityStatus ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                  <span className="font-medium text-[var(--text-muted)]">
                    {t.landing.proofQuoteLabel}
                  </span>
                  <span className="font-mono-data text-[var(--text-secondary)]">
                    {t.statuses[metrics.priorityStatus]} · {formattedDate}
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)]">
                  «
                  <mark className="rounded px-1 py-0.5 bg-[var(--mark-bg)] text-[var(--mark-text)]">
                    {metrics.priorityQuote}
                  </mark>
                  »
                </p>
                {metrics.priorityEmployer && (
                  <p className="text-[11px] text-[var(--text-muted)] break-words">
                    {metrics.priorityEmployer}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                {!metrics.hasAnalysis
                  ? t.integration.only
                  : metrics.prioritySkillLabel
                    ? t.demand.detailNoQuotes
                    : t.integration.none}
              </p>
            )}
          </aside>

          {/* Bottom-Right Floating Card: Monospace Audit CLI */}
          <div className="lg:col-span-6 rounded-xl border border-[var(--border-strong)]/80 bg-[var(--landing-float-bg)] backdrop-blur-md p-4 [box-shadow:var(--shadow-card)] space-y-2">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)] text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-mono-data font-medium text-[var(--text-secondary)]">
                <Terminal className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                <span>{t.landing.stageAuditTitle}</span>
              </span>
              <span className="font-mono-data text-[10px] text-[var(--text-muted)]">
                {metrics.specialtyCode}
              </span>
            </div>

            <div className="font-mono-data text-[11.5px] leading-[1.65] space-y-1">
              <div className="text-[var(--text-primary)] truncate">
                <span className="text-[var(--text-muted)]">$ </span>
                talap audit --code {metrics.specialtyCode} --offline
              </div>
              <div className="flex items-start gap-2 text-[var(--text-secondary)]">
                <span className="text-[var(--status-covered-dot)] shrink-0">✓</span>
                <span>{t.landing.stageAuditVerified}</span>
              </div>
              {metrics.prioritySkillLabel && (
                <div className="flex items-start gap-2 text-[var(--text-secondary)]">
                  <span className="text-[var(--status-gap-dot)] shrink-0">▸</span>
                  <span className="truncate">
                    {t.landing.proofGapLabel}:{' '}
                    <span className="text-[var(--text-primary)]">{metrics.prioritySkillLabel}</span>
                  </span>
                </div>
              )}
              <div className="flex items-start gap-2 text-[var(--text-secondary)]">
                <span className="text-[var(--status-covered-dot)] shrink-0">✓</span>
                <span>{t.landing.stageAuditHandout}</span>
              </div>
              <div className="flex items-start gap-2 text-[var(--text-muted)]">
                <span className="text-[var(--status-covered-dot)] shrink-0">✓</span>
                <span>{t.landing.stageAuditOffline}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Centered Segmented Mode Switcher */}
        <div className="mt-6 flex justify-center">
          <div
            role="group"
            aria-label={t.landing.stageSwitcherLabel}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-1 [box-shadow:var(--shadow-card)]"
          >
            {modeOptions.map((item) => {
              const active = stageMode === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStageMode(item.id)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--ink-pill)] text-[var(--ink-pill-foreground)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
