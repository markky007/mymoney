# Phase 1 — shared foundation

Implemented on current branch `main`; stopped before Batch 1. No page markup, API calls, routing, store behavior, data flow, financial logic, or test expectations changed.

## DESIGN.md diff

Added an approved foundation section with semantic light/dark colors, typography, spacing, radius, border/elevation, control-state and motion tokens. Retained the light palette, Noto Sans Thai, border-led surfaces, documented hierarchy and existing hero exceptions. Dark follows OS preference only. Added inverse/action/overlay/selection colors, native themed selects, contrast thresholds and Loading variants. Existing native dialog behavior remains unchanged.

## Changed source files

| File | Change |
|---|---|
| `DESIGN.md` | Approved token list and dark values, first change |
| `src/app/globals.css` | Tokenized existing values; automatic dark colors; shared surfaces, controls, navigation, focus/hover/active/disabled, feedback and skeleton styling |
| `src/app/layout.tsx` | Shared skeleton Suspense fallback; removed fixed light browser theme color |
| `src/components/finance-app.tsx` | Select existing shared Loading layout by current view only |
| `src/components/ui/controls.tsx` | Shared validation class, EmptyState icon/rhythm, layout-specific skeleton markup |

PageHeader, SectionHead, MetricCard, Toolbar, forms and dialogs receive global styles without new wrappers or page-level markup edits. MoneyInput/definition values/metrics use tabular numerals. Baseline screenshots were captured after value-preserving token conversion and before theme/state changes; the initial pre-existing Worker bundle was stale and was rebuilt first.

## Representative components

| Component | Before | After light | After dark | Difference |
|---|---|---|---|---|
| Toolbar | [image](before/toolbar-light.png) | [image](after/toolbar-light.png) | [image](after/toolbar-dark.png) | Consistent functional control boundaries and native themed selects |
| Modal | [image](before/modal-light.png) | [image](after/modal-light.png) | [image](after/modal-dark.png) | Lighter helper-text weight, clearer selection, shared boundaries and dark surfaces |
| EmptyState | [image](before/empty-light.png) | [image](after/empty-light.png) | [image](after/empty-dark.png) | Shared restrained icon and larger separation around feedback |

All before/after files are real Chromium renders of the compiled app with existing synthetic fixtures intercepted in-browser. No production financial records were read or written. These are foundation changes; structural page redesign is reserved for approved batches.

## Responsive verification

| Page | Light | Dark | Horizontal overflow |
|---|---|---|---|
| `/month` | [390](after/month-light-390.png), [768](after/month-light-768.png), [1280](after/month-light-1280.png) | [390](after/month-dark-390.png), [768](after/month-dark-768.png), [1280](after/month-dark-1280.png) | None in all 6 captures |
| `/transactions` | [390](after/transactions-light-390.png), [768](after/transactions-light-768.png), [1280](after/transactions-light-1280.png) | [390](after/transactions-dark-390.png), [768](after/transactions-dark-768.png), [1280](after/transactions-dark-1280.png) | None in all 6 captures |

[Measured widths](after/checks.json): document scrollWidth equals viewport width in all 12 cases. Shared skeletons also have no overflow at 390 in both themes. Keyboard focus: solid 3px outline/3px offset in both themes. Invalid money input retains aria-invalid and tabular-nums. Reduced motion produces 0s transitions. [State results](states.json); [light validation](after/validation-light.png), [dark validation](after/validation-dark.png), [month skeleton](after/loading-month-dark.png), [transaction skeleton](after/loading-transactions-dark.png).

## Contrast verification

90 rendered-token pairings checked, zero failures. Normal text/status/placeholder colors against canvas/surface/muted and semantic soft surfaces, primary and danger inverse text, selection text, functional boundaries and focus indicators. Normal text minimum 5.42:1 (AA threshold 4.5); functional boundary/focus minimum 3.11:1 (threshold 3). [All ratios](contrast.json).

Fixed: light-only theme, fixed light select arrow and browser-chrome color, low-contrast functional secondary-button/selected-segment boundaries, and dark-mode inverse button text. Decorative `--border` separators are intentionally below 3:1 and are not used to identify functional controls; exempt from non-text contrast. Disabled controls are also exempt. This is a targeted contrast check, not full WCAG certification.

## Required checks

| Check | Result |
|---|---|
| ESLint | Pass |
| TypeScript | Pass |
| Vitest | 49 passed across 8 files |
| D1 integration | 33 checks passed |
| Next/OpenNext Worker build | Pass |
| Existing browser suite | 4 passed, 5 failed; identical failures reproduced on unchanged starting commit |
| Existing Worker suite | 51 + 91 + 53 checks passed, then Phase 3 assertion failed; identical failure reproduced on unchanged starting commit |

## Existing failing gates / remaining gaps

- `iphone17.spec.ts:49`, `mvp.spec.ts:230`, `mvp.spec.ts:324`: selectors expect old `.metrics` / `.income-strip` monthly markup replaced by the pre-existing MonthHero.
- `phase2.spec.ts:49`: expects recurring-status wording absent from the pre-existing MonthHero.
- `phase3.spec.ts:10`: expects an old trends range heading.
- `scripts/test-phase3.mjs:101`: expects `1000-01`, while unchanged history rules clamp to `2026-12`.
- Baseline commit `c6b3715` was an untouched git archive in `/private/tmp`, built with isolated copied dependencies. [Baseline browser log](baseline-browser.log), [baseline Worker log](baseline-worker.log).
- The all-tests-pass acceptance gate remains unmet. No test expectations or business behavior were changed to force a pass. Test maintenance needs a separate scope decision.
- Page-specific hierarchy, hero exceptions, list density, dialog content and bespoke empty states remain for their batches. No Batch 1 work started.
- Skeletons reserve approximate layout space, not exact content-dependent height; no zero-layout-shift claim.

## Commits

- `5fb2c82` tokens and DESIGN.md
- `dc8e325` automatic dark theme
- `b348b87` shared controls and states
- `66abe01` feedback and skeletons
