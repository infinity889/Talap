# Tasks: Talap Unified Role-Based Teal Frontend

- [x] **Task 1: Teal light/dark theme tokens, primitives, types & i18n**
  - Acceptance: Light `#0D7A72` teal + rebuilt dark graphite-teal `#0D1212`/`#14B8A6` with ≥ 4.5:1 contrast, `forced-colors`, `print`; `UserRole` and updated `NavTab` in `talap.ts`; matching `roles` keys in `ru.ts` and `kk.ts` with zero hardcoded numbers.
  - Verify: `npm --prefix web run typecheck`
  - Files: `web/src/styles/index.css`, `web/src/components/ui/primitives.tsx`, `web/src/types/talap.ts`, `web/src/i18n/ru.ts`, `web/src/i18n/kk.ts`

- [x] **Task 2: Role-based floating AppShell & Methodologist workspace**
  - Acceptance: Top pill bar with 3 roles (`Методист`, `Преподаватель`, `Аналитик`), clean dark logo, limited-mode restriction; `MethodologistOverview` with honest `2 / 40` circle, 4 statuses, teal module panel, Route A (`Регулировка приборов`) + Route B (`Сценарий защиты · ПЛК`) + `INT-02` footer; `CurriculumEditView` with diff, quotes, module matrix (`120 + 3 = 123`), and edge states (`choose-module`, `stale`, `conflict`, `no-candidate`).
  - Verify: `npm --prefix web run typecheck`
  - Files: `web/src/components/layout/app-shell.tsx`, `web/src/components/views/methodologist-overview.tsx`, `web/src/components/views/curriculum-edit-view.tsx`

- [x] **Task 3: Instructor Stand workspace, Analyst links & unified App router**
  - Acceptance: `InstructorStandView` with teal header, single unified checklist (no duplicate steps), student-only print/copy/download, isolated toggleable `Ключ преподавателя`, clean unmount timer cleanup; `DemandView` ↔ `SourcesView` link; `App.tsx` wired to real `loadSnapshot` and 3-role routing.
  - Verify: `npm --prefix web run typecheck`
  - Files: `web/src/components/views/instructor-stand-view.tsx`, `web/src/components/views/demand-view.tsx`, `web/src/components/views/sources-view.tsx`, `web/src/App.tsx`

- [x] **Task 4: Align UI tests with 3-role navigation & full automated verification**
  - Acceptance: All 14 test files pass (`INT-01`–`INT-22` intact), `typecheck`, `vite build`, `node web/build-offline.mjs`, and root analytics tests pass with 0 errors.
  - Verify: `npm --prefix web run typecheck`, `npm --prefix web test -- --run`, `npm --prefix web run build`, `node web/build-offline.mjs`
  - Files: `web/src/__tests__/app.test.tsx`, `web/src/__tests__/integration.test.tsx`, `web/src/__tests__/accessibility.test.tsx`, `web/src/__tests__/overview-analysis.test.tsx`

- [x] **Task 5: Live browser verification (1440px Light/Dark & 390px Mobile)**
  - Acceptance: All 3 roles and 5 views verified in browser with 0 console errors, 0 horizontal overflow, clean dark theme contrast, and clean mobile stacking.
  - Verify: Start preview server and inspect screenshots via browser subagent and `read_file`.
