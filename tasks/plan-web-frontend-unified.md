# Technical Plan: Talap Unified Role-Based Teal Frontend

**Spec:** [SPEC-web-frontend-unified.md](../spec/SPEC-web-frontend-unified.md)  
**Branch:** `feat/unified-frontend`

## Architecture & Component Map

1. **Data & Analytics Layer (unchanged source of truth):**
   - `web/prepare-snapshot.mjs`, `web/src/lib/analysis-index.ts`, `web/src/lib/demand.ts`, `web/src/lib/materials.ts`, `web/src/lib/quote.ts`, `web/src/lib/snapshot-adapter.ts`, `web/src/lib/validate-snapshot.ts`, `web/src/lib/snapshot-key.ts`.
   - Zero regression to verified 21 publications / 13 organizations / 40 skills / 3 modules / 3 reviews / Route A (`adjust/instrument`) / Route B (`diagnose/plc`).

2. **Visual System & Localization (`styles/index.css`, `types/talap.ts`, `i18n/ru.ts`, `i18n/kk.ts`, `ui/primitives.tsx`):**
   - Light theme: Alizhan's Deep Teal (`#0D7A72`), soft mist canvas (`#F3F6F6`), mint tint (`#E6F4F1`), dark ink (`#111827`).
   - Dark theme: Rebuilt dark graphite-teal (`#0D1212` canvas, `#141C1C` cards, `#1B2626` subtle, `#263535` borders, `#0F766E` / `#14B8A6` accent with ≥ 4.5:1 text contrast).
   - Add `UserRole` (`'methodologist' | 'instructor' | 'analyst'`) and unified `NavTab` (`'gaps' | 'curriculum-edit' | 'stand-tasks' | 'demand' | 'sources'`).
   - Add `roles` section identically to `ru.ts` and `kk.ts` (keeping zero hardcoded numbers to satisfy `accessibility.test.tsx`).

3. **Role-Based Shell (`layout/app-shell.tsx`, `App.tsx`):**
   - Floating sticky pill header: Logo + publication/upload badge left, 3-role segmented switcher (`Методист` · `Преподаватель` · `Аналитик`) center, `Загрузить JSON` + `RU/KZ` + Theme toggle right.
   - Limited mode (`skill-evidence.json` without full analysis pack): locks to `Аналитик → Источники` and hides Methodologist/Instructor roles cleanly (`INT-19`).
   - `Сведения о данных` `<details>` rendered only in `sources` view.

4. **Role Views:**
   - **Methodologist (`methodologist-overview.tsx` + `curriculum-edit-view.tsx`):**
     - `MethodologistOverview`: Left circular gauge (`2 / 40` honest fraction, zero synthetic `31%`/`50%`) + 4 status tiles (`Покрыто / Частично / Пробел / На проверке`); Top-right Deep Teal `Модули учебной программы` panel with 3 honest module cards (`Покрыто X / 40`, `Y пробелов`) + `Правка модуля →`; Bottom-middle `Главный пробел` (`Регулировка приборов`, quote, skipped №1 note, `Открыть правку модуля →` & `Открыть задание →`); Bottom-right mint `Сценарий защиты · ПЛК` card (`0 прямых нанимателей`, dynamic status, `Сценарий защиты · ПЛК →`, `Проверить в аналитике →`); Quiet bottom transparency footer (`INT-02`).
     - `CurriculumEditView`: Route switcher (`Приоритет анализа` / `Сценарий защиты · ПЛК` / `Выбор методиста`), export `Отчёт методисту`, honest counts/caveats/skipped-rank/choose-module/stale/conflict states, side-by-side `Было в модуле → Предлагаемое дополнение`, verified quotes (`SourceButton`) + separated mentor reviews, AND clean expandable/inline **Full Module Matrix (`M1–M3`, `120 + 3 = 123`)** preserving `INT-08`–`INT-10`.
   - **Instructor (`instructor-stand-view.tsx`):**
     - Left column: Task selector (`Приоритет анализа` / `Сценарий защиты · ПЛК` / `Выбор методиста`), equipment chips, pass rubric, `Печать карточки` / `Копировать Markdown` / `Скачать .md` (student-only handout via `materials.ts` `handout()`).
     - Right column: Deep Teal header with two crisp white cards (`Вводная ситуация` & `Ожидаемый результат`), **one unified numbered interactive checklist** (zero duplicated steps, resets on task/variant switch), and separate toggleable **`Ключ преподавателя`** (`INT-15` print & clipboard isolation via `.talap-handout` portal).
   - **Analyst (`demand-view.tsx`, `skill-detail-panel.tsx`, `sources-view.tsx`):**
     - Keep all real 40-skill demand logic, bilingual search, quiet filters, `SourceDialog` UTF-16 highlighting, plus clean top navigation link between `Спрос` and `Источники (24)`.

5. **Verification Checkpoints:**
   - Update navigation selectors in `app.test.tsx`, `integration.test.tsx`, `accessibility.test.tsx`, `overview-analysis.test.tsx` to match the 3-role navigation while preserving 100% of data/security/a11y/print assertions (`INT-01`–`INT-22`).
   - Run `typecheck`, `vitest`, `vite build`, `build-offline.mjs`, root analytics tests, and live browser audit (1440px Light/Dark + 390px Mobile).
