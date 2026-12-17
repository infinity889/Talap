# Implementation Plan: Talap Web Frontend (`web-frontend`)

**Спецификация:** [SPEC-web-frontend.md](../spec/SPEC-web-frontend.md)  
**Список задач:** [todo-web-frontend.md](todo-web-frontend.md)  
**Границы:** Только фронтенд внутри `web/`. Файлы Codex (`tasks/plan.md`, `tasks/todo.md`, `src/skill-evidence/`, `data/skill-evidence/`, `scripts/`, `.agents/skills/lightning-ai/`), `src/source-data/` и `data/atyrau/` не затрагиваются.

---

## Overview

Строим изолированное React 19 + TypeScript + Vite 6 + Tailwind CSS v4 SPA-приложение в каталоге `web/` со своим `web/package.json` и `web/.gitignore`. Приложение полностью автономно (0 бэкенда, 0 внешних сетевых запросов), поддерживает светлую и тёмную тему, переключение языка интерфейса `RU ↔ KZ` (без перевода дословных цитат) и пошаговый сценарий методиста (`Обзор` → `Спрос` → `Программа` → `Рекомендация и стенд` → `Источники`) с возможностью импорта локального `skill-evidence.json` прямо в браузере.

---

## Architecture Decisions

1. **Изоляция фронтенда в `web/`:** отдельный `web/package.json`, `web/tsconfig.json`, `web/vite.config.ts` и `web/.gitignore` гарантируют нулевой конфликт с корневым Node.js-проектом и параллельной работой Codex.
2. **Строгое разделение чистой доменной логики (`web/src/lib/`) и React-слоя (`web/src/components/`):** UTF-16 подсветка цитат, фильтрация спроса, подсчёт уникальных `employer_id`, валидация/адаптация внешнего `skill-evidence.json` и экспорт Markdown тестируются напрямую в Vitest без привязки к DOM.
3. **Контрактная совместимость с `SPEC-skill-evidence.md`:** `SnapshotAdapter` принимает как полный bundle Talap (вакансии + свидетельства + модули + рекомендации), так и сырой экспорт `skill-evidence.json` (обогащая его локальными справочниками модулей/рекомендаций), не ломая текущий экран при невалидном файле.
4. **Безопасность и честность данных:** запрещён `dangerouslySetInnerHTML`; все цитаты рендерятся через разбиение на текстовые узлы + `<mark>`; отзывы наставников (`review` / `example`) структурно отделены от рыночного счётчика работодателей; статусы `archived` и роль `agency` всегда видны явно.
5. **Дизайн и доступность (WCAG AA):** Radix UI примитивы (Dialog, Tabs, Tooltip, Switch) в стиле `shadcn/ui`, системная типографика без Google Fonts, `@media print` для печати карточки проверочного задания на учебном стенде, `@media (prefers-reduced-motion: reduce)`. Перед реализацией UI-слоя применяем проверки `modern-web-guidance` и `frontend-ui-engineering`.

---

## Dependency Graph

```text
Task 1 (Scaffold: Vite + React 19 + TS + Tailwind v4 + Vitest)
   │
   ├── Task 2 (Types + Demo Snapshot + i18n RU/KZ)
   │      │
   │      ├── Task 3 (Pure lib: quote, demand, snapshot-adapter, export-md + Unit Tests)
   │      │      │
   │      │      ├── Task 4 (UI Primitives + AppShell + Theme + Language)
   │      │      │      │
   │      │      │      ├── Task 5 (OverviewView)
   │      │      │      ├── Task 6 (DemandView + SkillDetailPanel)
   │      │      │      ├── Task 7 (CurriculumView)
   │      │      │      ├── Task 8 (RecommendationView + Print/Export)
   │      │      │      └── Task 9 (SourcesView + SnapshotUploadDialog)
   │      │      │             │
   │      │      │             └── Task 10 (Integration Tests + Browser QA UI-01..UI-12)
```

---

## Phases & Checkpoints

