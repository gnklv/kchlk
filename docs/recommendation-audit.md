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

The 365 matched pairs produced 730 journals, 54,200 sessions, 18,564 reviews and 337,094 planned attempts across 44 distinct exercises. All 116,614 matched history and cycle checks agreed. There were no estimated overruns, immediate reversals or conflicting increases under repeated adverse feedback. There were 70 recovery notices and 171 day-level prompts to review rest manually. The compact 24-week replay retained the same totals and paired results as the previous audit.

## Follow-up on cumulative volume and constrained rest

Compared with commit `e699c2f` using identical initial selections, 182 runs, 11,454 sessions and 4,264 reviews. Only steady and lateDrop changed their accepting-policy aggregates. The Berlin and New York traces matched byte for byte.

Under steady feedback, accepted additions fell from 22 to 8. Each side counts separately. The estimates below cover one full cycle in week 24 for the accepting profiles.

| Profile | Initial attempts | Previous week 24 | New week 24 | Estimated minutes before → after |
| --- | ---: | ---: | ---: | ---: |
| balanced | 30 | 34 | 32 | 120 → 114 |
| glutes | 34 | 43 | 36 | 147 → 126 |
| short | 18 | 24 | 20 | 90 → 78 |
| split | 40 | 43 | 42 | 153 → 150 |

In tight × lateDrop, the final sets fell short from week 4 onward. At review 6 the accepting branch chose one fewer set on one exercise each day and longer rests on all nine slots. From week 7 onward planned attempts fell from 24 to 21 per cycle. All three sessions remained within 30 minutes. Across the entire simulation, accepted rest increases rose from 176 to 185. Deferred rest changes fell from 171 to 18. This count excludes manual reviews. The script continued to force low reps regardless of rest, so weeks 9–24 each produced three day-level prompts for manual review (48 total). The simulation cannot establish whether longer rests resolve the shortfall.

The simulation checks the cumulative ceiling, one increase per block, trade size, rest increase and two-set floor. Across all runs there were zero time overruns, immediate swap reversals, conflicting increases under repeated adverse feedback or mismatches in 28,838 shared comparisons. There were 84 swaps, up from 83, as fewer increases took precedence over rotation.

## Follow-up with position history

Compared the same 182 runs and 11,454 logged sessions with commit `8b46a63`. The simulator independently remembers each accepted replacement at a fixed day and position. It checks every new offer against the two previous movements and the block in which the last change was accepted. The simulation keeps positions fixed. Separate unit tests cover edits and reordering.

| Metric | Before | After |
| --- | ---: | ---: |
| Accepted variations | 111 | 83 |
| Returns to the immediately preceding movement | 51 | 0 |
| Runs accepting at least one variation | 50 | 50 |
| Distinct exercises in plans and accepted variations | 38 | 40 |
| Over-budget days | 0 | 0 |
| Conflicting progression offers after repeated adverse ratings | 0 | 0 |

Before the change, 24 reversals came after four weeks, 14 after six and 13 after eight. Excluding the last two movements alone removed all reversals but left 89 changes. In the steady beginner example the shoulder press still changed at weeks 4, 8 and 12. Protecting a newly changed position at the next boundary spaced these changes to weeks 4, 12 and 20. The machines-only example made one change instead of five.

Accepted target, rest and set changes were identical in aggregate, as were estimated minutes, recovery notices and temporary lighter cycles. The 28,838 matched comparisons still had zero discrepancies. These results measure recommendation stability over 24 weeks. They do not establish an optimal rotation frequency.

## Follow-up with a per-session time limit

Compared the 24-week simulation at `2fdbac0` with the same profiles, dates, scripted responses and 11,454 logged sessions. The accepting policy now uses the same **Keep changes that fit** selection as the cycle review. Only one of 182 runs changed its weekly decisions (tight × lateDrop, accepting). The other 181 traces matched after excluding the new deferred-change log.

