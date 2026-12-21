# Program readiness audit

See the [Auto selection audit](auto-selection-audit.md) for the 6,048 profile combinations and the paired replay of all 100 exercises.

## Current starter audit

The [starter menu](../src/programs/starterCatalog.ts) contains two fixed editions of each routine. The picker opens in Auto. These tables cover the two fixed menus before equipment substitutions, history adjustments or optional additions. Twelve exercises from the [54 additions](variant-review.md) appear in these alternatives. Neither edition confers approval for generated weeks or exercise replacements. Existing journal revisions contain the selected slots and need no migration.

### Timing and movement coverage

Each slash separates training days. The first two time columns use a beginner building muscle. The third uses a regular lifter pursuing strength. All estimates are minutes before optional volume changes. Attempts count each side separately. A change in attempts does not measure a change in stimulus. The last column counts days with a press, pull, knee-dominant movement and posterior-chain movement in that order. A group counts at most once per day.

| Routine | Original | Alternate | Alternate strength | Weekly attempts, original → alternate | Alternate movement days |
| --- | --- | --- | --- | --- | --- |
| Gym foundations | 42/36 | 36/36 | 53/53 | 22 → 20 | 2/2/2/2 |
| Full body | 30/30/30 | 30/30/30 | 45/45/45 | 24 → 24 | 3/3/2/2 |
| Glute focus | 36/42/42 | 36/42/36 | 49/53/49 | 34 → 32 | 2/2/2/2 |
| Upper/lower · bench | 30/24/30/30 | 30/24/30/30 | 45/37/45/45 | 30 → 30 | 2/2/2/2 |
| Dumbbell basics | 36/42 | 30/36 | 45/53 | 22 → 18 | 2/2/2/2 |
| Short sessions | 30/30/24 | 24/24/24 | 29/29/29 | 22 → 18 | 3/2/2/2 |
| Dumbbell upper/lower | 36/30/30/30 | 30/24/30/30 | 49/37/49/45 | 34 → 30 | 2/2/2/2 |
| Barbell basics | 24/24/24 | 24/24/30 | 37/37/45 | 18 → 20 | 3/2/2/2 |
| Machines and cables | 30/30 | 30/30 | 45/45 | 16 → 16 | 2/2/2/2 |

### Decisions and trade-offs

- **Gym foundations.** The original single-arm row extends day one. Supported presses and rows remove the bench and even out the time estimates. Confirm five station or attachment requirements, including a neutral handle.
- **Full body.** The original repeats bench and cable work. Floor presses, supported machine rows, a supinated pulldown and reverse crunches keep the schedule. Check floor space, shoulder range and pelvic motion during review.
- **Glute focus.** Retain hip thrusts and the Romanian hinge as leads. Forward lunges still count each leg. Seated abduction counts one bilateral attempt. Check the new station, stepping space and balance.
- **Upper/lower · bench.** Keep both bench practices and lower sessions. Supported assistance work removes dumbbells but adds station dependencies. Track each machine separately.
- **Dumbbell basics.** The original needs a flat bench. Floor presses and unsupported two-arm rows remove this dependency. Check trunk fatigue when a row and a hinge share a day.
- **Short sessions.** Bilateral rows keep every initial estimate under 30 minutes, even at 180 seconds of rest. The 29-minute case leaves little room for setup delays. Do not shorten rest to force a fit.
- **Dumbbell upper/lower.** Retain the bench for single-arm rows. Include hammer curls, calf raises, a floor press and forward lunges. Calf work takes one of the original lunge positions, reducing unilateral practice.
- **Barbell basics.** The original has three bench exposures and one hinge day. The alternate has two bench exposures, one strict overhead press and two hinge days. Day three gains one slot. Check rack access and fatigue around unsupported rows.
- **Machines and cables.** The original uses flyes without a press. The machine-only edition includes horizontal and vertical presses and two supported rows. It loses vertical pulling and needs five specific machines. Keep both editions visible.

### Validation boundaries

The [template tests](../src/programs/starterPrograms.test.ts) exercise both editions across three goals and three experience levels. They compare the estimates against simulated live timers. The [cycle replay](../src/programs/cycleSimulation.test.ts) covers 162 combinations, each with two scripted journals across 24 calendar weeks. Tests check exact equipment, pain exclusions and manual saves. The historical measurements below describe the original edition only.