### Phase 1: Foundation
- [x] **Task 1:** Инициализация изолированного проекта `web/` (Vite 6, React 19, TypeScript 5 strict, Tailwind v4, Radix UI, Lucide, Vitest)
- [x] **Task 2:** Контрактные типы (`talap.ts`), демо-снимок на реальных данных Атырау (`demo-snapshot.ts`) и локализация `RU / KZ`
- [x] **Task 3:** Чистая доменная логика (`quote.ts`, `demand.ts`, `snapshot-adapter.ts`, `export-markdown.ts`) + юнит-тесты

### Checkpoint 1: Foundation
- [x] `npm --prefix web run typecheck` завершается с кодом `0`
- [x] `npm --prefix web test` проходит на всех юнит-тестах (`demo-snapshot`, `quote`, `demand`, `snapshot-adapter`)
- [x] `npm --prefix web run build` собирает статику без ошибок

### Phase 2: Core UI & Feature Slices
- [x] **Task 4:** UI-примитивы в стиле `shadcn/ui` на Radix, `AppShell` (навигация, светлая/тёмная тема, `RU/KZ`), общие компоненты бейджей и UTF-16 подсветки цитат
- [x] **Task 5:** Экран `Обзор` (`OverviewView`) — паспорт выборки, KPI, главный пробел, схема пайплайна
- [x] **Task 6:** Экран `Спрос` (`DemandView`) + детальная доказательная панель (`SkillDetailPanel`) с цитатами, фильтрами, отзывами и блоком исключённых случаев

### Checkpoint 2: Core Analytics
- [x] Сценарий `Обзор → Спрос → доказательства по навыку` работает с реальными фильтрами, RU/KZ и темой
- [x] `typecheck`, `test` и `build` зелёные

### Phase 3: Curriculum, Recommendations, Sources & QA
- [x] **Task 7:** Экран `Программа` (`CurriculumView`) — 3 учебных модуля, результаты обучения, матрица покрытия/пробелов
- [x] **Task 8:** Экран `Рекомендация и стенд` (`RecommendationView`) — diff модуля, интерактивный чек-лист стенда, копирование/скачивание `.md` и печать
- [x] **Task 9:** Экран `Источники` (`SourcesView`) + модальный просмотр записи (`Radix Dialog`) + браузерный импорт `skill-evidence.json` (`SnapshotUploadDialog`)
- [x] **Task 10:** Интеграционные тесты (`app.test.tsx`), проверка в браузере на `1440×900` и `390×844` (0 ошибок консоли, 0 сетевых запросов) и финальная сверка `UI-01`–`UI-12`

### Checkpoint 3: Complete
- [x] Все критерии `UI-01`–`UI-12` из [SPEC-web-frontend.md](../spec/SPEC-web-frontend.md) подтверждены
- [x] Корневые тесты `node --test test/*.test.mjs` по-прежнему проходят без изменений

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Расхождение формата будущего `skill-evidence.json` от Codex с демо-снимком | Medium | `snapshot-adapter.ts` поддерживает гибкий разбор обоих форматов (полный bundle и массив свидетельств из `SPEC-skill-evidence.md`) с явной диагностикой отсутствующих полей. |
| Случайное включение внешних ресурсов (шрифтов/иконок) нарушит требование 0 сетевых запросов | High | Используем только локальный `lucide-react` и системный стек шрифтов; проверяем DevTools Network на финальной приёмке. |
| Случайное изменение файлов Codex в корне репозитория | High | Все изменения строго внутри `web/`, `spec/SPEC-web-frontend.md`, `tasks/*-web-frontend.md`; проверяем `git status` на каждом чекпойнте. |
| Неточность UTF-16 координат при подсветке цитат | Medium | Автотест `demo-snapshot.test.ts` проверяет точное равенство `text.slice(start, end) === quote` для каждой записи в демо-снимке. |

---

## Parallelization Opportunities

- После **Task 4** экраны **Task 5** (`OverviewView`), **Task 6** (`DemandView`), **Task 7** (`CurriculumView`), **Task 8** (`RecommendationView`) и **Task 9** (`SourcesView`) независимы друг от друга, так как опираются на единый контракт `TalapSnapshot` и общие UI-примитивы. При последовательной реализации сохраняем каждый шаг зелёным и проверяемым.
