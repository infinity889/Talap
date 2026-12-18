import type { AnalysisIndex } from '../lib/analysis-index'
export type Origin = 'published' | 'example'
export type VacancyStatus = 'active' | 'archived' | 'suspended'
export type PublisherRole = 'direct' | 'agency' | 'unknown'
export type EvidenceKind = 'action' | 'mention'
export type EvidenceDecision = 'accepted' | 'review' | 'rejected'
export type LanguageCode = 'ru' | 'en' | 'kk' | 'mixed' | 'und'
export type CoverageStatus = 'covered' | 'partial' | 'gap' | 'review' | 'unassessed'
export type UiLocale = 'ru' | 'kk'
export type ThemeMode = 'light' | 'dark'
export type UserRole = 'methodologist' | 'instructor' | 'analyst' | 'student'
export type NavTab =
  | 'gaps'
  | 'curriculum-edit'
  | 'stand-tasks'
  | 'demand'
  | 'sources'
  | 'student-plan'
  | 'student-learning'

export interface BilingualText {
  readonly ru: string
  readonly kk: string
}

export interface EmployerRecord {
  readonly employer_id: string
  readonly name: string
  readonly aliases: readonly string[]
  readonly defaultRole: PublisherRole
  readonly roleNote?: BilingualText
}

export interface SourceFragment {
  readonly id: string
  readonly quote: string
  readonly start: number
  readonly end: number
}

export interface VacancyRecord {
  readonly id: string
  readonly origin: 'published'
  readonly employer_id: string
  readonly employer: string
  readonly title: string
  readonly region: string
  readonly location: string
  readonly sourceUrl: string
  readonly publishedOn: string | null
  readonly capturedOn: string
  readonly status: VacancyStatus
  readonly publisherRole: PublisherRole
  readonly verifiedEmployerId: string | null
  readonly primaryId: string
  readonly duplicateOf?: string | null
  readonly relevance: string
  readonly text: string
  readonly fragments: readonly SourceFragment[]
}

export interface ReviewRecord {
  readonly id: string
  readonly origin: Origin
  readonly text: string
  readonly fragments: readonly SourceFragment[]
}

export interface LearningOutcome {
  readonly id: string
  readonly text: string
  readonly action: string
  readonly object: string
  readonly criterion: string
}

export interface CurriculumModule {
  readonly id: string
  readonly origin: Origin
  readonly title: string
  readonly specialtyCode: string
  readonly qualificationCode: string
  readonly outcomes: readonly LearningOutcome[]
}

export interface SkillConcept {
  readonly conceptId: string
  readonly canonicalLabel: string
  readonly labelKk: string
  readonly category: BilingualText
  readonly summary: BilingualText
  readonly dictionaryVersion: string
}

export interface SkillEvidenceRecord {
  readonly evidenceId: string
  readonly sourceType: 'vacancy' | 'review'
  readonly sourceId: string
  readonly fragmentId: string
  readonly quote: string
  readonly start: number
  readonly end: number
  readonly language: LanguageCode
  readonly kind: EvidenceKind
  readonly action: string
  readonly object: string
  readonly qualifiers: readonly string[]
  readonly conceptId: string
  readonly canonicalLabel: string
  readonly dictionaryVersion: string
  readonly origin: Origin
  readonly sourceUrl: string | null
  readonly publishedOn: string | null
  readonly capturedOn: string | null
  readonly primaryId: string | null
  readonly employer_id: string | null
  readonly status: VacancyStatus | null
  readonly publisherRole: PublisherRole | null
  readonly verifiedEmployerId: string | null
  readonly sectorVerified?: boolean
  readonly decision: EvidenceDecision
  readonly reason: string | null
  readonly extractionKey: string
}

export interface ModuleSkillMatch {
  readonly conceptId: string
  readonly moduleId: string
  readonly status: CoverageStatus
  readonly matchedOutcomeId: string | null
  readonly note: BilingualText
}

export interface StandTaskCriterion {
  readonly id: string
  readonly text: BilingualText
}

