# Exercise selection and catalog coverage

The weekly-v6 [selection matrix](../build/program-audit.mjs) checks availability and ranking across synthetic profiles. The [capacity tests](../src/programs/domain/capacity.test.ts) cover grip-specific answers, missing data, assisted stations, asymmetric holds and manual choices. Exercise eligibility varies by slot and profile.

## Reproduce

- `pnpm --silent programs:audit > /tmp/kchlk-selection.json` runs the [selection matrix](../build/program-audit.mjs). The report contains one record per exercise. Numeric appearance counts include repeated slots across profiles. The summary counts distinct IDs with at least one appearance.
- `pnpm programs:replay` runs the 100 opt-in [paired replays](../src/programs/cycleSimulation.test.ts). Each REPLAY line contains ID, load convention, distinct reasons for the tracked slot under accepted changes and peak difference in whole-week minutes versus repeat.
- `VITE_CATALOG_REPLAY=1 pnpm run check` includes the 100 catalog replays and the 162 fixed-menu scenarios in the full check.

## Availability

The grid covers three goals, three experience levels, eight priorities, four time budgets (30, 45, 60 and 90 minutes), three weekly frequencies and seven equipment profiles. Auto ranks both fixed editions of nine routines. Frequency only affects comparison between different day counts, so the runner groups ranked cards by frequency. Each cell has 288 cases with no history. Fit requires one unblocked card whose longest day is within budget. All 6,048 combinations have equal weight here. This is not an estimate of user demand.

| Inventory | 2 days fit | 3 days fit | 4 days fit | Over budget only | All blocked |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full | 264 | 288 | 264 | 48 | 0 |
| Dumbbells | 232 | 288 | 256 | 88 | 0 |
| Barbell | 0 | 288 | 0 | 0 | 576 |
| Machines | 264 | 0 | 0 | 24 | 576 |
| Machines and cables | 264 | 0 | 0 | 24 | 576 |
| Bodyweight only | 0 | 0 | 0 | 0 | 864 |
| Full except flat, incline and upright benches | 264 | 288 | 0 | 24 | 288 |
| **Total** | **1,288** | **1,152** | **520** | **208** | **2,880** |

2,960 cases fit. Over-budget cards can still be edited. Blocked means the current templates cannot supply that schedule. The exercise catalog may still support a custom routine. The runner checks fitting cards for duplicate IDs within a day, gear, missing supports, additions within budget and valid program input after accepting each first addition.

## Reach across the 100 IDs

| Selection surface | Distinct IDs |
| --- | ---: |
| Auto base slots without history | 33 |
| First three additions per day without history | 72 |
| Eligible additions across all fitting cards | 100 |
| Base slots in familiarity probes | 46 |
| First three additions in familiarity probes | 85 |
| At least one structurally compatible replacement | 70 |
| Mapped weekly draft objective | 46 |
| Eligible in a supported weekly preview | 39 |

The grid yielded 5,680 fitting cards. The runner found no additional modeled recovery conflicts or duplicate first picks. A profile can have several fitting cards. The [weekly preview](../src/programs/previewTrainingProgram.ts) and [Auto starter picker](../src/programs/starterPrograms.ts) use different objectives. Every exercise appeared somewhere in the full list of eligible additions.

## Paired cycle results

Each exercise was explicitly added to day two of the first matching three-day Auto plan. This tests execution even for rare IDs. It does not imply spontaneous selection. Each pair used the same scripted responses relative to the initial plan. One path repeated unchanged and the other accepted suggestions. The 24 calendar weeks include four weeks away, lower readiness, pain, missing feedback, station changes, a skipped day and a partial session. Across 200 paths, 20 active weeks × 3 days minus one skip yielded 11,800 completed or partial sessions. All journals validated. Only the tracked addition is counted below.

The original run offered progression for 87 externally loaded exercises. The [updated replay](../src/programs/cycleSimulation.test.ts) also scripts longer holds within the range and at its ceiling. Run `pnpm programs:replay` to reproduce the current checks.

- All 100 tracked additions received both a minimum increase and a ceiling review at different points. The changes covered 87 externally loaded exercises, nine bodyweight exercises, two assisted exercises and two holds. A ceiling review never changes the load automatically.
- 84 bilateral repetition exercises received a rest suggestion. Of these, 73 externally loaded exercises also received a set reduction. Side-specific slots and holds retain their existing rest and set counts.
- Peak increases in modeled whole-week duration relative to an unchanged repeat were nine minutes in 16 pairs and ten minutes in 84. These are estimates for the entire program. The script controls performance independently of the recommendations.

The [ACSM position stand](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/) supports evaluating weekly volume in the context of training goals. [Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/) distinguish direct and indirect work. [Kassiano et al.](https://pubmed.ncbi.nlm.nih.gov/35438660/) support systematic variation over arbitrary rotation. Equal selection frequency across 100 exercises is not an acceptance criterion. [Plotkin et al.](https://pubmed.ncbi.nlm.nih.gov/36199287/) studied progression by repetitions or load. These sources do not validate the app's thresholds. Independent review and timed gym trials remain open.
