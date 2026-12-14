# Changelog

## 0.1.0 - Phase 1 MVP (2026-12-14)
- Single static file `index.html` (built from `index.template.html` + embedded Prompt font via `tools/build.mjs`). No backend, no network calls.
- P0-1 Import: local .xlsx reader (zip + DecompressionStream, no library), validation, preview, draft -> confirmed (FR-01..04).
- P0-2 Executive overview for all brands (budget / actual / variance / %).
- P0-3 Branch list + category drill-down, status colours at 90% / 100% (BR-01, thresholds in `CONFIG`).
- Role switcher (Executive / Accounting, view only, not security), Thai/English toggle, JSON export/import backup.
- Data access isolated in the `Store` module; enums defined once at the top of the script.
- Data model: PRD section 11 unchanged. Implementation notes (no contract change):
  - Draft rows are kept in `draft_payloads[batch_id]` (outside the contract entities) until confirmed; `capex_line` only ever holds confirmed data.
  - `health_status` = `null` is used for budget = 0 and actual = 0 (displayed as "-", BR-03).
- Tests: `node tests/run.mjs` (Playwright, 47 checks over US-01..03 and BR-01..BR-10).

## 0.1.1
- Demo mode: open `index.html?demo` to auto-load FAKE sample data when the browser store is empty.

## 0.2.0 - Charts (requested by user, not in PRD v0.1 scope)
- Overview: budget vs actual by brand, share of actual spend by brand, budget-usage ranking per branch (all brands, brand filter chips, top 10 / show all). Cross-brand level uses branch totals only (BR-09).
- Brand page: usage % by branch and budget vs actual by branch. Branch page: budget vs actual by category.
- Pure HTML/CSS charts (no library, no network); every bar also prints its value and a status badge (NFR-07). 90% / 100% marker lines come from `CONFIG`.
- No data-model change. PRD should get a US/FR for charts (suggest FR-12) when Phase 2 is planned.
