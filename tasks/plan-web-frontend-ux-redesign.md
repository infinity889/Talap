# Technical Plan: Talap UX Simplification & Warm Swiss Editorial Redesign

**Spec:** [SPEC-web-frontend-ux-redesign.md](../spec/SPEC-web-frontend-ux-redesign.md)  
**Product Truth:** [PRODUCT.md](../PRODUCT.md)  
**Design System:** [DESIGN.md](../DESIGN.md)

## Implementation Strategy (Vertical Slices)

### Slice 1 (Current Target): Design Tokens, Primitives, AppShell & Overview
1. **Token & Base Layer (`web/src/styles/index.css`, `web/src/components/ui/primitives.tsx`, `web/src/components/shared/hatched-bar.tsx`)**
   - Replace cool slate-gray tokens with the Warm Swiss Editorial 60–30–10 palette (`#F8F6F1` ground, `#EFECE4` rail, `#171614` ink, `#1D4ED8` accent, warm dark mode).
   - Remove `.talap-priority-card` one-sided stripe and all decorative `backdrop-blur`.
   - Keep `overflow-wrap: anywhere`, `@container (width < 640px)`, `@media (forced-colors: active)`, and `@media print` handout isolation intact.
2. **Application Shell (`web/src/components/layout/app-shell.tsx`, `web/src/App.tsx`)**
   - Committed warm stone-linen sidebar rail (`#EFECE4`) with crisp active navigation state (no heavy pill glow).
   - Solid, clean top utility bar (`border-b`) without floating glass pills; quiet mode indicator, `Загрузить JSON` outline button, `RU / KZ` switch, theme toggle.
   - Clean up the bottom technical `<details>` block in `App.tsx` so it sits unobtrusively with hairline framing.
3. **Overview Redesign (`web/src/components/views/overview-view.tsx`)**
   - Eliminate the 9-card bento cockpit in favor of a calm linear Editorial Dossier:
     - Clean Page Header (Region · Specialty Code, Qualification, localized date `DD.MM.YYYY`).
     - **Focal Decision Sheet** (single pure-white crisp bordered sheet, heading first—no eyebrow above `<h2>`, inline status tags, concise excerpt, 3-part hairline fact strip with proper Russian pluralization, inline skipped-rank note, 1 primary CTA `Открыть задание →` + 1 secondary `Открыть цитаты и доказательства`).
     - **2-Column Hairline Ledger** directly on the warm paper ground (Left: Program Coverage stacked bar + 4-row semantic ledger; Right: Ranked top-7 skill demand editorial list with instant detail footer).
     - **Defense Scenario Band** (`Диагностика ПЛК`, full crisp border + warm tint, no left stripe, no dark theme break, single `Сценарий защиты · ПЛК →` action).
     - **Compact Corpus Ledger & Methodology Footer** (4-column hairline metric strip replacing the 4 KPI boxes + calm `INT-02` corpus/audit summary line + sources/reviews quiet links + methodology note).
4. **Verification Gate for Slice 1**
   - `npm --prefix web run typecheck`
   - `npm --prefix web test -- --run` (all 14 files / 34 tests pass without relaxing any assertion)
   - `npm --prefix web run build`
   - Live browser render inspection at `1440×900` (light & dark, RU & KZ) and `390×844` (mobile, zero horizontal overflow).

### Slice 2 (Follow-up after Slice 1 approval): Remaining 4 Views
- Bring `DemandView`, `SkillDetailPanel`, `CurriculumView`, `RecommendationView`, `StudentTask`, and `SourcesView` to the exact same Warm Swiss Editorial hairline grammar (removing remaining one-sided stripes, tightening badge usage, verifying print output).
