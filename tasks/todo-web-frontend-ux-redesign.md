# Tasks: Talap UX Simplification & Warm Swiss Editorial Redesign

## Slice 1 — Foundation, AppShell & Overview

- [x] **Task 1: Warm Swiss Editorial 60–30–10 tokens & clean primitives**
  - Acceptance: Light/dark tokens match `DESIGN.md`, contrast ≥ 4.5:1 text / ≥ 3:1 UI, no one-sided card stripe CSS, `forced-colors` and `print` rules preserved.
  - Verify: `npm --prefix web run typecheck` and `accessibility.test.tsx`.
  - Files: `web/src/styles/index.css`, `web/src/components/ui/primitives.tsx`, `web/src/components/shared/hatched-bar.tsx`

- [x] **Task 2: Restrained AppShell & clean root metadata**
  - Acceptance: Committed `#EFECE4` warm stone sidebar rail, solid top bar without glass blur, quiet offline label, clean `RU / KZ` and theme controls.
  - Verify: `app.test.tsx`, `accessibility.test.tsx`.
  - Files: `web/src/components/layout/app-shell.tsx`, `web/src/App.tsx`

- [x] **Task 3: Overview Editorial Dossier redesign**
  - Acceptance: ≤ 2 bordered surfaces on Overview (Focal Decision Sheet + Defense Band); zero eyebrows above headings; zero one-sided accent stripes; hairline-divided 2-column ledger for Coverage + Ranked Demand; compact 4-column typographic corpus strip replacing 4 KPI boxes; all `INT-01..INT-22` assertions pass unmodified.
  - Verify: `npm --prefix web test -- --run`, `npm --prefix web run build`.
  - Files: `web/src/components/views/overview-view.tsx`

- [x] **Task 4: Live browser visual verification (1440px & 390px, Light & Dark)**
  - Acceptance: Visual audit confirms clear 5-second hierarchy, authentic Warm Swiss Editorial 60–30–10 proportions, zero text clipping, zero horizontal overflow, clean dark mode.
  - Verify: Start Vite dev server, inspect screenshots via browser subagent and `read_file`, fix any visual defect found.

## Slice 2 — Secondary Views (After Slice 1 review)

- [x] **Task 5: Align Demand, Curriculum, Recommendation & Sources views**
  - Acceptance: Remove remaining one-sided stripes (`curriculum-view.tsx`, `recommendation-view.tsx`), apply Warm Swiss Editorial hairline grammar across all 4 remaining views, re-run full test suite and browser audit.
  - Files: `web/src/components/views/demand-view.tsx`, `web/src/components/views/curriculum-view.tsx`, `web/src/components/views/recommendation-view.tsx`, `web/src/components/views/sources-view.tsx`, `web/src/components/shared/student-task.tsx`
