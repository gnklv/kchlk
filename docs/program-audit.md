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

The [template tests](../src/programs/starterPrograms.test.ts) exercise both editions across three goals and three experience levels. They compare the estimates against simulated live timers. The [cycle replay](../src/programs/cycleSimulation.test.ts) covers 162 combinations, each with two scripted journals across 24 calendar weeks. Tests check exact equipment, pain exclusions and manual saves.

The [ACSM position stand](https://pubmed.ncbi.nlm.nih.gov/41843416/) informs the separation of strength and muscle goals. The [variation review](https://pubmed.ncbi.nlm.nih.gov/35438660/) supports examining deliberate variation. Neither verifies these routines or makes exercises interchangeable. The four movement counts are a product check. They do not establish balanced muscle volume or recovery.

Before releasing recommendations, obtain specialist feedback on execution and dosage. Time actual sessions, including warm-ups, station queues and adjustments. Record exertion, pain and next-session readiness. Prioritize the short strength sessions and unsupported rows on hinge days.

## Paired cycle replay

The [cycle simulation](../src/programs/cycleSimulation.test.ts) covers nine routines × two editions × three goals × three experience levels. Each of the 162 cases runs a repeat journal and an acceptance journal over 24 weeks. The script checks that reductions last one cycle and that the original version stays intact. It also covers skipped and partial sessions, changes in rest and possible plateaus.

```sh
VITE_SIM_REPORT=1 pnpm exec vitest run src/programs/cycleSimulation.test.ts --silent=false
```

These are scripted checks. The [recommendation audit](recommendation-audit.md) separately tests Auto ranking and longitudinal decisions.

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

## Remaining checks

- Confirm actual equipment, attachments and station availability. Try a missing station and a temporarily occupied one separately.
- Check the exact exercise, load basis, station and side before using a prior result. Verify assisted and timed movements separately.
- Compare the paper weeks with actual gym sessions and record the version tested. Keep specialist review separate from structural catalog coverage.
