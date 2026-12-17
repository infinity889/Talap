# Task List: Talap Web Frontend (`web-frontend`)

[Спецификация](../spec/SPEC-web-frontend.md) · [План](plan-web-frontend.md)

---

## Phase 1: Foundation

### Task 1: Инициализация изолированного проекта `web/`
**Description:** Создать минимальную рабочую конфигурацию React 19 + TypeScript 5 (`strict`) + Vite 6 + Tailwind CSS v4 + Radix UI + Lucide + Vitest в каталоге `web/` с собственным `web/.gitignore`, без затрагивания корня репозитория.

**Acceptance criteria:**
- [x] Установлены зависимости внутри `web/node_modules/`, создан `web/.gitignore` (`node_modules/`, `dist/`).
- [x] Настроены `web/tsconfig.json` (`strict: true`, `noUncheckedIndexedAccess: true`), `web/vite.config.ts` (Tailwind v4 + Vitest jsdom) и базовый `web/src/styles/index.css` с токенами светлой/тёмной темы и `@media print`.
- [x] Стартовая оболочка `web/index.html` не содержит внешних ссылок на CDN или шрифты.

**Verification:**
- [x] `npm --prefix web install` завершается с кодом `0`.
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` завершаются с кодом `0`.

**Dependencies:** None

**Files likely touched:**
- `web/.gitignore`
- `web/package.json`
- `web/tsconfig.json`
- `web/vite.config.ts`
- `web/index.html`
- `web/src/styles/index.css`

**Estimated scope:** Medium (6 конфиг-файлов каркаса)

---

### Task 2: Контрактные типы, демо-снимок Атырау и локализация `RU / KZ`
**Description:** Описать строгие TypeScript-типы (`talap.ts`), совместимые с `SPEC-skill-evidence.md`, подготовить локальный демо-снимок на основе реальных 20 вакансий, 12 организаций, 3 модулей и 3 отзывов из `data/atyrau/`, и создать полные словари UI `RU` и `KZ` с React-контекстом локализации.

**Acceptance criteria:**
- [x] Все 20 вакансий, 12 организаций, 3 модуля и 3 отзыва из `data/atyrau/` отражены дословно, без редактирования цитат; для `vac-001` и `vac-002` подтверждена диагностика ПЛК, для `vac-011`/`vac-013` — только упоминания ПЛК, для `vac-017` — диагностика цифровых позиционеров.
- [x] Словари `ru.ts` и `kk.ts` имеют одинаковый строгий TypeScript-тип ключей (отсутствие пропущенных переводов проверяется компилятором).
- [x] Тест `demo-snapshot.test.ts` проверяет 100% совпадение всех цитат по `[start, end]` и разрешимость всех `sourceId` и `employer_id`.

**Verification:**
- [x] `npm --prefix web test -- src/__tests__/demo-snapshot.test.ts` проходит с кодом `0`.
- [x] `npm --prefix web run typecheck` проходит с кодом `0`.

**Dependencies:** Task 1

**Files likely touched:**
- `web/src/types/talap.ts`
- `web/src/data/demo-snapshot.ts`
- `web/src/i18n/ru.ts`
- `web/src/i18n/kk.ts`
- `web/src/i18n/use-i18n.tsx`
- `web/src/__tests__/demo-snapshot.test.ts`

**Estimated scope:** Medium

---

### Task 3: Чистая доменная логика и юнит-тесты (`web/src/lib/`)
**Description:** Реализовать чистые, строго типизированные функции для UTF-16 подсветки цитат, фильтрации спроса и подсчёта уникальных `employer_id` (с исключением дублей, упоминаний и отзывов), валидации и адаптации внешнего `skill-evidence.json`, а также экспорта рекомендации в Markdown.

**Acceptance criteria:**
- [x] `splitQuoteSegments` корректно работает с кириллицей, латиницей, казахскими буквами (`Ә, Қ, Ө, Ұ, І`), переносами строк, символами вне BMP и отклоняет неверные границы/подменённую цитату.
- [x] `computeSkillDemand` строго разделяет `action` vs `mention`, фильтрует по `status` и `publisherRole`, и гарантирует `0` вклада от отзывов наставников в число работодателей.
- [x] `parseUploadedSnapshot` принимает валидный JSON-снимок и возвращает понятную типизированную ошибку на битый JSON или неверную схему без исключений.

**Verification:**
- [x] `npm --prefix web test` проходит на `quote.test.ts`, `demand.test.ts`, `snapshot-adapter.test.ts`, `demo-snapshot.test.ts`.
- [x] `npm --prefix web run typecheck` проходит с кодом `0`.

**Dependencies:** Task 2

**Files likely touched:**
- `web/src/lib/cn.ts`
- `web/src/lib/quote.ts`
- `web/src/lib/demand.ts`
- `web/src/lib/snapshot-adapter.ts`
- `web/src/lib/export-markdown.ts`
- `web/src/__tests__/quote.test.ts`
- `web/src/__tests__/demand.test.ts`
- `web/src/__tests__/snapshot-adapter.test.ts`

**Estimated scope:** Medium

---

## Checkpoint 1: Foundation
- [x] `npm --prefix web run typecheck` — код `0`
- [x] `npm --prefix web test` — все юнит-тесты зелёные
- [x] `npm --prefix web run build` — сборка проходит чисто

---

## Phase 2: Core UI & Feature Slices

### Task 4: UI-примитивы на Radix, каркас приложения (`AppShell`), тема и язык
**Description:** Создать переиспользуемые доступные UI-примитивы в стиле `shadcn/ui` (`Button`, `Badge`, `Card`, `Dialog`, `Input`, `Switch`, `Tooltip`), общие доменные компоненты (`QuoteHighlight`, `OriginBadges`, `EmptyState`), корневой `AppShell` с 5-шаговой навигацией, переключателем `RU / KZ` и светлой/тёмной темой (`localStorage`).

**Acceptance criteria:**
- [x] Навигация по 5 разделам адаптивна (боковая панель на десктопе, компактный верхний/мобильный бар на узких экранах).
- [x] Тема переключается мгновенно и сохраняется в `localStorage`; язык `RU ↔ KZ` переключает все UI-подписи.
- [x] `QuoteHighlight` рендерит текст строго через React text nodes и `<mark>` без `dangerouslySetInnerHTML`.

**Verification:**
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` проходят с кодом `0`.