The [ACSM position stand](https://pubmed.ncbi.nlm.nih.gov/41843416/) informs the separation of strength and muscle goals. The [variation review](https://pubmed.ncbi.nlm.nih.gov/35438660/) supports examining deliberate variation. Neither verifies these routines or makes exercises interchangeable. The four movement counts are a product check. They do not establish balanced muscle volume or recovery.

Before releasing recommendations, obtain specialist feedback on execution and dosage. Time actual sessions, including warm-ups, station queues and adjustments. Record exertion, pain and next-session readiness. Prioritize the short strength sessions and unsupported rows on hinge days.

## Historical baseline

Snapshot of the 46 variants at `ef4c19e`. Scope is healthy adults training in a gym. This is a desk review by Codex and research agents, pending external review. The examples test product requirements. They are neither individual prescriptions nor enabled plans. See the [register](exercise-register.md), [evidence policy](methodology.md) and [scenario tests](../src/exercises/library/programCoverage.test.ts).

The [program engine design](program-engine.md) translates these findings into proposed contracts and acceptance tests.

## Decision

Prototype a planner against a confirmed inventory. Keep automatic assignment off. Every variant currently has `review: "pending"`. Even after review, eligibility needs an explicit decision, a playable demonstration and compatible logging. The profile defaults to all six gear categories and cannot confirm any of the 25 support types. Ask about missing details only when they affect the proposed week. Distinguish unknown, unavailable and temporarily occupied.

## Coverage

Count each variant once under its manifest family. Seven weekly slots form a product stress test. They do not define a universal training requirement or an equivalence class.

| Slot | Variants | Constraint or counterexample |
| --- | ---: | --- |
| Knee dominant | 6 | Three squats, two lunges and a sled press. A single-leg slot also needs side tracking. |
| Hip hinge | 3 | Two Romanian deadlifts and one conventional pull. The latter starts on the floor. A hip thrust cannot replace hinge practice. |
| Horizontal press | 4 | All require a flat or incline bench. Barbell variants also need a rack. A chest fly misses elbow extension. |
| Horizontal pull | 4 | Two dumbbell rows need a bench. A cable row needs its station. A bent-over barbell row removes chest support. |
| Vertical press | 2 | Both require dumbbells. Only one works without a backrest. |
| Vertical pull | 3 | Stack, bodyweight or assistance. A straight-arm pulldown misses the elbow-flexion component. |
| Trunk | 3 | Crunches use reps. Planks use seconds. Only the side plank requires a support side. |

The other 21 variants cover elbow flexion (4), elbow extension (3), supported hip extension (2), shoulder abduction (2), knee flexion (2), plantar flexion (2), horizontal adduction (2), knee extension (1), shoulder extension (1), hip abduction (1) and horizontal abduction (1). Eight of 22 families have one variant. A singleton matters when a required task has no acceptable alternative.

All variants have a primary muscle and disjoint role lists. This checks data consistency only. Bench presses list triceps as primary alongside pectorals but rank for chest. Reverse fly ranks for back and shoulders with posterior deltoid primary. Calf raises differ in knee position and primary muscles. A shared priority, illustrated region or family alone cannot determine direct weekly sets.

### Inventory stress tests

32 of 46 entries declare supports, including the pull-up bar repeated as a gear category. Resolve that duplicate from a single answer. A category match alone leaves real setup requirements unresolved.

| Confirmed setup | Structurally available | Missing weekly slots |
| --- | ---: | --- |
| All equipment and supports | 46 | None before review |
| Dumbbells, floor | 10 | Both horizontal slots and vertical pull |
| Dumbbells, floor, flat bench | 14 | Vertical pull |
| Above plus cable with pulldown station only | 15 | None |
| All machine stations and floor, no cables or free weights | 13 | Both horizontal slots, vertical press and hinge |
| Floor only | 3 | All except trunk |

These counts include manual demonstrations. For example, a pull-up bar can fill the vertical pull slot only for someone able to perform that variation. If ability is unknown, offer confirmation or a scalable alternative. Do not invent assisted equipment.

## Starter template checks

The [template tests](../src/programs/starterPrograms.test.ts) cover nine templates, three goals and three experience levels. Each of the 81 combinations must yield a valid editable program with unique exercises per day and a time estimate matching simulated attempts, rests and transitions. These checks do not measure actual gym time.

| Template | Days | Upper press | Upper pull | Squat, lunge or leg press | Hip extension or leg curl |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gym foundations | 2 | 2 | 2 | 2 | 2 |
| Full body | 3 | 3 | 3 | 2 | 2 |
| Glute focus | 3 | 2 | 2 | 2 | 2 |
| Upper/lower · bench | 4 | 2 | 2 | 2 | 2 |
| Dumbbell basics | 2 | 2 | 2 | 2 | 2 |
| Short sessions | 3 | 3 | 2 | 2 | 2 |
| Dumbbell upper/lower | 4 | 2 | 2 | 2 | 2 |
| Barbell basics | 3 | 3 | 2 | 2 | 1 |
| Machines and cables | 2 | 0 | 2 | 2 | 2 |

A day contributes at most once per column. Barbell basics has one hinge day. Machines and cables includes chest flyes on both days, with no upper-body press or direct elbow extension. Leg curls and hinges share a column for scanning and have different mechanics. These counts do not establish muscle-specific exposure or program quality.

The [ACSM overview](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/) informs the broad movement review. [Plotkin et al.](https://pubmed.ncbi.nlm.nih.gov/36199287/) studied progression using load or repetitions. Neither validates KCHLK’s calendar-day rule, rep thresholds or individual prescriptions. [Fitbod’s explanation of workout selection](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) offers a product comparison for using history, equipment and preferences.

## Paired cycle replay

Run the [simulation](../src/programs/cycleSimulation.test.ts) with:

```sh
VITE_SIM_REPORT=1 pnpm exec vitest run src/programs/cycleSimulation.test.ts --silent=false --reporter=verbose
```

The matrix crosses nine routines, three goals and three experience levels. Each of 81 cases runs two independent journals. One repeats the original plan. The other accepts eligible suggestions, prioritizes a grouped deload and explicitly selects its parent plan at the next review. The test also checks that changing profile sex alone leaves the initial prescription unchanged. No sex-based response model is assumed. The dumbbell, barbell and station templates use restricted gear. Other templates assume full inventory.

Each replay spans 24 calendar weeks with 20 cycles, one skipped day and one partial session. This yields 9,198 synthetic sessions across 162 journals. The clock advances in local calendar days. Days within a week follow the template order with two days between starts. Week 1 starts on Monday. This fixed schedule isolates cycle review from automatic scheduling. The same scripted responses apply to corresponding sets in both arms. The constant positive load is a comparison fixture.

| Weeks | Script and expected checks |
| --- | --- |
| 1–4 | Stable reps at the lower target, stable reserve. Inspect possible plateaus only for comparable exposures. |
| 5–6 | One extra rep with target reserve. Accept a higher minimum in the intervention arm. |
| 7–8 | Later sets fall below target. Extra rest can increase planned time. |
| 9–10 | In-range reps, zero reserve, readiness 1/5 and effort 9/10. Inspect reductions and grouped eligibility. |
| 11–12 | Compare the lighter week and the next plan. Flag pain on one exercise at the end of week 12. |
| 13–17 | Four weeks without sessions, then return. Require stale evidence to block progression independently of the pain flag. |
| 18–20 | Resume, omit pain feedback, then switch machine labels. |
| 21–24 | Skip one day, stop another early, then complete two weeks at the upper target. Check the review prompt. |

The report prints template, level, goal and the eight numeric columns below. This extract uses beginner / muscle. Counts refer to planned exercise slots. Times are estimated weekly minutes, including setup and transitions.

| Template | Plateau W4 | Rest W8 | Reduce W10 | Grouped slots W10 | Repeat | W10 | W11 | W12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| foundation | 8 | 8 | 8 | 8 | 78 | 86 | 58 | 86 |
| full | 10 | 10 | 10 | 10 | 90 | 100 | 66 | 100 |
| glutes | 10 | 10 | 10 | 10 | 120 | 130 | 95 | 130 |
| bench | 12 | 12 | 12 | 12 | 114 | 126 | 84 | 126 |
| pair | 7 | 7 | 7 | 7 | 78 | 85 | 60 | 85 |
| express | 7 | 7 | 7 | 7 | 84 | 91 | 66 | 91 |
| split | 7 | 7 | 7 | 7 | 126 | 133 | 109 | 133 |
| barbell | 9 | 9 | 9 | 9 | 72 | 81 | 48 | 81 |
| stations | 8 | 8 | 8 | 8 | 60 | 68 | 40 | 68 |

Across 81 paired cases, 54 offered reductions. The 27 returning cases start at one set. All 54 eligible cases now offered a grouped deload across the nine templates, up from 24 cases across four templates in the first replay. All 54 restored the exact prior prescription on explicit selection. Longer rest added up to 16 minutes per week across the matrix.

The first replay exposed two restrictions. Timed holds prevented grouping in four templates. Repeated movements obscured earlier slots in the week. The revised review preserves comparable, pain-free holds and evaluates repeated lifts by their scheduled slot. Each plateau count describes slots, so three bench flags can refer to one exercise on three different days.

**Field decision.** Check whether users understand one cycle versus a lasting edit and whether the time estimate fits their gym. The [ACSM overview](https://pubmed.ncbi.nlm.nih.gov/41843416/) and [deloading consensus](https://pubmed.ncbi.nlm.nih.gov/37730925/) provide context. The script tests software behavior only. It cannot establish training outcomes or validate thresholds.

### Field record

Use one row per actual session from the paper weeks below. Start the stopwatch at setup and stop after the last set. Record waiting and pauses separately. Compare like-for-like elapsed time before revising estimates. Leave missing observations blank.

| Template / day / version | Planned min | Elapsed min | Queue / pause min | Completed / planned attempts | Changes and reason | Effort / next readiness | Reviewer and date |
| --- | ---: | ---: | --- | --- | --- | --- | --- |
| | | | | | | | |

For each demonstration, record exercise ID, model, view, equipment contact, start and end positions, joint path, highlighted muscle, observed issue and reviewer decision. Start with week A. Specialist sign-off and physical timing are pending.

## Three paper weeks

Use nonconsecutive days for A and B. C uses Monday, Tuesday, Thursday and Friday. Each number is a working-set count, per side where indicated. The ranges, rest and time allowances below are hypotheses for usability tests. Start with a manageable effort, leave a few repetitions in reserve and allow more rest or fewer sets. Never calculate a starting load from sex, height or body mass.

For each session allow 8 minutes for setup and warm-up, at least 1 minute per logged set and 2 minutes of rest between attempts in A and B, 3 in C. Each 2-minute exercise change overlaps the preceding rest. Count the longer interval once. Exclude rest after the final attempt. Count each side as a separate timed effort, including the rest allowance. Extra warm-up sets, coaching and equipment queues may use the remaining buffer. Recheck the budget when a replacement changes the number of sides. These estimates need a stopwatch trial.

### A · Beginner, balanced, 2 × 45 min

Dumbbells, floor, flat bench and pulldown station. Use 8–12 reps or a 15–25 second hold.

| Day | Ordered work | Logged sets | Minutes |
| --- | --- | ---: | ---: |
| Mon | Goblet squat 2, flat dumbbell press 2, single-arm dumbbell row 2 per arm, dumbbell Romanian deadlift 2, forearm plank 2 | 12 | 42 |
| Thu | Dumbbell Romanian deadlift 2, lat pulldown 2, standing dumbbell shoulder press 2, goblet squat 2, flat dumbbell press 2 | 10 | 36 |

The first day has little slack. For a 30-minute cap, report the conflict and ask whether another day or a smaller scope is possible. Dropping the only horizontal pull silently would invalidate this test.

### B · Regular, muscle growth with glute emphasis, 3 × 60 min

A plus barbell, pad, low row station, seated leg curl station, low pulley and ankle cuff. Use 8–12 reps for compound movements, 10–15 for accessories and 20–30 seconds for holds.

| Day | Ordered work | Logged sets | Minutes |
| --- | --- | ---: | ---: |
| Mon | Barbell hip thrust 3, goblet squat 2, seated leg curl 2, flat dumbbell press 2, seated cable row 2 | 11 | 39 |
| Wed | Standing dumbbell shoulder press 2, lat pulldown 2, flat dumbbell press 2, seated cable row 2, side plank 2 per side | 12 | 42 |
| Fri | Dumbbell Romanian deadlift 3, reverse lunge 2 per front leg, cable hip abduction 2 per leg, forearm plank 2 | 13 | 45 |

Two lower-body days, one upper-body day and a second exposure to pressing and rowing on Monday. The thrust, squat, hinge and lunge supply 10 candidate glute-maximus sets per side across the week, subject to review. Keep the two abduction sets per side separate. Four logged lunge entries mean two sets per leg.

### C · Regular, strength with bench emphasis, 4 × 60 min

Barbell, rack, flat bench, dumbbells, floor, pulldown and low row stations. Use 4–6 reps for bench press and squat, 6–10 for other lifts and 20–30 seconds for holds.

| Day | Ordered work | Logged sets | Minutes |
| --- | --- | ---: | ---: |
| Mon | Barbell bench press 3, seated cable row 3, standing dumbbell shoulder press 2, lat pulldown 2 | 10 | 45 |
| Tue | Barbell squat 3, barbell Romanian deadlift 3, forearm plank 2 | 8 | 37 |
| Thu | Barbell bench press 3, lat pulldown 3, standing dumbbell shoulder press 2, seated cable row 2 | 10 | 45 |
| Fri | Barbell squat 3, barbell Romanian deadlift 3, side plank 2 per side | 10 | 45 |

The two bench days preserve one comparison key. A dumbbell press can preserve a general press slot when the rack is busy, but cannot satisfy a barbell-specific practice request or inherit its weight.

## Research decisions to test

Abstract-level synthesis and published guidance. The exact weeks above have not been studied. Track each proposed rule separately under the [methodology](methodology.md) before adoption.

| Evidence | Product hypothesis and limit |
| --- | --- |
| [ACSM 2026](https://pubmed.ncbi.nlm.nih.gov/41843416/) reviewed 137 systematic reviews in healthy adults. [Currier et al.](https://pubmed.ncbi.nlm.nih.gov/37414459/) compared combinations of frequency, sets and load. | Start with repeated weekly exposure to major groups. Prioritize the target lift early for strength. Heavier work tends to favor maximal strength. Higher weekly volume, around 10 or more sets per muscle, can favor growth. Avoid a mandatory minimum for beginners or a required maximum test. |
| [Ramos-Campo et al.](https://pubmed.ncbi.nlm.nih.gov/38595233/) found comparable strength and growth from full-body and split routines at equal volume. | Choose the schedule to fit time and preferences. A, B and C differ in volume and cannot establish superiority. |
| [Refalo et al.](https://pubmed.ncbi.nlm.nih.gov/40028215/) found similar relative muscle growth across sexes. [Roberts et al.](https://pubmed.ncbi.nlm.nih.gov/32218059/) reported differences in relative upper-body strength gains. | Hold goal, ability, history and inventory constant and swap sex or illustration. Keep the same proposed week and load. Track whether recommendations fit different groups. No fixed sex multiplier. |
| [Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/) found diminishing returns and support for separating direct and indirect volume in predominantly male samples. | Keep direct, indirect and stabilization work separate. Test fractional accounting independently before showing any totals. Avoid deriving contribution from muscle colour. |
| [Progression trial](https://pubmed.ncbi.nlm.nih.gov/38286426/) compared more weight with more reps in early training. | Test adding reps first. After two comparable exposures at the top of the range with manageable effort, offer the smallest confirmed step. This threshold is a design choice. Missing effort or an unknown step means ask or repeat. |

## What blocks a reliable recommendation

1. **Inventory.** Confirm supports and required attachments. Preserve unknown for existing profiles. A missing rack is different from a busy rack. Explain each rejection and allow a one-day substitution.
2. **History.** The journal has 15 per-dumbbell, 10 total-bar, 13 stack, 3 added-plate, 2 reps-only, 2 timed and 1 assisted variant. Seven require a side. The [single-arm curl](../src/exercises/library/dumbbellBicepsCurl/manifest.ts) now records the working arm. Earlier results with unknown side remain visible and cannot establish per-arm records.
3. **Comparison.** Match variant, setup, load basis and side. More assistance makes an assisted pull-up easier. Never transfer stack kilograms to counterweight. Advance a hold in seconds. Preserve 30 seconds right and 20 left as separate observations. A skipped set is unknown performance.
4. **Review.** Begin with the seven distinct variants in A, then expand to B and C. Require explicit eligibility, compatible history and a working demo. Test missing review and absent animation separately. Surface unmet requirements rather than auto-filling with a different movement.
5. **Expansion.** First consider push-ups and a bilateral unsupported dumbbell row to recover both horizontal slots without a bench. A vertical pull would still need suitable equipment. For machine-only gyms, prioritize chest press, supported row and overhead press, then reassess the missing hinge. Validate demand before commissioning animations.
