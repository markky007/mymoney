# Premium UI completion — evidence index

Branch: `feat/ui-premium`. Baseline: `8dccd57`. All remaining batches completed; approved foundation/dashboard/transactions patterns reused. No dependencies, wrapper components, abstraction layers or test expectations added/changed. Existing production hooks, handlers, component setup, API/domain code and chart calculations are unchanged: [source audit](source-audit.json).

## Batches

| Batch | Blocks | File/commit/check inventory | Before / after |
|---|---|---|---|
| A | Categories and recurring displays; SectionHead; approved rows | [README](A/README.md) | [before](A/before) / [after](A/after) |
| B | All native dialogs; sticky actions/header; document scroll lock | [README](B/README.md) | [before](B/before) / [after](B/after) |
| C | Expense/portfolio charts; non-color marks; exact tables; snapshot surface | [README](C/README.md) | [before](C/before) / [after](C/after) |
| D | Settings/recurring forms; primary JSON export; shared form measure | [README](D/README.md) | [before](D/before) / [after](D/after) |
| E | Onboarding; chart/settings/category/recurring skeletons; shared feedback | [README](E/README.md) | [before](E/before) / [after](E/after) |
| F | Invalid/hover/focus/disabled/reduced-motion; unique error associations | [README](F/README.md) | [before](F/before) / [after](F/after) |

Each README starts with the intent recorded before edits, includes self-critique, and lists exact source files, commits and suite results. Main matrices cover 390/768/1280, light/dark. B additionally checks 46 native dialog cases and two inline budget variants; E adds 46 scoped feedback captures per stage. F adds interaction and duplicate-error-association proof. Screenshots are real compiled-app Chromium renders with synthetic API fixtures; no production financial data was read or written. Long captures may include fixed shell overlays at the capture position. Existing Playwright also exercises WebKit/iPhone portrait/landscape and short forms.

## Suite results — every batch

| Check | Result |
|---|---|
| ESLint / TypeScript | Passed |
| Vitest | 49 passed, 8 files |
| D1 integration | 33 checks passed |
| Worker build | Passed |
| Playwright | 8 passed / same 1 known trends-heading failure |
| Worker tests | 51 + 91 + 53 preceding checks pass; same history-date assertion |
| New failing cases | None |
| Test expectations | Unchanged |

Logs/results.json are stored in each batch folder. Gates were run before continuing to the next batch. A had one mobile-description refinement; F had one error-ID refinement. Neither exceeded two source refinement rounds. A corrected baseline-capture selector and a rebuilt pre-C asset bundle are tooling corrections, not changes to app behavior; the C baseline was captured from its pre-change UI build and current UI source restored immediately afterward.

## DESIGN.md additions

| Addition | Commit | Meaning |
|---|---|---|
| Explicit native-dialog scroll-lock/sticky-action rule | c6e7fc2 | Documents the user's required behavior; CSS-only implementation |
| `--width-form: 560px` | d533a2e | Names an existing repeated form width; no new visual size |
| Completed coverage/approval-status record | ec7a3b9 | Describes existing-token rollout, non-color charts and shared state variants |

No new palette, font, type size, spacing value, radius or motion duration. Form measure implementation is d6aeab3.

## Autonomous decisions

| Decision | Reason |
|---|---|
| Full-width mobile descriptions below title/action | Reuses approved income-header pattern and avoids cramped copy |
| CSS scroll lock and sticky dialog rows | Preserves native lifecycle hooks and reachable actions |
| Hollow/dashed comparison series | Distinguishable beyond hue, with exact table alternative |
| JSON backup primary, CSV secondary | Makes the complete backup action easy to find |
| Native checkbox with ≥44px associated label target | Keeps familiar control behavior and touch/focus clarity |
| Existing input IDs scope inline error messages | Prevents cross-form ARIA collisions without changing validation |
| Representative skeleton rows | Final counts are unknown during loading; no fake financial values |

## Remaining gaps / skipped items

| Item | Reason |
|---|---|
| Trends heading expectation | Known baseline failure; test edits prohibited |
| Worker history start expectation (`1000-01` vs `2026-12`) | Known baseline failure; financial/date behavior and tests preserved |
| Exact skeleton/content heights | Category/template counts, long names and notes vary; no zero-layout-shift claim |
| Physical-device and full WCAG certification | Browser simulation and targeted contrast/focus/touch checks only |
| External auth/framework routes | No new auth/error routing; existing in-app error families were covered |

## Integrity and focused proof

- [Source AST comparison](source-audit.json): no changes outside UI source; hooks/handlers/component setup and chart calculations unchanged.
- [Final interaction states](F/after/states/checks.json): invalid borders remain negative, visible 3px focus, disabled opacity 0.6, reduced-motion transition 0s.
- [Error associations before](F/before/error-ids/checks.json) / [after](F/after/error-ids/checks.json): duplicate IDs fixed; both forms resolve their own messages.
- [Recovery/checkbox proof](F/after/feedback/checks.json): no target below 44px, checkbox label focus visible.
- Native dialog fit/trap/Esc/focus return/backdrop/scroll-lock values: [B measurements](B/after/checks.json).

Historical test-generated screenshots/fixtures outside this evidence folder were restored. All work remains on the requested branch; nothing pushed or deployed.
