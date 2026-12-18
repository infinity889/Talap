# Design System — Talap (Warm Swiss Editorial)

**Mode:** Operate  
**Direction:** User-pinned Warm Swiss Editorial following strict 60–30–10 color architecture.

## Color Architecture (60–30–10)

### Light Theme (Primary — Desk & Defense Projector)
- **60% Dominant Ground:**
  - Canvas (`--surface-canvas`): `#F8F6F1` (warm alabaster paper)
  - Primary Sheet (`--surface-card`): `#FFFFFF` (crisp paper sheet reserved for focal decision sheet and structured data tables)
- **30% Structural Support & Ink:**
  - Sidebar Rail (`--surface-sidebar`): `#EFECE4` (committed warm stone-linen rail)
  - Secondary Surface (`--surface-subtle`): `#EAE6DC`
  - Hairline Borders (`--border-subtle` / `--border-strong`): `#DDD8CC` / `#C4BEB0`
  - Primary Ink (`--text-primary`): `#171614` (contrast > 16:1 on paper)
  - Secondary Ink (`--text-secondary`): `#4B4842` (contrast > 7.5:1)
  - Muted Ink (`--text-muted`): `#625E56` (contrast > 5.4:1)
- **10% Accent & Semantic Signals:**
  - Primary Accent (`--accent` / `--accent-hover`): `#1D4ED8` / `#1E40AF` (used strictly for the primary CTA, active nav indicator, and keyboard focus)
  - Accent Tint (`--accent-soft`): `#EBF1FD`
  - Semantic Statuses (always paired with text labels):
    - Covered: `#157347` (dot/bar), `#E7F4ED` (bg), `#115C39` (text)
    - Partial: `#B45309` (dot/bar), `#FEF5E6` (bg), `#8A4207` (text)
    - Gap: `#B91C1C` (dot/bar), `#FDECEC` (bg), `#991B1B` (text)

### Dark Theme
- **60% Ground:** `#121315` canvas, `#181A1E` focal sheet
- **30% Support:** `#15171B` rail, `#22252B` subtle, `#2B2F37` / `#3E434E` borders, `#F3F1EC` / `#B8B4AA` / `#918D84` warm chalk inks
- **10% Accent:** `#2563EB` button fill (white text ≥ 5.1:1), `#60A5FA` text links

## Typography & Density
- **Primary Sans:** `Onest` (locally bundled via `@fontsource/onest`), fixed rem scale, balanced headings.
- **Data / Codes:** `IBM Plex Mono` (`tabular-nums`) strictly for numeric counts, ranks, dates, and codes—never as decorative costume.
- **Measure:** 65–72ch on prose; dense scannable rows on tables.

## Signature Move & Anti-Slop Rules
- **Signature Move:** Editorial Analytical Dossier — replace multi-card bento grids with one primary crisp white decision sheet on warm paper, followed by borderless hairline-divided analytical ledgers.
- **Banned habits (`craft-floor.md`):**
  - No eyebrow/kicker labels above headings.
  - No one-sided colored stripes (`border-l-4`) on rounded cards.
  - No nested bordered cards.
  - No equal 4-box icon+metric KPI card grids.
  - No decorative `backdrop-blur` glass chrome or hatched progress stripes.
  - No dark-mode cards inserted into a light screen.
