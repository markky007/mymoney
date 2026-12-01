# F — final consistency polish
Intent: preserve every approved layout; make focus, hover, pressed, disabled and invalid states predictable. Error borders stay negative while keyboard focus remains visible. Recovery links and checkbox labels are touch targets. Respect reduced motion, retain tabular money, and verify every shipped surface rather than inventing a new visual pattern.

Self-critique round 1: invalid fields lost their negative border under hover/focus; kept the existing focus ring and restored the negative boundary. Recovery links now have 44px targets and checkbox focus frames the associated label. Round 2 fixed duplicate inline money-error IDs using each input's existing ID; no validation keys/hooks/handlers changed. Both invalid forms now resolve their own descriptions in both themes. Disabled opacity is 0.6, cursor default, normal motion 180ms and reduced motion 0s. Native-disabled CSS snapshots deliberately force the disabled attribute in an isolated browser; actual pending export is also captured in E. Final required gates and focused interaction checks pass with only the two known assertions.


## Files and commits

| File | Change scope |
|---|---|
| [globals.css](/Users/mexz/Documents/Freelance/MyMoney/src/app/globals.css) | Existing UI/documentation only |
| [controls.tsx](/Users/mexz/Documents/Freelance/MyMoney/src/components/ui/controls.tsx) | Existing UI/documentation only |
| [DESIGN.md](/Users/mexz/Documents/Freelance/MyMoney/DESIGN.md) | Existing UI/documentation only |

Commits: `302d61e`, `a868f94`, `ec7a3b9`.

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

Main-surface matrix: 36 before / 36 after captures, both themes at 390/768/1280. Minimum effective 390px control target: 44px. No page overflow. Each image filename identifies the surface, theme and width. Feedback/state subfolders provide additional scoped evidence.