**Dependencies:** Task 3

**Files likely touched:**
- `web/src/components/ui/primitives.tsx`
- `web/src/components/ui/dialog.tsx`
- `web/src/components/shared/quote-highlight.tsx`
- `web/src/components/shared/origin-badges.tsx`
- `web/src/components/layout/app-shell.tsx`
- `web/src/App.tsx`
- `web/src/main.tsx`

**Estimated scope:** Medium

---

### Task 5: Экран «Обзор» (`OverviewView`)
**Description:** Реализовать стартовый обзорный экран: паспорт выборки (Атырау, `07140100` / `4S07140102`), KPI-карточки (публикации, уникальные вакансии, уникальные организации, учебные модули, отдельно учебные отзывы), карточку приоритетного пробела и интерактивную схему пайплайна с переходами к шагам.

**Acceptance criteria:**
- [x] Все счётчики вычисляются динамически из текущего снимка (без зашитых цифр).
- [x] Явно показана методологическая пометка: отзывы и модули — учебные примеры, не влияют на рыночную статистику; указана доля архивных публикаций.
- [x] Клик по приоритетному навыку или этапам пайплайна переводит пользователя в соответствующий раздел с выбранным контекстом.

**Verification:**
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` проходят с кодом `0`.

**Dependencies:** Task 4

**Files likely touched:**
- `web/src/components/views/overview-view.tsx`
- `web/src/App.tsx`

**Estimated scope:** Small

---

### Task 6: Экран «Спрос» (`DemandView`) и доказательная панель навыка (`SkillDetailPanel`)
**Description:** Реализовать таблицу/список навыков с поиском, фильтрами (`status`, `publisherRole`, `coverage`), переключателем «Подтверждённые действия / Упоминания технологий» и детальной доказательной панелью любого выбранного навыка (цитаты с UTF-16 подсветкой, ссылки, честный статус/роль, отдельно отзывы наставников, блок «Почему похожие упоминания не засчитаны»).

**Acceptance criteria:**
- [x] Переключение фильтров и режима «Действия / Упоминания» мгновенно пересчитывает таблицу и счётчики; при 0 результатах отображается пустое состояние с кнопкой сброса.
- [x] Выбор «Диагностика промышленных контроллеров (ПЛК)» показывает 2 разных `employer_id` (`vac-001`, `vac-002`) с честными бейджами `архив` и `кадровое агентство`, отдельно отзыв `review-2` и блок исключённых `vac-011`, `vac-013`, `vac-017`.
- [x] Выбор любого другого навыка динамически перестраивает доказательную панель.

**Verification:**
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` проходят с кодом `0`.

**Dependencies:** Task 4

**Files likely touched:**
- `web/src/components/views/demand-view.tsx`
- `web/src/components/views/skill-detail-panel.tsx`
- `web/src/App.tsx`

**Estimated scope:** Medium

---

## Checkpoint 2: Core Analytics
- [x] `npm --prefix web run typecheck` — код `0`
- [x] `npm --prefix web test` — зелёные
- [x] `npm --prefix web run build` — сборка чистая
- [x] Поток `Обзор → Спрос → доказательства навыка` работает

---

## Phase 3: Curriculum, Recommendations, Sources & QA

### Task 7: Экран «Программа» (`CurriculumView`)
**Description:** Реализовать сопоставление навыков рынка с 3 учебными модулями: карточки модулей с пометкой `Учебный пример`, текущие результаты обучения (действие, объект, критерий), визуальная матрица покрытия (`Покрыто` / `Частично` / `Пробел`) и прямой переход к обновлению модуля.

