# Auto selection and 24-week catalog replay

Snapshot of application code at `1981cbc`. This audit measures selection, storage and responses to scripted inputs. It does not estimate injury risk, actual session length, strength gains or individual recovery. No real user data was used.

## Follow-up with weekly-v6

[Capacity tests](../src/programs/domain/capacity.test.ts) cover grip-specific answers, insufficient or absent evidence, assisted stations, weaker-side holds and manual choices. The empty-history grid retained 5,680 fitting cards with no additional recovery conflicts or duplicate first picks. All 100 exercises remained available as manual additions somewhere in the grid. The single-set familiarity probes produced 85 distinct top-three additions. A single set cannot qualify a demanding movement for a two-set target. These numbers describe simulated selection coverage.

## Follow-up with weekly-v5

The remaining sections describe the original baseline. The same 6,048-case grid still yielded 2,960 fitting profiles, 208 over budget and 2,880 blocked. The audit now distinguishes suggested exercises from the full searchable pool. Across 5,680 fitting cards with empty history, accepting the first suggestion on each day introduced zero additional recovery conflicts in the assumed week. There were 5,160 cards with two or more first picks and no repeated first picks within a card.

| Measure | Baseline | Weekly-v5 |
| --- | ---: | ---: |
| Repeated first picks on the first fitting full-gym card | 623/719 | 0/719 |
| Bench example, chest exposure across four days | 5/2/5/2 | 5/0/5/0 |
| Routines adopting a familiar incline press in a flat slot | 6 | 0 |
| Distinct base exercises without history | 34 | 33 |
| Distinct base exercises across familiarity probes | 55 | 50 |
| Distinct top-three additions without history | 64 | 72 |
| Distinct top-three additions across familiarity probes | 100 | 84 |
| Searchable additions across the grid | 100 | 100 |

Stricter intent and spacing rules narrow some selections. The three weekly templates still have 39 distinct eligible IDs. The grid uses no prior workouts for its spacing checks. Separate tests cover recent sessions, RIR, workload overrides and the cycle boundary. The equipment and priority gaps from the original review remain open.

## Reproduce

- `pnpm --silent programs:audit > /tmp/kchlk-selection.json` runs the [selection matrix](../build/program-audit.mjs). The report contains one record per exercise. Numeric appearance counts include repeated slots across profiles. The summary counts distinct IDs with at least one appearance.
- `pnpm programs:replay` runs the 100 opt-in [paired replays](../src/programs/cycleSimulation.test.ts). Each REPLAY line contains ID, load convention, distinct reasons for the tracked slot under accepted changes and peak difference in whole-week minutes versus repeat.
- `VITE_CATALOG_REPLAY=1 pnpm run check` includes both the new replays and the existing 162 fixed-menu scenarios in the full check.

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
| Auto base slots across fitting cards, empty history | 34 |
| First three additions per day across fitting cards, empty history | 64 |
| Full list of eligible additions across fitting cards | 100 |
| Base slots with two recent logs of the tested ID | 55 |
| First three additions with those logs | 100 |
| At least one structurally compatible replacement | 70 |
| Separate weekly-v4 generator, mapped draft objective | 46 |
| Weekly-v4, eligible in at least one supported scenario | 39 |

History probes use one ID at a time, the default beginner profile, all equipment, a 90-minute limit and all nine available cards. Two distinct days of comparable results establish familiarity. Marking the latest result painful excluded the tested ID from every unblocked card and its additions in all 100 probes.

The [weekly preview](../src/programs/previewTrainingProgram.ts) is separate from the [Auto picker](../src/programs/starterPrograms.ts). With confirmed inventory and one comparable ID at a time, each eligible ID was selected in its matching scenario (30, 39 and 23 respectively, overlapping). Of the 46 mapped IDs, five fail bodyweight or added-load checks and two differ in side convention. A catalog entry can be useful even when no current objective matches.

## Findings in priority order

1. **Review the whole week when ranking additions.** Among 816 fitting full-gym profiles, 719 first cards had suggestions on at least two days. In 623 of those 719, the same first suggestion appeared more than once. Repetition alone can be intentional. The concern is that the ranking sees only one day. In the regular strength, chest, four-day, 60-minute bench routine, first suggestions are dumbbell fly, barbell bench, dumbbell fly, barbell bench. Accepting them moves bench work from two to four days and from six to ten sets. Counting every work set tagged with the chest as a primary muscle gives 3/0/3/0 before and 5/2/5/2 after. These are exposure counts, with paired sides counted once. They omit secondary work and are separate from reviewed volume credits. Re-rank after a selection and show the weekly change before confirmation.
2. **Share movement intent between automatic paths.** Two familiar incline dumbbell sessions move incline presses into six Auto routines (express, full, glutes, pair, split, foundation). The narrower weekly flat press rule excludes them. Preserve the intended angle for automatic substitution and explain any change offered manually. Keep manual alternatives available.
3. **Check feasibility and equipment promises.** With full inventory, the first three additions on day one of Dumbbell basics require a cable, barbell and machine respectively. Prefer the named equipment and label broader options. In the beginner arms profile the bench card suggests parallel bar dips for two sets of 8–12 without ability evidence. Ask about capability before suggesting demanding bodyweight targets.
4. **Expose gaps in plan coverage.** The first fitting full-gym card contains no matching priority tag in 37 of 102 arms cases and 10 of 102 core cases. A missing tag does not prove no stimulus. Show the closest schedule when the selected equipment leaves no matching frequency. Test machine-only three-day and bench-free four-day plans first.

## Paired cycle results

Each exercise was explicitly added to day two of the first matching three-day Auto plan. This tests execution even for rare IDs. It does not imply spontaneous selection. Each pair used the same scripted responses relative to the initial plan. One path repeated unchanged and the other accepted suggestions. The 24 calendar weeks include four weeks away, lower readiness, pain, missing feedback, station changes, a skipped day and a partial session. Across 200 paths, 20 active weeks × 3 days minus one skip yielded 11,800 completed or partial sessions. All journals validated. Only the tracked addition is counted below.

The original run offered progression for 87 externally loaded exercises. The [updated replay](../src/programs/cycleSimulation.test.ts) also scripts longer holds within the range and at its ceiling. Run `pnpm programs:replay` to reproduce the current checks.

- All 100 tracked additions received both a minimum increase and a ceiling review at different points. The changes covered 87 externally loaded exercises, nine bodyweight exercises, two assisted exercises and two holds. A ceiling review never changes the load automatically.
- 84 bilateral repetition exercises received a rest suggestion. Of these, 73 externally loaded exercises also received a set reduction. Side-specific slots and holds retain their existing rest and set counts.
- Peak increases in modeled whole-week duration relative to an unchanged repeat were nine minutes in 16 pairs and ten minutes in 84. These are estimates for the entire program. The script controls performance independently of the recommendations.

The [ACSM position stand](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/) supports evaluating weekly volume in the context of training goals. [Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/) distinguish direct and indirect work. [Kassiano et al.](https://pubmed.ncbi.nlm.nih.gov/35438660/) support systematic variation over arbitrary rotation. Equal selection frequency across 100 exercises is not an acceptance criterion. [Plotkin et al.](https://pubmed.ncbi.nlm.nih.gov/36199287/) studied progression by repetitions or load. These sources do not validate the app's thresholds. Independent review and timed gym trials remain open.
