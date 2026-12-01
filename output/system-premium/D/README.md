# D — forms/settings
Intent: read the form's purpose, labels and constraints before entering values; keep help adjacent and errors at the shared form summary/field placement. Save is primary; cancel is secondary. Backup JSON is the primary export, CSV formats secondary. Recurring editor stays inline, with native fields and unchanged validation/submission behavior.

Self-critique: field widths, help text, editor actions and export hierarchy match the approved system. Checkbox labels retain native behavior with an effective ≥44px target. JSON backup is intentionally primary; CSV formats secondary. Form-width token names an existing measure, not a new size. Required gates passed; screenshots cover both themes and all widths.


## Files and commits

| File | Change scope |
|---|---|
| [recurring-panel.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/recurring-panel.tsx) | Existing UI/documentation only |
| [export-panel.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/export-panel.tsx) | Existing UI/documentation only |
| [controls.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/ui/controls.tsx) | Existing UI/documentation only |
| [globals.css](/Users/mexz/Documents/Freelance/MyMoney/src/app/globals.css) | Existing UI/documentation only |
| [DESIGN.md](/Users/mexz/Documents/Freelance/MyMoney/DESIGN.md) | Existing UI/documentation only |

Commits: `479bd80`, `d533a2e`, `d6aeab3`.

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