**Acceptance criteria:**
- [x] Отображаются все учебные модули из текущего снимка с их результатами обучения и пометкой `Учебный пример`.
- [x] Для каждого модуля ясно видны покрытые навыки и пробелы (например, для `module-2` — сопоставление входов покрыто, диагностика ПЛК — пробел).
- [x] Кнопка перехода открывает экран рекомендации с выбранным модулем/навыком.

**Verification:**
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` проходят с кодом `0`.

**Dependencies:** Task 4

**Files likely touched:**
- `web/src/components/views/curriculum-view.tsx`
- `web/src/App.tsx`

**Estimated scope:** Small

---

### Task 8: Экран «Рекомендация и стенд» (`RecommendationView`)
**Description:** Реализовать экран рекомендации для методиста: выбор любого навыка с пробелом, целевой модуль, наглядный блок «Было → Предлагаемое дополнение», карточка проверочного задания на учебном стенде с интерактивным чек-листом критериев, доказательные цитаты + отдельный отзыв, экспорт/копирование Markdown и печать.

**Acceptance criteria:**
- [x] Работает переключение между всеми навыками, имеющими рекомендации (без зашитого единственного победителя).
- [x] Методист может отмечать критерии чек-листа, копировать рекомендацию в буфер обмена, скачивать `.md` и запускать печать (`window.print()`) с чистым print-layout.
- [x] Доказательные цитаты работодателей и учебный отзыв наставника визуально разделены.

**Verification:**
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` проходят с кодом `0`.

**Dependencies:** Task 4, Task 3

**Files likely touched:**
- `web/src/components/views/recommendation-view.tsx`
- `web/src/App.tsx`

**Estimated scope:** Small

---

### Task 9: Экран «Источники» (`SourcesView`) и диалог загрузки JSON (`SnapshotUploadDialog`)
**Description:** Реализовать полный реестр всех публикаций и отзывов с фильтрацией и детальным просмотром записи в `Radix Dialog` (оригинальный текст, UTF-16 подсветка цитат, принятые/отклонённые кандидаты, внешняя ссылка), а также браузерный диалог загрузки локального `skill-evidence.json` (File API + drag-and-drop) с возвратом к демо-снимку.

**Acceptance criteria:**
- [x] В `SourcesView` доступны все 20 вакансий и 3 отзыва с фильтрами по типу, статусу и роли, и просмотром каждой записи в доступном `Radix Dialog` (`Escape` закрывает).
- [x] Загрузка валидного JSON-снимка переключает весь интерфейс на новые данные с обновлением бейджа источника и кнопкой «Вернуться к демо-снимку».
- [x] Загрузка битого или несовместимого JSON показывает понятную ошибку внутри диалога и не ломает текущее состояние.

**Verification:**
- [x] `npm --prefix web run typecheck` и `npm --prefix web run build` проходят с кодом `0`.

**Dependencies:** Task 4, Task 3

**Files likely touched:**
- `web/src/components/views/sources-view.tsx`
- `web/src/components/layout/snapshot-upload-dialog.tsx`
- `web/src/App.tsx`

**Estimated scope:** Medium

---

### Task 10: Интеграционные тесты, браузерная проверка и финальная приёмка (`UI-01`–`UI-12`)
**Description:** Написать интеграционные UI-тесты (`app.test.tsx`), проверить готовое приложение в реальном браузере (десктоп `1440×900` и мобильный `390×844`, консоль, Network = 0 внешних запросов, клавиатурная доступность, тема и `RU/KZ`), и убедиться, что корневые тесты и файлы Codex не затронуты.

**Acceptance criteria:**
- [x] `app.test.tsx` покрывает сквозной сценарий методиста, переключение `RU ↔ KZ` (без перевода цитат), смену темы, фильтрацию, загрузку JSON и защиту от XSS (`<img src=x onerror=alert(1)>`).
- [x] В браузере подтверждены: `0` ошибок в консоли, `0` внешних сетевых запросов, отсутствие горизонтального скролла на `1440px` и `390px`.
- [x] Пройдены `npm --prefix web run typecheck`, `npm --prefix web test`, `npm --prefix web run build` и корневой `node --test test/*.test.mjs`.

**Verification:**
- [x] `npm --prefix web run typecheck` — код `0`.
- [x] `npm --prefix web test` — код `0`.
- [x] `npm --prefix web run build` — код `0`.
- [x] `node --test test/*.test.mjs` — код `0`.
- [x] Живая проверка в браузере (скриншоты и проверка консоли/сети).

**Dependencies:** Tasks 5, 6, 7, 8, 9

**Files likely touched:**
- `web/src/__tests__/app.test.tsx`

**Estimated scope:** Small

---

## Checkpoint 3: Complete
- [x] Все критерии `UI-01`–`UI-12` подтверждены
- [x] `git status` подтверждает, что файлы Codex, `src/`, `data/` и корневой `.gitignore` не тронуты
- [x] Готово к демонстрации и ревью
