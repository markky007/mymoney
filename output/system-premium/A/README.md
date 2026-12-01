# A — lists rollout
Intent: identify category/template first, then type/status or amount, then visible secondary actions. Add is primary; reorder/edit/archive stay secondary. Reuse the approved shared row tracks, SectionHead and EmptyState. Editor deferred.

Self-critique round 1: mobile descriptions were squeezed beside actions. Reused the approved income-header layout: title/action first row, full-width description below. Explicitly gave recurring metadata full row width. Round 2 confirms the resulting hierarchy.

Evidence: before/after at all three widths in both themes; controls ≥44px, no page overflow; SectionHead, shared EmptyState and approved row tracks reused. Check logs and results.json record the required suites. Known trends/history assertions only.


## Files and commits

| File | Change scope |
|---|---|
| [settings-view.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/settings-view.tsx) | Existing UI/documentation only |
| [recurring-panel.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/recurring-panel.tsx) | Existing UI/documentation only |
| [globals.css](/Users/mexz/Documents/Freelance/MyMoney/src/app/globals.css) | Existing UI/documentation only |

Commits: `7d16019`, `f3276f9`.

## Check record

| Check | Result |
|---|---|
| lint | pass |
| typecheck | pass |
| vitest | pass |
| d1 | pass |
| build | pass |
| worker | known history assertion |
| playwright | 8 passed; known trends heading |

Main-surface matrix: 12 before / 12 after captures, both themes at 390/768/1280. Minimum effective 390px control target: 44px. No page overflow. Each image filename identifies the surface, theme and width. Feedback/state subfolders provide additional scoped evidence.
