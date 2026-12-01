# Batch 2 — transactions pilot for approval

Branch `feat/ui-premium`; baseline `897e330`. Pilot only. Settings categories and RecurringPanel list rollout remain gated on pattern approval. Recurring editor and Batch 3 not started. Nothing pushed.

## Five-line intent

1. Find the month and active filters first.
2. Scan each row by category, date/type, then amount.
3. Keep amounts right-aligned and tabular, with visible type labels.
4. Keep Add transaction primary; filters and row actions secondary.
5. Make controls comfortable at 390px and give loading, empty and error states clear structure.

## Before/after

| Block | Light | Dark |
|---|---|---|
| Shared select fix and mobile Toolbar | [comparison](comparison-toolbar-light.png) | [comparison](comparison-toolbar-dark.png) |
| List rows | [comparison](comparison-list-light.png) | [comparison](comparison-list-dark.png) |
| Layout-specific loading | [comparison](comparison-loading-light.png) | [comparison](comparison-loading-dark.png) |

| Width | Before light | After light | Before dark | After dark |
|---|---|---|---|---|
| 390 | [page](before/chromium-light-390.png) | [page](after/chromium-light-390.png) | [page](before/chromium-dark-390.png) | [page](after/chromium-dark-390.png) |
| 768 | [page](before/chromium-light-768.png) | [page](after/chromium-light-768.png) | [page](before/chromium-dark-768.png) | [page](after/chromium-dark-768.png) |
| 1280 | [page](before/chromium-light-1280.png) | [page](after/chromium-light-1280.png) | [page](before/chromium-dark-1280.png) | [page](after/chromium-dark-1280.png) |

Real compiled-app renders using unchanged synthetic display fixtures intercepted in-browser. Both themes at all requested widths, plus WebKit at 390. Before and after use the same data. Fixed shell overlays can appear at their capture position in long full-page/block images.

## Visible changes

- Shared select styling removes WebKit's native menulist sizing limitation using appearance:none and explicit existing control-height tokens. Native option selection behavior remains. The CSS chevron uses existing muted/spacing variables, not hardcoded colors or a new asset/wrapper.
- Existing Toolbar stacks filters at full width at 390, avoiding narrow category controls. Reset remains visible and secondary.
- Existing TransactionList uses the approved two-track pattern: category/amount, then date/type/actions. Notes sit below at full width, so long notes do not push dates/actions out of view. Per-row borders provide separators without new grouping or calculations.
- Dates use semantic time markup. Amounts remain right-aligned/tabular; Thai labels distinguish expense, income and saving beyond color. All actions remain visible without hover.
- Existing shared Loading mirrors filters, totals and representative rows. Shared EmptyState/Notice retain existing empty, filtered-empty and error recovery behavior.
- Existing dashboard recent entries consume the same TransactionList; they inherit the consistent full-width note treatment. No dashboard business logic or hero/budget markup changed.

## Touch targets at 390px

Measured in light and dark; values identical between themes.

| Control | Chromium | WebKit | Target |
|---|---:|---:|---:|
| Type select | 48px | 48px (before: 29px) | ≥44px |
| Category select | 48px | 48px (before: 29px) | ≥44px |
| Add transaction | 48px | 48px | ≥44px |
| Reset filters | 44px | 44px | ≥44px |
| Edit / Delete actions | 44px | 44px | ≥44px |
| Month input | 48px | 46px | ≥44px |
| Current month button | 46px | 46px | ≥44px |

No separate filter-toggle or icon-only row button is present on this pilot screen. Dropdown arrows belong to their select target. No per-page select height override was added. Other list surfaces will receive their rollout measurements after approval.

[Detailed measurements](after/checks.json) include every visible main-area input/select/button. No targets below 44px, horizontal overflow or clipped money values were found. Filter controls and row actions show solid 3px keyboard focus rings with 3px offset in both themes.

## States

- [Empty light](after/empty-light.png), [dark](after/empty-dark.png).
- [Filtered empty light](after/filtered-empty-light.png), [dark](after/filtered-empty-dark.png).
- [Error light](after/error-light.png), [dark](after/error-dark.png).
- [Loading light](after/loading-light.png), [dark](after/loading-dark.png).
- [Long names/notes/amount light](after/long-light.png), [dark](after/long-dark.png).
- [Keyboard focus light](after/focus-light.png), [dark](after/focus-dark.png).

## Required checks

| Check | Result |
|---|---|
| ESLint | Pass |
| TypeScript | Pass |
| Vitest | 49 passed across 8 files |
| D1 integration | 33 checks passed |
| Worker build | Pass; [log](build.log) |
| Playwright | 8 passed / 1 failed; [log](browser.log) |
| Worker tests | Known history-date assertion; preceding 51 + 91 + 53 checks passed; [log](worker.log) |

### Failure diff

| Known failure | Before pilot | After pilot |
|---|---|---|
| iPhone transactions select 29px | Fail | **Entire iPhone test passes**, including later flows |
| Trends heading `phase3.spec.ts:10` | Fail | Same failure |
| Worker history start `scripts/test-phase3.mjs:101` | Fail | Same `2026-12` actual vs `1000-01` expectation |

No new failing cases. No test file or expectation edited. Historical artifacts overwritten by existing tests were restored; new evidence is kept here.

## Source files changed

- `src/app/globals.css`: shared select targets, mobile Toolbar rhythm, shared row tracks, transaction skeleton styles; retired conflicting row breakpoint overrides.
- `src/components/transactions/transaction-list.tsx`: date markup/order and note position only. Existing conditional rules, formatting, handlers and mutations are unchanged.
- `src/components/ui/controls.tsx`: existing Loading transactions presentation variant.
- `DESIGN.md`: documents use of existing tokens and pilot direction, including the shared select rendering fix.
- `output/playwright/transactions-pilot/`: screenshots, comparisons, measurements and check logs.

No new tokens, wrappers, abstractions, lint rules, hooks, API calls, routing, stores, data flow or financial calculations.

## Remaining work / approval boundary

- Await pattern approval before categories-list and RecurringPanel-list rollout.
- The requested SectionHead replacements in settings-view and recurring-panel are reserved for that rollout; those files are untouched in this transactions-only pilot.
- Recurring editor stays in Batch 5; Batch 3 not started.
- Two known expectation failures remain for the separate maintenance task.
- Skeleton shows five representative rows; actual count and note length can change loaded height. No zero-layout-shift or full WCAG certification claim.

## Commits

- `86b1b2c` shared select sizing and Toolbar
- `df11901` shared transaction rows and note placement
- `70e1fb9` matching transaction loading and design note
