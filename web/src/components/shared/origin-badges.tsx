import { useI18n } from '../../i18n/use-i18n'
import type {
  CoverageStatus,
  EvidenceKind,
  Origin,
  PublisherRole,
  VacancyStatus
} from '../../types/talap'
import { Badge } from '../ui/primitives'

export function VacancyStatusBadge({ status }: { readonly status: VacancyStatus }) {
  const { t } = useI18n()
  const tone = status === 'active' ? 'covered' : status === 'suspended' ? 'partial' : 'archive'
  return <Badge tone={tone}>{t.statuses[status]}</Badge>
}

export function PublisherRoleBadge({ role }: { readonly role: PublisherRole }) {
  const { t } = useI18n()
  const tone = role === 'direct' ? 'neutral' : role === 'agency' ? 'agency' : 'neutral'
  return <Badge tone={tone}>{t.statuses[role]}</Badge>
}

export function OriginBadge({ origin }: { readonly origin: Origin }) {
  const { t } = useI18n()
  return <Badge tone={origin === 'example' ? 'example' : 'neutral'}>{t.statuses[origin]}</Badge>
}

export function CoverageBadge({ status }: { readonly status: CoverageStatus }) {
  const { t } = useI18n()
  if (status === 'unassessed' || status === 'review') return <Badge tone="neutral">{t.statuses[status]}</Badge>
  const dotColor =
    status === 'covered'
      ? 'bg-[var(--status-covered-dot)]'
      : status === 'partial'
        ? 'bg-[var(--status-partial-dot)]'
        : 'bg-[var(--status-gap-dot)]'
  return (
    <Badge tone={status}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      {t.statuses[status]}
    </Badge>
  )
}

export function EvidenceKindBadge({ kind }: { readonly kind: EvidenceKind }) {
  const { t } = useI18n()
  return <Badge tone={kind === 'action' ? 'accent' : 'archive'}>{t.statuses[kind]}</Badge>
}
