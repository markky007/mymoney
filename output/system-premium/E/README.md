# E — onboarding and feedback
Intent: explain the first task, enter salary, choose optional real categories, then start; no fake financial examples are created. Keep selected choices explicit beyond color. Across the app, loading reserves the final block structure; empty/error/validation content uses existing shared components and existing recovery/validation behavior.

Self-critique: onboarding now groups optional native choices clearly, with explicit checkmarks and effective ≥44px labels. Loading mirrors actual chart/list/form structure without fake financial values. Snapshot/chart status text now uses Notice; existing financial explanations remain unchanged. Forty-six scoped feedback captures per stage cover main/recurring/chart/snapshot loading and errors, all empty families, invalid money/category/entry/onboarding inputs, and export preparation/failure. All gates passed with only known assertions.


## Files and commits

| File | Change scope |
|---|---|
| [first-use.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/first-use.tsx) | Existing UI/documentation only |
| [finance-app.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/finance-app.tsx) | Existing UI/documentation only |
| [trends-view.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/trends/trends-view.tsx) | Existing UI/documentation only |
| [chart-with-table.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/trends/chart-with-table.tsx) | Existing UI/documentation only |
| [snapshot-form.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/snapshot-form.tsx) | Existing UI/documentation only |
| [recurring-panel.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/recurring-panel.tsx) | Existing UI/documentation only |
| [controls.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/ui/controls.tsx) | Existing UI/documentation only |
| [globals.css](/Users/mexz/Documents/Freelance/MyMoney/src/app/globals.css) | Existing UI/documentation only |

Commits: `603f0a9`.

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

Main-surface matrix: 6 before / 6 after captures, both themes at 390/768/1280. Minimum effective 390px control target: 46px. No page overflow. Each image filename identifies the surface, theme and width. Feedback/state subfolders provide additional scoped evidence.