export interface SkillRecommendation {
  readonly conceptId: string
  readonly moduleId: string
  readonly priorityReason: BilingualText
  readonly beforeOutcome: LearningOutcome | null
  readonly proposedOutcome: {
    readonly text: BilingualText
    readonly action: BilingualText
    readonly object: BilingualText
    readonly criterion: BilingualText
  }
  readonly standTask: {
    readonly title: BilingualText
    readonly durationMinutes: number
    readonly equipment: readonly BilingualText[]
    readonly faultScenario: BilingualText
    readonly steps: readonly BilingualText[]
    readonly expectedArtifact: BilingualText
    readonly criteria: readonly StandTaskCriterion[]
  }
}

export interface ExcludedCaseNote {
  readonly conceptId: string
  readonly sourceId: string
  readonly kind: 'mention_only' | 'different_object' | 'negation' | 'review_excluded'
  readonly quote: string
  readonly start: number
  readonly end: number
  readonly explanation: BilingualText
}

export interface SnapshotProfile {
  readonly region: BilingualText
  readonly industry: BilingualText
  readonly specialtyCode: string
  readonly specialtyName: BilingualText
  readonly qualificationCode: string
  readonly qualificationName: BilingualText
  readonly capturedOn: string
  readonly sourceMode: 'demo' | 'uploaded'
  readonly sourceLabel: string
}

export interface TalapSnapshot {
  readonly analysis?: AnalysisIndex
  readonly schemaVersion: string
  readonly profile: SnapshotProfile
  readonly employers: readonly EmployerRecord[]
  readonly vacancies: readonly VacancyRecord[]
  readonly reviews: readonly ReviewRecord[]
  readonly modules: readonly CurriculumModule[]
  readonly concepts: readonly SkillConcept[]
  readonly evidence: readonly SkillEvidenceRecord[]
  readonly matches: readonly ModuleSkillMatch[]
  readonly recommendations: readonly SkillRecommendation[]
  readonly excludedCases: readonly ExcludedCaseNote[]
}

export interface DemandFilters {
  readonly query: string
  readonly kind: EvidenceKind
  readonly statuses: readonly VacancyStatus[]
  readonly roles: readonly PublisherRole[]
  readonly coverage: readonly CoverageStatus[]
}

export interface ComputedSkillDemand {
  readonly rank: number | null
  readonly activeEmployers: number
  readonly concept: SkillConcept
  readonly uniqueEmployers: readonly string[]
  readonly uniqueVacancies: readonly string[]
  readonly publicationCount: number
  readonly activeCount: number
  readonly archivedCount: number
  readonly suspendedCount: number
  readonly directCount: number
  readonly agencyCount: number
  readonly unknownRoleCount: number
  readonly acceptedVacancyEvidence: readonly SkillEvidenceRecord[]
  readonly reviewEvidence: readonly SkillEvidenceRecord[]
  readonly mentionEvidence: readonly SkillEvidenceRecord[]
  readonly rejectedOrReviewQueue: readonly SkillEvidenceRecord[]
  readonly coverageStatus: CoverageStatus
  readonly matchedModuleIds: readonly string[]
  readonly hasRecommendation: boolean
}

export type UserGoal = 'close-gap' | 'update-module' | 'stand-defense'

export interface UserPlanPreferences {
  readonly moduleId: string
  readonly goal: UserGoal
}

export interface UserProfile {
  readonly plans?: Partial<Record<UserRole, import('../lib/workflow').SavedPlan>>
  readonly needsReview?: boolean
  readonly role: UserRole
  readonly name: string
  readonly organization?: string
  readonly isDemo?: boolean
  readonly onboardingCompleted?: boolean
  readonly plan?: UserPlanPreferences
  readonly createdAt: string
}

export interface LandingMetrics {
  readonly publications: number
  readonly organizations: number
  readonly skills: number
  readonly modules: number
  readonly sourcesCount: number
  readonly coveredSkills: number
  readonly gapSkills: number
  readonly reviewSkills: number
  readonly partialSkills: number
  readonly unassessedSkills: number
  readonly specialtyCode: string
  readonly specialtyName: string
  readonly qualificationCode: string
  readonly qualificationName: string
  readonly regionName: string
  readonly capturedOn: string
  readonly prioritySkillLabel: string
  readonly priorityModuleTitle: string
  readonly hasAnalysis: boolean
  readonly priorityStatus: VacancyStatus | null
  readonly priorityPublishedOn: string | null
  readonly priorityQuote: string
  readonly priorityVacancyId: string
  readonly priorityEmployer: string
  readonly defenseSkillLabel: string
}
