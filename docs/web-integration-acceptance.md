# Talap · Протокол приёмки интеграции веб-интерфейса

**17 декабря 2026 года** · [Спецификация INT-01–INT-22](../spec/SPEC-web-frontend-integration.md) · [Технический план](../tasks/plan-web-frontend-integration.md) · [Задачи W01–W15](../tasks/todo-web-frontend-integration.md)

## Редакция данных и сборка

- **Профиль:** Атырауская область, нефтегазовая промышленность, 07140100, 4S07140102, срез `2026-12-17`.
- **Контейнер:** `talap-web-1` ([web/prepare-snapshot.mjs](../web/prepare-snapshot.mjs)).
- **Ключи редакции:**
  - `analysisKey`: `6996989e22ef4238f6f7f064201055da4c39a22b07d04b30888bd4c92fed05a8`
  - `factsKey`: `f59d7e9379699fe7ff7e4e00fcbcdbeb0da75fdb5194b2aa9d513f0aa56ae84a`
  - `demandKey`: `1bd019ad16f0175bbaccac8e64e1d69a0fd3a740fd321b022a3cc6934ba65414`
  - `curriculumKey`: `5454c5b9daf003d12f26ca75645f2a89b89ec26d854577996596bb3e83123db0`
  - `resultKey`: `f7b1927588205ee92a8b15585b26d879ef119336abd5d705733dca3b469497c2`
  - `recommendationKey`: `3ec7591e692901135aced4f28c9d35e66507730f89822593a4b7a2e882bf36f7`
  - `snapshotKey`: `960a2f643319c87c4c505173f2c8394348807f7adaa5e3803e6193b6cef54391`
- **Автономный выпуск:** `output/skill-evidence/talap.html` (`2 642 577` байт, SHA-256 `1ec2b2b2de3117c285180981cd828741db711ef339ba23aeb110861da8cf02ba`).
- **Неизменность поставщиков:** `skill-evidence.json`, `output/analysis.json`, `output/employer-demand/report.json`, `output/curriculum-match/report.json`, `output/recommendation/report.json` не изменялись при подготовке и сборках.

## Выполненные команды проверки

```powershell
node --test web/test/prepare-snapshot.check.mjs web/test/offline-build.check.mjs
npm --prefix web run typecheck
npm --prefix web test
npm --prefix web run build
node web/build-offline.mjs
node --test "test/*.test.mjs" "test/skill-evidence/*.test.mjs" "test/employer-demand/*.test.mjs" "test/curriculum-match/*.test.mjs" "test/recommendation/*.test.mjs"
```

- `prepare-snapshot.check.mjs` + `offline-build.check.mjs`: **3/3** прошли.
- `npm --prefix web run typecheck`: без ошибок.
- `npm --prefix web test` (Vitest + jsdom): **14 файлов, 34/34 теста** прошли.
- `npm --prefix web run build` и `node web/build-offline.mjs`: завершились с кодом 0.
- Регрессия аналитики Node.js: **80/80** тестов прошли.
- Живая браузерная проверка (`vite preview`, `http://localhost:4173/`, 1440×900 и 390×844): 0 ошибок консоли, 17 локальных запросов, 0 внешних запросов.

## Два маршрута показа

1. **Маршрут А (автоматический приоритет):** Обзор → `Регулировка приборов` (место 2, `adjust/instrument`, 1 архивный прямой наниматель, 0 активных; пропуск места 1 `Проверка средств автоматики`) → `Открыть цитаты` → `vac-004` («Корректировка показаний приборов в рабочих условиях») → `Открыть задание` → `module-1` / `outcome-1` + задание студенту («повторить измерения в трёх точках», допуск `0,1` виден студенту, поправка `−0,4` скрыта до нажатия `Ключ преподавателя`).
2. **Маршрут Б (сценарий защиты · ПЛК):** Обзор → `Сценарий защиты · ПЛК` → `diagnose/plc` → две архивные цитаты (`vac-001` iQ-SOLUTIONS с неподтверждённой ролью и `vac-002` Bolashak как кадровое агентство), **0 подтверждённых прямых нанимателей**, предупреждение «Нужно два подтверждённых нанимателя» → `outcome-2` и задание на стенде с отдельным ключом вариантов.

## Результаты по критериям INT-01–INT-22

