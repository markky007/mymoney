# Batch 1 dashboard rollout — completed

Branch: `feat/ui-premium`. Baseline: approved pilot `9958ae2`. Nothing pushed; Batch 2 not started.

## Changed blocks

| Block | Before/after light | Before/after dark | Visible change |
|---|---|---|---|
| Budget rows | [comparison](comparison-budget-light.png) | [comparison](comparison-budget-dark.png) | Recorded amount at 20px; plan/remaining at 14px; stable tracks/minimum height; Thai names wrap; progress stays readable at 390 |
| Category icons | [comparison](comparison-icons-light.png) | [comparison](comparison-icons-dark.png) | Existing 20px drawings inside consistent 32px neutral containers; same stroke/mapping, category text remains visible |
| Recent entries | [comparison](comparison-recent-light.png) | [comparison](comparison-recent-dark.png) | Right-aligned 20px amount; category/note hierarchy; date before visible type badge; aligned actions; dashboard-only styling |
| Month skeleton | [comparison](comparison-loading-light.png) | [comparison](comparison-loading-dark.png) | Three metrics, income/category panels, budget heading and rows, then recent rows |

No new tokens, wrapper components, hooks, calculations, API calls, routes, store behavior or data flow. Overspend retains explicit เกินงบ text. Expense/income/savings retain visible type labels; category meaning never depends on icon color. Existing financial values, handlers and progress calculations remain unchanged.

## Required screenshots

| Route | Light | Dark |
|---|---|---|
| `/month` | [390](after/month-light-390.png), [768](after/month-light-768.png), [1280](after/month-light-1280.png) | [390](after/month-dark-390.png), [768](after/month-dark-768.png), [1280](after/month-dark-1280.png) |
| `/` | [390](after/root-light-390.png), [768](after/root-light-768.png), [1280](after/root-light-1280.png) | [390](after/root-dark-390.png), [768](after/root-dark-768.png), [1280](after/root-dark-1280.png) |

Real Chromium renders of the compiled Worker, using existing synthetic fixtures intercepted in-browser. Before and after use the same fixtures. The before folder includes matching route/width/theme screenshots. Long block/full-page captures can include fixed shell overlays at their capture position; desktop budget comparisons and mobile recent comparisons isolate the changed content more clearly.

## Verification

| Check | Result |
|---|---|
| ESLint | Pass |
| TypeScript | Pass |
| Vitest | 49 passed across 8 files |
| D1 integration | 33 checks passed |
| Worker build | Pass; [log](build.log) |
| Playwright | 7 passed / 2 failed; unchanged from pilot |
| Worker tests | Same lower-history assertion; preceding 51 + 91 + 53 checks passed |
| Required route/theme/width combinations | All 12 have scrollWidth equal to viewport width |
| Money | Checked monetary text uses tabular numerals without clipping |
| Keyboard | Budget links and recent actions show solid 3px focus rings / 3px offsets in both themes |
| Edge cases | Empty categories/recent, mixed expense/savings/income, long Thai names, large amounts and loading have no horizontal overflow or NaN/Infinity |

[Detailed measurements](after/checks.json), [Playwright log](browser.log), [Worker log](worker.log).

### Failure diff against approved known list

| Failure | Pilot | Batch 1 | Delta |
|---|---|---|---|
| `phase3.spec.ts:10`, old trends range heading | Fail | Same failure | None |
| `scripts/test-phase3.mjs:101`, actual `2026-12` vs expected `1000-01` | Fail | Same failure | None |
| `iphone17.spec.ts:41`, transactions select height 29px vs ≥44px | Fail | Same failure | None; explicitly reserved for Batch 2 |

No new failing test cases. No test file or expectation edited. Historical screenshot/fixture files overwritten by the existing suites were restored; new evidence is kept here.

## Shared headings and feedback

- Audited MonthView and MonthHero: visible section headings already use existing SectionHead. No handwritten section headings remain to replace; shared Modal owns dialog headings.
- The hero's bespoke category empty state was replaced with shared EmptyState in the approved pilot and remains shared. Budget/category/recent empty states already use EmptyState.
- Page-load, budget and mutation errors already use shared Notice; no new error component or recovery behavior.
- [Empty budget light](after/empty-budget-light.png), [dark](after/empty-budget-dark.png); [empty recent light](after/empty-recent-light.png), [dark](after/empty-recent-dark.png).
- [Error light](after/error-light.png), [dark](after/error-dark.png); [loading light](after/loading-light.png), [dark](after/loading-dark.png).
- [Mixed types light](after/mixed-recent-light.png), [dark](after/mixed-recent-dark.png); [long budgets](after/long-budget-dark.png), [long recent](after/long-recent-dark.png).

## Files changed

- `src/components/budget/month-view.tsx`: recorded amount and plan presentation only.
- `src/app/globals.css`: budget tracks, neutral ExpenseCategoryIcon treatment, dashboard-only recent tracks, matching month skeleton styles.
- `src/components/ui/controls.tsx`: existing Loading's month presentation variant mirrors final block structure.
- `DESIGN.md`: records the existing-token rollout treatment.
- `output/playwright/dashboard-batch/`: screenshots, comparisons, measurements and check logs.

ExpenseCategoryIcon mapping/path/stroke code, TransactionList markup/behavior, approved MonthHero markup, business code and tests are unchanged. Styling the existing SVG class avoids introducing another wrapper. All recent-entry layout changes are scoped to the month view, leaving the transactions route for Batch 2.

## Remaining gaps

- Known 29px WebKit transactions select: left untouched for Batch 2, as instructed.
- Trends-heading and Worker-history expectation maintenance remain a separate task.
- Skeleton uses representative four expense/two savings rows and the existing five-entry recent cap. Actual category counts, notes and Thai-name wrapping can change final height; no zero-layout-shift claim.
- Verification covers Chromium at required widths plus the existing WebKit suite; no physical-device or full WCAG certification claim.

## Commits

- `5ca7590` budget hierarchy
- `f06e978` category icon treatment
- `85b6e51` recent transaction alignment
- `7499264` matching month skeleton and design note

Stopped before Batch 2.
