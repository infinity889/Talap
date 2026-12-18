# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** College curriculum methodologists in Kazakhstan (starting with Atyrau region, oil & gas automation specialty `07140100`, qualification `4S07140102` Technician-Electromechanic) deciding what specific practical skill to add to a college module based on regional employer demand.
- **Secondary:** Hackathon jury members and institutional reviewers auditing traceability from every recommendation back to verbatim vacancy quotes, deduplicated employer counts, and curriculum gaps.

## Product Purpose

Talap ("Навыки для колледжей") turns messy regional job postings and mentor reviews into one auditable curriculum update: what exact practical action employers ask for, how many distinct direct employers confirmed it, where the current college program falls short, and a ready-to-print student lab assessment (with a separate teacher answer key).

Success means a methodologist understands the primary recommendation, its evidence strength, and the next action within 5 seconds of opening the app—without wading through visual noise or technical pipeline internals.

## Positioning

Unlike generic skill-cloud dashboards or AI-generated course syllabi, Talap enforces strict evidentiary honesty: it separates verified practical actions from vague technology mentions, separates direct employers from staffing agencies and archival postings, never mixes example mentor reviews into market employer counts, and traces every claim to exact UTF-16 quotes in local offline snapshots.

## Operating Context

- Runs 100% offline in the browser (static SPA + single-file offline HTML bundle, zero runtime network requests).
- Used both at a desk for curriculum review and projected live on screen during jury defense.
- Outputs printable student handouts (strictly excluding teacher answer keys) and Markdown reports for methodologists.

## Capabilities and Constraints

- **5 core views:** `Обзор` (Overview), `Спрос` (Employer Demand), `Программа` (Curriculum Match), `Рекомендация и стенд` (Recommendation & Lab Task), `Источники` (Sources & Audit).
- **2 mandatory routes:** Route A (automatic data-backed priority: `Регулировка приборов`, rank 2, archival direct employer, explaining skipped rank 1) and Route B (separate defense scenario: `Диагностика ПЛК`, explicitly displaying evidence insufficiency when fewer than 2 verified direct employers exist).
- **Bilingual RU / KZ UI:** all interface chrome switches cleanly between Russian and Kazakh; verbatim vacancy/review quotes are never machine-translated.
- **Local JSON import & reset:** accepts full Talap bundles or evidence-only `skill-evidence.json` (in an explicit limited mode) without breaking the current snapshot on invalid files.
- **Hard constraints:** preserve all 22 integration acceptance contracts (`INT-01`–`INT-22`), all existing analytical calculations, and zero external CDN/font/API calls.

## Brand Commitments

- Name: **Talap** — «Навыки для колледжей» / «Колледждерге арналған дағдылар».
- Logo asset: `web/src/assets/talap-logo.png`.
- Visual direction (user-pinned): **Warm Swiss Editorial** following strict **60–30–10** color discipline (warm paper ground, deep ink typography and hairline rules, single cobalt accent).

## Evidence on Hand

- Verified Atyrau region snapshot built into `web/.generated/talap-snapshot.json` (21 publications, 13 organizations, 40 market action skills, 3 example curriculum modules, 3 example mentor reviews).
- Existing specifications: `spec/SPEC-web-frontend.md`, `spec/SPEC-web-frontend-integration.md`, `spec/SPEC-web-frontend-ux-redesign.md`.

## Product Principles

1. **Clarity over cockpit density:** answer one clear question per screen; hide nothing essential, but never flatten primary conclusions and technical audit counts onto the same loud visual tier.
2. **Evidence before decoration:** every claim links directly to verbatim quotes and honest caveats (archived, agency, example).
3. **Editorial restraint:** use typography, whitespace, and hairline dividers instead of nested cards, pastel icon boxes, or badge soup.
4. **Role separation:** student handout, methodologist justification, and teacher answer key stay clearly separated on screen, in Markdown export, and in print.

## Accessibility & Inclusion

- WCAG 2.1 AA contrast (≥ 4.5:1 text, ≥ 3:1 UI boundaries), keyboard navigation with visible focus and dialog focus restoration, status never conveyed by color alone, light/dark themes, `@media (forced-colors: active)`, responsive from 390px to 1440px without horizontal overflow.