| Measure | Before | After |
| --- | ---: | ---: |
| Estimated sessions above the profile limit | 57 | 0 |
| Longest session in tight × lateDrop | 37 min | 30 min |
| Accepted rest increases across all runs | 194 | 176 |
| Planned attempts across all runs | 101,910 | 101,910 |
| Recovery notices | 210 | 210 |
| History and cycle disagreements | 0 | 0 |

The tight profile retained the original rest periods and saved 381 estimated minutes across the 24 weeks. The same nine suggested increases were deferred at 19 consecutive reviews (171 decisions). Repeated shortfalls remain unresolved in this scenario. A time limit cannot establish whether the original rest was sufficient. Validate actual durations and consider a manual volume review when longer rest repeatedly fails to fit.

## Follow-up with shared feedback rules

Compared the simulation in commit `8c55b81` with repeat-v6. Both used identical initial choices, 182 journals and 11,454 logged sessions. The six scenarios outside conflict retained every original aggregate metric under both policies. The following results cover the 13 accepting profiles in conflict over 24 weeks.

| Decision | Baseline | repeat-v6 |
| --- | ---: | ---: |
| Higher minimum for reps or seconds | 389 | 0 |
| Review at the top of the range | 755 | 0 |
| Explicit feedback hold | 0 | 2,565 |
| Accepted swaps | 24 | 3 |

Holds can recur every week while the target stays unchanged. They are not unique prevented increases. Across both policies, offers to raise, check or add a set after two sessions with both adverse ratings fell from 3,709 to zero. The 28,838 matched comparisons now include holds and still show zero discrepancies. All 91 lighter cycles and 86 restorations were preserved.

The scripted dates and ratings triggered no additional live-only vetoes. To isolate those checks, the runner also probed 4,333 eligible active exercise hints twice each without saving changes. Setting current readiness to 2 and separately returning one day after the last exposure each suppressed the increase and the load shortcut in every probe. These are counterfactual checks, not additional sessions.

The Berlin and New York JSON traces matched byte for byte. This run still had 57 over-budget sessions. Swap reversals still occurred 51 times in 112 accepted swaps. The change in swaps reflects fewer eligible cycles under conflicting feedback. The rotation algorithm itself is unchanged.

The original baseline findings below describe the engine at `b5cc3b0` using the runner introduced in `8c55b81`.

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

13 runnable profiles × 7 response patterns × 2 policies yielded 91 matched pairs, 182 journals, 11,454 logged sessions and 4,264 reviews. Initial plans and optional replacements used 38 distinct exercises. The separate catalog replay covers all 100. The two unmatched profiles now have explicit alternatives. The machine-only request can preview Stations on two days. The floor-only request can preview Dumbbell basics if dumbbells and the listed supports are available. Neither is counted as an exact match.

- Calendar starts Monday 6 January 2025 and ends Sunday 22 June. Both policies save the scheduler preview and execute on fixed weekdays (Mon/Thu, Mon/Wed/Fri or Mon/Tue/Thu/Fri). Both renew expired blocks at the next eligible review.
- Repeat keeps the original plan. Accept takes reductions first for one cycle and then restores the previous plan. Otherwise it takes proposed minimum, rest and set increases plus one offered variation when available. A weight check stays advisory.
- Responses follow the original slot position and range even after swaps. External weight is a constant test input of 20 kg where applicable. Default readiness is 4/5 and effort 6/10. RIR means repetitions in reserve. Neither extra work nor a new movement changes the scripted response.
- Minutes are estimates. The 101,910 planned set attempts count each side separately and include skipped work. The experiment tests decision rules and accumulated plan changes. It cannot estimate real training time, strength gains, fatigue, injury risk or the prevalence of these patterns.

## Baseline paired results

Totals across 13 profiles per row. Changes count accepted slot decisions. Minutes and attempts are differences over the full period against repeat. Repeat totals are 28,656 minutes and 7,464 attempts per scenario except disruption (23,880 and 6,220).

