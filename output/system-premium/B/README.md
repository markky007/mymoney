# B — dialogs
Intent: read the task and impact first, complete labeled fields second, reach the primary action last. Keep close/cancel secondary, destructive confirmation explicit, native focus/Esc/backdrop behavior intact. Sticky header/actions and document scroll lock are presentation only; no lifecycle hook changes.

Self-critique: retained the approved restrained dialog surfaces; sticky header/footer, visible focus and native controls remain coherent in both themes. Forty-eight after captures fit and preserve focus trap, Esc, focus return, backdrop non-dismissal and CSS scroll lock. No lifecycle hooks changed. Required gates passed with only known trends/history assertions.


## Files and commits

| File | Change scope |
|---|---|
| [DESIGN.md](/Users/mexz/Documents/Freelance/MyMoney/DESIGN.md) | Existing UI/documentation only |
| [globals.css](/Users/mexz/Documents/Freelance/MyMoney/src/app/globals.css) | Existing UI/documentation only |

Commits: `c6e7fc2`, `ef43a73`.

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

Main-surface matrix: 48 before / 48 after captures, both themes at 390/768/1280. Minimum effective 390px control target: 44px. No page overflow. Each image filename identifies the surface, theme and width. Feedback/state subfolders provide additional scoped evidence.
