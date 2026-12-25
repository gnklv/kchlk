# Recommendation audit over 24 weeks

## Auto ranking and 26-week population replay

Run `pnpm --silent programs:population > population.json` to exercise the first-ranked Auto cards. The six equipment configurations are full access, dumbbells, machines, bodyweight, barbells, and dumbbells with bodyweight and a pull-up bar. Each crosses three goals, three experience levels, two to four training days and four time budgets. The resulting 648 cases rotate through eight priorities, pull-up capacity and 4-, 6- or 8-week blocks. All start with empty histories. The sample weights each kit equally and cannot estimate demand in actual gyms.

The runner checks that an available in-budget card with the requested frequency ranks ahead of blocked or longer options, minimizes modeled conflicts and respects explicit template focus and strength tie-breaks. These checks measure ranking consistency. They do not establish that a template is optimal or that every priority has a dedicated plan.

Only exact matches enter the longitudinal replay. Each gets one of seven response patterns, distributed deterministically, and two policies (repeat and accept). The compact audit below still runs all seven patterns on each eligible profile. The population run uses 26 calendar weeks with a final review only, starting on 6 January 2025. It runs in memory without touching personal records.

| Kit (108 requests each) | Exact | Frequency | Equipment | Time | Two changes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full gym | 102 | 6 | 0 | 0 | 0 |
| Dumbbells | 97 | 11 | 0 | 0 | 0 |
| Machines | 33 | 66 | 3 | 3 | 3 |
| Bodyweight | 0 | 0 | 101 | 0 | 7 |
| Barbell | 36 | 72 | 0 | 0 | 0 |
| Dumbbells, bodyweight and pull-up bar | 97 | 11 | 0 | 0 | 0 |
| Total | 365 | 166 | 104 | 3 | 10 |

All nine starters ranked first at least once. The most frequent were Express (86), Split (82) and Stations (59). Bodyweight-only requests had no exact matches. Machine and barbell templates each support a single frequency. These are coverage gaps even when alternatives exist.

The 365 matched pairs produced 730 journals, 54,200 sessions, 18,564 reviews and 337,094 planned attempts across 44 distinct exercises. All 116,614 matched history and cycle checks agreed. There were no estimated overruns, immediate reversals or conflicting increases under repeated adverse feedback. There were 70 recovery notices and 171 day-level prompts to review rest manually.

## 24-week replay

The compact run covered 40 exercises, 101,708 planned attempts and 84 accepted swaps. No day exceeded its modeled time limit. The two policies produced 210 recovery warnings after earlier workouts were logged. These warnings reflect changing estimates and need follow-up in the gym.

The runner checks time limits after combined changes, rotation at a fixed slot, cumulative volume across blocks, minimum rest and agreement between history and cycle review. It also probes whether low readiness or a pending recovery interval defers a live increase. The replay recorded no conflicting increases in those probes.

## Reproduce the current policy

```sh
pnpm --silent programs:simulate > audit.json
TZ=Europe/Berlin pnpm --silent programs:simulate --trace > berlin.json
TZ=America/New_York pnpm --silent programs:simulate --trace > ny.json
cmp berlin.json ny.json
```

The [runner](../build/recommendation-audit.mjs) uses the application modules and isolated in-memory journals. The two traces were byte-identical across different daylight saving transitions. Inspect `selection` for available choices, `summary` for scenario totals, `pairs` for differences from repeat and `runs[].trace` for weekly events with --trace. Week numbers identify the plan executed that week. Decisions at the end of week N affect week N+1. Week 24 has a review only.

## Population and controls

15 synthetic profiles requested Auto plans for exactly 2, 3 or 4 days. Ten explicitly chose eligible cards to cover all nine starter templates and assisted pull-ups. The others used the first eligible exact match. These choices do not measure ranking quality. Sex alternated across profiles and was not an experimental variable.

| Profile | Days | Block weeks | Selection or constraint |
| --- | ---: | ---: | --- |
| new | 2 | 4 | Foundation, 45 minutes |
| balanced | 3 | 6 | Full body, regular |
| glutes | 3 | 8 | Glute priority |
| strength | 4 | 6 | Bench focus, 90 minutes |
| return | 2 | 4 | Returning, dumbbells, 30 minutes |
| short | 3 | 4 | Express, dumbbells, 30 minutes |
| split | 4 | 8 | Arm priority, dumbbells, 45 minutes |
| bar | 3 | 6 | Barbell only, strength |
| machines | 2 | 4 | Machines only, maintenance |
| pull-low / pull-ready | 2 | 4 | Capacity 2 / 10 pull-ups, dumbbell plan / foundation with pull-ups |
| assisted | 2 | 6 | Zero pull-ups, assisted neutral pull-up selected |
| tight | 3 | 8 | Arm priority, 30 minutes, barbell plan |
| limited | 3 | 4 | Machines only, leg priority, no exact match |
| floor | 2 | 4 | Bodyweight only, 12 push-ups, no exact match |

13 runnable profiles × 7 response patterns × 2 policies yielded 91 matched pairs, 182 journals, 11,454 logged sessions and 4,264 reviews. Initial plans and optional replacements used 40 distinct exercises. The separate catalog replay covers all 100. The two unmatched profiles now have explicit alternatives. The machine-only request can preview Stations on two days. The floor-only request can preview Dumbbell basics if dumbbells and the listed supports are available. Neither is counted as an exact match.

- Calendar starts Monday 6 January 2025 and ends Sunday 22 June. Both policies save the scheduler preview and execute on fixed weekdays (Mon/Thu, Mon/Wed/Fri or Mon/Tue/Thu/Fri). Both renew expired blocks at the next eligible review.
- Repeat keeps the original plan. Accept takes reductions first for one cycle and then restores the previous plan. Otherwise it takes proposed minimum, rest and set increases plus one offered variation when available. A weight check stays advisory.
- Responses follow the original slot position and range even after swaps. External weight is a constant test input of 20 kg where applicable. Default readiness is 4/5 and effort 6/10. RIR means repetitions in reserve. Neither extra work nor a new movement changes the scripted response.
- Minutes are estimates. The 101,708 planned set attempts count each side separately and include skipped work. The experiment tests decision rules and accumulated plan changes. It cannot estimate real training time, strength gains, fatigue, injury risk or the prevalence of these patterns.

## Checks that passed

- History and next-cycle review agreed in 28,838 matched comparisons for shared actions (raise, check, rest) referencing the same latest session and slot. Both use shared logic, so agreement alone cannot validate the decision.
- Disruption probes covered pain in week 4, a skipped day in week 6, missing pain answers in week 8, absence in weeks 10–13, stale evidence in week 14, a station change in week 17 and partial completion in week 18. Progression required comparable problem-free results with explicit pain answers. No offered variation replaced a protected main movement or targeted a flagged exercise.
- 91 temporary lighter cycles led to 86 verified restorations and five final-week cycles with no subsequent observation. Every original version stayed intact and every journal passed validation and a JSON backup round trip. Physical storage, device behavior and UI interactions require separate checks.

## Research context

[Autoregulation research](https://pubmed.ncbi.nlm.nih.gov/33312273/) and [accuracy of remaining-repetition estimates](https://pubmed.ncbi.nlm.nih.gov/34542869/) inform the mixed-feedback probe. [Exercise variation research](https://pubmed.ncbi.nlm.nih.gov/35438660/) motivates checking stability. [RP Hypertrophy](https://rpstrength.com/pages/hypertrophy-app) provides a product comparison for collecting feedback on training demands. The proposed thresholds and cooldown are product hypotheses. Validate them against consented training logs, actual session durations and user decisions before automating changes.