| Критерий | Способ проверки | Наблюдаемый результат | Ограничение |
|---|---|---|---|
| INT-01 | `analysis.test.tsx`, `prepare-snapshot.check.mjs`, браузер | Единая редакция `talap-web-1`, профиль `07140100`, 21 публикация, 3 модуля, 3 отзыва | Проверка локального HTML с диска описана в INT-21 |
| INT-02 | `overview-analysis.test.tsx`, `integration.test.tsx`, браузер | Разделены весь корпус (21, 5/15/1, 13 орг., 5 прямых), принятые действия (40, 9 орг., 4 прямых, 0 активных) и программа (123 пары) | — |
| INT-03 | `source-dialog.test.tsx`, `accessibility.test.tsx`, браузер | Подсветка UTF-16 в `vac-004`, закрытие по Escape с возвратом фокуса на кнопку | — |
| INT-04 | `integration.test.tsx`, браузер (`troubleshoot`) | Поиск «диагностика» и «troubleshoot» находит `diagnose/plc` (№20), упоминания отдельно | — |
| INT-05 | `curriculum-view.test.tsx`, `integration.test.tsx` | `explain/plc` исключён из 40 строк спроса и показан в педагогическом разборе | — |
| INT-06 | `demand.test.ts`, `integration.test.tsx` | `diagnose/plc-logic` виден без ранга (`—`), копии и агентства не завышают прямых | — |
| INT-07 | `source-dialog.test.tsx`, `integration.test.tsx` | Пересечение фильтров, «В фильтре», пустое состояние со сбросом, ранг и приоритет стабильны | — |
| INT-08 | `curriculum-view.test.tsx`, браузер | 2 покрытых, 0 частичных, 33 пробела, 5 на сверке из 40; 120 рыночных + 3 педагогические пары = 123; без 100/50/0 | — |
| INT-09 | `curriculum-view.test.tsx`, `app.test.tsx` | Статусы программы, модуля и пар разделены, видны основания и критерии | — |
| INT-10 | `integration.test.tsx` | На контролируемом наборе `choose-module` показаны оба варианта (`module-1` и `module-2`) без автовыбора | Смоделировано на копии снимка |
| INT-11 | `overview-analysis.test.tsx`, `integration.test.tsx`, браузер | Пропуск №1 (`verify/automation`), переход к №2 (`adjust/instrument`), 1 архивный наниматель, 0 активных | — |
| INT-12 | `app.test.tsx`, `integration.test.tsx`, браузер | Исходный `outcome-1` сохранён, дополнение в 3 точках и учебный допуск `0,1` отделены | — |
| INT-13 | `materials.test.ts`, `integration.test.tsx` | Чужая карточка не подставляется; для `no-candidate` нет фиктивного лидера | Смоделировано на копии снимка |
| INT-14 | `integration.test.tsx` | На контролируемом наборе видны автор/дата/причина, состояния `stale` и конфликт без подмены приоритета | Смоделировано на копии снимка |
| INT-15 | `app.test.tsx`, `materials.test.ts`, браузер | В студенческом материале, буфере обмена и `.talap-handout` нет `−0,4`; ключ открывается отдельно; выгрузка методиста полная | Предпросмотр печати в живом диалоге браузера не открывался, проверена DOM-изоляция `.talap-handout` и `@media print` |
| INT-16 | `overview-analysis.test.tsx`, `app.test.tsx`, браузер | Маршрут ПЛК показывает 2 архивные публикации (`vac-001`, `vac-002`), 0 прямых нанимателей и предупреждение | На текущем срезе подтверждений прямых нанимателей ПЛК недостаточно |
| INT-17 | `app.test.tsx`, `materials.test.ts` | Переключение задания и ключа ПЛК, два наблюдения, исправный канал, изоляция ответа от `.talap-handout` | — |
| INT-18 | `integration.test.tsx` | Проверены пороги `historical`, `active` и `absent` без влияния на автоматический выбор | Смоделировано на копиях снимка |
| INT-19 | `app.test.tsx`, `accessibility.test.tsx` | Загрузка второй редакции и `talap-evidence-1`, очистка старого выбора/отметок, возврат сбросом | В живом браузере не выполнялся интерактивный выбор файла через ОС |
| INT-20 | `validate-snapshot.test.ts`, `analysis.test.tsx`, `app.test.tsx` | Отклонение битого JSON, несовместимых версий, изменённых цитат и битых ID; восстановление при ошибке старта | — |
| INT-21 | `offline-build.check.mjs`, `analysis.test.tsx`, `integration.test.tsx`, браузер (`localhost:4173`) | Встроен один JSON, `connect-src 'none'`, экранирование `</script`, `javascript:` URL не становятся ссылками, в браузере 0 внешних запросов | **Открыто:** прямое открытие `output/skill-evidence/talap.html` по схеме `file://` заблокировано политикой браузера инструмента (`ERR_DISALLOWED_URL`). Нужна ручная проверка двойным кликом в обычном браузере |
| INT-22 | `accessibility.test.tsx`, `app.test.tsx`, браузер | Полные словари RU/KZ без зашитых чисел демо, сохранение оригиналов и темы/языка при смене набора, 0 горизонтального переполнения на 390 и 1440 px | — |

## Инструкция запуска

```powershell
# Обычный режим разработки (автоматически готовит web/.generated/talap-snapshot.json)
npm --prefix web run dev

# Проверка типов, тестов и обычной сборки
npm --prefix web run typecheck
npm --prefix web test
npm --prefix web run build

# Пересборка автономного HTML без обновления отчётов аналитики
node web/build-offline.mjs
```

Откройте `output/skill-evidence/talap.html` двойным кликом в локальном браузере для окончательной ручной проверки открытия по `file://` (INT-21).
