# Batch 1 — dashboard pilot for approval

## Branch

Created `feat/ui-premium` from Phase 1 HEAD `ba6d24a` before pilot work. Fetched origin and verified its only branch, main, was still `c6b3715`; none of the Phase 1 commits were remotely reachable. Restored local main to `c6b3715` while retaining all Phase 1 commits on `feat/ui-premium`. Nothing pushed.

## Five-line intent

1. First read remaining expense budget or overspend: the main decision number.
2. Then compare spending recorded and savings/investment recorded.
3. Then read salary, extra income and income remaining, separate from budget remaining.
4. Keep future recurring amounts visible so totals can be interpreted correctly.
5. Use standard surfaces, 16px radius and documented type; remove promotional heading, gradient and oversized income.

## Hero decision

No visual exception retained. Removed the 24px radius, gradient, 48px income ceiling, custom type sizes/tracking, and visible promotional heading. Removed their unused tokens and exception entries from DESIGN.md; added no new tokens. Preserved the accessible region name “ทุกบาท มีภาพรวม” by the user's explicit decision, without displaying that promotional heading.

Existing MetricCard/SectionHead now supply budget-first hierarchy and consistent headings. Income is a supporting three-part strip. Budget remaining and income remaining are explicitly distinguished. Category empty content uses existing EmptyState. Future recurring count/amount uses existing Notice. All money values, including details and notice text, inherit tabular numerals. Existing financial computations, sorting, handlers and destination URLs are unchanged.

## Before/after

[Light comparison](comparison-light.png) · [Dark comparison](comparison-dark.png)

| Width | Before light | After light | Before dark | After dark |
|---|---|---|---|---|
| 390 | [hero](before/hero-light-390.png) | [hero](after/hero-light-390.png) | [hero](before/hero-dark-390.png) | [hero](after/hero-dark-390.png) |
| 768 | [hero](before/hero-light-768.png) | [hero](after/hero-light-768.png) | [hero](before/hero-dark-768.png) | [hero](after/hero-dark-768.png) |
| 1280 | [hero](before/hero-light-1280.png) | [hero](after/hero-light-1280.png) | [hero](before/hero-dark-1280.png) | [hero](after/hero-dark-1280.png) |

Full-page `month-*` and `root-*` images in each folder cover `/month` and `/` at all three widths in both themes. All captures are real compiled-app Chromium renders with existing synthetic financial fixtures intercepted in-browser. No production data was read or written.

## Required verification

| Check | Result |
|---|---|
| ESLint | Passed |
| TypeScript | Passed |
| Vitest | 49 passed across 8 files |
| D1 integration | 33 checks passed |
| Worker build | Passed; [log](build.log) |
| Responsive | 12 required route/theme/width combinations; no horizontal overflow |
| Money typography | All checked monetary strong/dd/small/notice elements use tabular numerals; no clipped values |
| Keyboard focus | Salary action: solid 3px outline, 3px offset in both themes |
| Edge states | Empty/zero income, future recurring, deficit, long names and large amounts: no overflow or NaN/Infinity |
| Playwright | 7 passed / 2 failed, versus 4 / 5 before; no new failing test cases |
| Worker tests | Same Phase 3 lower-history assertion; preceding 51 + 91 + 53 checks passed |

[Measurement results](after/checks.json), [browser log](browser.log), [Worker log](worker.log). Screenshot coverage is Chromium; the existing WebKit test also ran. No test file or expectation was edited.

## All six known failures: user-information assessment and result

| Known failure | Relates to MonthHero? | User information still needed? | Pilot result |
|---|---|---|---|
| `iphone17.spec.ts` old summary cards/position | Yes | Yes: budget remaining, spending, savings; readable amounts high on mobile | Original summary assertions now pass. The same test proceeds to an unrelated 29px native select on `/transactions`, still failing there |
| `mvp.spec.ts` main flow, `.metrics` | Yes | Yes: monthly totals, plus clearing stale totals on load/error | Existing MetricCards restored; entire test passes |
| `mvp.spec.ts` zero salary, `.income-strip` | Yes | Yes: salary and extra income, including zero; exact large values | Supporting income strip restored; entire test passes |
| `phase2.spec.ts` recurring inclusion notice | Yes | Yes: users must know future recurring entries are already included | Restored visible inclusion wording with existing count/amount; entire test passes |
| `phase3.spec.ts` old trends range heading | No | Period context is useful, but belongs to trends, not dashboard | Unchanged existing failure |
| `scripts/test-phase3.mjs:101` `1000-01` expectation | No | Must reflect the agreed supported history range; cannot decide via a UI redesign | Unchanged `2026-12` actual versus `1000-01` expected |

Net: six known failing test cases/checks → three remain; three pass after useful information was restored. No new failing test cases. The existing iPhone failure advances to a previously masked shared-control defect. A bounded WebKit comparison measured 29px selects with both current styles and Phase 1 styles on the unchanged transactions DOM: [results](select-baseline.json). This is not claimed as a passing touch-target gate; no unrelated control patch was made.

## Source files changed

- `src/components/budget/month-hero.tsx`: pilot composition, existing shared components, inclusion notice and shared empty state.
- `src/app/globals.css`: hero-only presentation and deletion of unused hero exception tokens.
- `DESIGN.md`: removed exceptions, recorded conforming pilot direction.
- `output/playwright/dashboard-pilot/`: requested evidence and bounded verification scripts.

MonthView hooks/forms, budget rows, category icon artwork, recent transactions, shared wrappers, business logic, API calls, routing, store and data flow are unchanged. No new abstraction or wrapper component.

## Remaining gaps / approval boundary

- Pilot approval is required before touching budget rows, category icons or recent transactions.
- Month skeleton reserves the Phase 1 approximation; matching the approved final batch layout is deferred to the post-approval rollout, as requested.
- The existing WebKit native-select issue is outside this pilot; the two non-dashboard expectations remain for the separate test-maintenance task.
- No Batch 2 work started. No claim that every existing test passes.