| Response | Accepted changes | Swaps | Δ minutes | Δ attempts |
| --- | --- | ---: | ---: | ---: |
| steady, minimum reps with one extra RIR | 22 added sets | 29 | +870 | +290 |
| progress, gradual gains then upper bound from week 19 | 389 higher minima | 24 | 0 | 0 |
| strain, zero RIR and low readiness with high effort in weeks 3–5, 11–12 and 19–20 | 333 set reductions | 15 | −1,050 | −333 |
| alternating, zero RIR for three weeks per block with separate high effort and low readiness weeks | 55 set reductions | 15 | −167 | −55 |
| conflict, progress with readiness 2/5 and effort 9/10 throughout | 389 higher minima | 24 | 0 | 0 |
| disruption, interrupted progress and incomplete data | 378 higher minima | 6 | 0 | 0 |
| lateDrop, below minimum after the first set on bilateral rep work from week 4 | 194 rest increases | 20 | +3,431 | 0 |

## Baseline findings and regression cases

1. **High priority — mixed feedback.** Every weekly offer count by reason matched between progress and conflict in all 13 accepting profiles. There were 389 increases in the lower bound for reps or seconds and 755 prompts to check load, even after two consecutive poor ratings. The [exercise rule](../src/training/progression.ts) and block feedback need a shared decision for conflicting signals. Test that two poor ratings prompt an explicit review on both surfaces, preserve the target by default and explain why. Keep an isolated difficult day distinct. Check recovery of normal guidance when feedback improves.
2. **High priority — duration.** For tight × lateDrop, all nine rest intervals increased after weeks 5 and 7. The three 30-minute sessions became 34 minutes in week 6 and 37 in week 8 through week 24. This accounts for all 57 over-budget days. Evaluate the combined [next cycle](../src/programs/nextCycle.ts) edit against the profile budget, show the affected days and allow partial acceptance. Preserve rest unless the user edits it.
3. **Medium priority — repeated swaps.** 63 of 133 accepted swaps returned to the preceding exercise at the same day and position after 4, 6 or 8 weeks (31, 16 and 16 cases). In new × steady, seated dumbbell shoulder press changed to standing in week 8, back in week 12, then reversed again in weeks 16 and 20. Test a [variation](../src/programs/domain/variation.ts) cooldown based on recent replacements at that position. Allow keeping the current movement when eligible alternatives are exhausted.
4. **Monitor accumulated volume.** In steady, glutes rose from 34 to 43 weekly attempts and 120 to 147 minutes. Short rose from 18 to 24 attempts and 72 to 90 minutes. Show cumulative changes across blocks and reassess before another addition. These examples alone cannot establish excessive volume.
5. **Recheck recovery after logging.** No forecast spilled into the following week. On the forecast dates 210 notices appeared after other sessions had been logged (108 repeat, 102 accept). Logged intensity can change the estimate. Test an optional reschedule from the notice without silently changing dates.

## Checks that passed

- History and next-cycle review agreed in 28,838 matched comparisons for shared actions (raise, check, rest) referencing the same latest session and slot. Both use shared logic, so agreement alone cannot validate the decision.
- Disruption probes covered pain in week 4, a skipped day in week 6, missing pain answers in week 8, absence in weeks 10–13, stale evidence in week 14, a station change in week 17 and partial completion in week 18. Progression required comparable problem-free results with explicit pain answers. No offered variation replaced a protected main movement or targeted a flagged exercise.
- 91 temporary lighter cycles led to 86 verified restorations and five final-week cycles with no subsequent observation. Every original version stayed intact and every journal passed validation and a JSON backup round trip. Physical storage, device behavior and UI interactions require separate checks.

## Research context

[Autoregulation research](https://pubmed.ncbi.nlm.nih.gov/33312273/) and [accuracy of remaining-repetition estimates](https://pubmed.ncbi.nlm.nih.gov/34542869/) inform the mixed-feedback probe. [Exercise variation research](https://pubmed.ncbi.nlm.nih.gov/35438660/) motivates checking stability. [RP Hypertrophy](https://rpstrength.com/pages/hypertrophy-app) provides a product comparison for collecting feedback on training demands. The proposed thresholds and cooldown are product hypotheses. Validate them against consented training logs, actual session durations and user decisions before automating changes.
