# Catalog expansion and variant selection

Implementation status. All 54 additions are available for manual logging. The [register](exercise-register.md) maps each to its permanent ID. Small complete groups use inline controls, including a third Smith machine column for both bench positions. Larger and irregular groups use the list. Quick technique and history views retain the recorded variant. See [review notes](expansion-evidence.md) for limitations.

Original design proposal against the [46 live demonstrations](exercise-register.md) at `72fefd7`. Queue positions in this document refer to the original proposal and are independent of stable exercise IDs.

## Start with a choice people already have

A lifter opens a prescribed barbell bench press. The rack is busy. They want to preview the dumbbell version, see the weight per hand and decide whether to change today's workout. Browsing must leave the original prescription and its results intact.

| Bench | Barbell, kg including bar | Dumbbells, kg each |
| --- | --- | --- |
| Flat | `barbellBenchPress` | `dumbbellBenchPress` |
| Incline | `inclineBarbellBenchPress` | `inclineDumbbellBenchPress` |

The [solver](../src/exercises/families/benchPress.ts) depicts the incline at 30°. The recorded ID only establishes an incline. Do not assign an exact angle to past workouts. The four entries share muscle roles today.

### Two phone interactions to test

- **A. List.** Keep the full animation area. Show a variant count beside the equipment and open a bottom sheet with exact names, units and the active checkmark. Add required equipment where it distinguishes similar movements. Return focus to the opener. This is the default proposal for irregular sets of choices.
- **B. Inline.** Show implement and bench position in two rows. Switching one keeps the other. Use this only when every displayed combination exists. Compare the cost in animation space with the faster direct comparison.
- **Both.** Preserve the character, viewing angle where supported, playback intent and corresponding movement phase. Respect reduced motion. When timelines differ, map phase and progress or use the new movement's starting pose. Reload the title, weight label, favorite, notes, history and add action together. When the new motion cannot load, retain the previous selection and offer retry. Ignore late responses to superseded selections.
- **Task.** Starting at flat barbell, find incline dumbbells, name the weight unit, return to the original and add it. Record taps, incorrect additions, mistaken units and whether the grip stays visible at 320 px. Repeat with keyboard, both languages and themes. For A, target two taps to select any alternative. For B, target one tap to change a single attribute. Reject either if users confuse a preview with a workout change.

Keep individual tiles in search, favorites and the first browse release. Expand bilingual aliases on the exact IDs. Search and filter first, then rank. A later browse-only grouping experiment should open a matching member. Preserve scroll, query and focus on return. A constrained picker must intersect options with its caller's allowed IDs. The quick technique view and historical sessions stay on the recorded ID.

## Identity and data boundaries

| Decision | Owner | Examples |
| --- | --- | --- |
| How to draw a repetition | Reusable solver | Supported presses share pose logic |
| Which stimulus a program requests | Planning objective and exercise rules | Flat press can be more specific than horizontal press |
| Which versions to show together | Curated catalog group | Four bench presses, excluding push-ups |
| Which results can be compared | Exact ID and compatible result basis | Separate barbell and dumbbell records, station and side where applicable |
| Which details a lifter wants to remember | Personal setup or note | Seat pin, grip marking or bench notch |
| What the viewer displays | Presentation state | Character, view, speed and highlights |

1. Add a typed catalog projection over the [registry](../src/exercises/library/index.ts). Declare valid rows explicitly, keyed by exact ID with equipment and bench attributes derived where possible. Validate unique membership and combinations. Leave singletons alone. No persisted group key, second exercise registry or database migration for the pilot.
2. Keep the [manifest](../src/exercises/library/manifest.ts) family and planning revision stable for a UI change. Preserve every ID, slug, favorite and historical reference. A new ID needs a reproducible execution difference that matters to technique or comparison. Do not mint IDs for aliases, every centimeter of grip or left versus right.
3. Use the existing [player](../src/catalog/ExercisePlayer.vue) with an explicit ID transition. Its setup and initial camera are captured at creation. Key the player by ID or rebind all ID-dependent state. Preserve the lazy motion boundary. Never load all variants to show a menu.
4. Keep the program's original ID until the user confirms a replacement. Do not transfer completed sets, weights or records. Show comparable results for the target or an empty state. Preserve existing gym and machine context. Leave automatic rotation off.
5. Gate new suggestions in [replacement discovery](../src/programs/domain/replacements.ts) before expanding the registry. The [compatibility predicate](../src/programs/domain/programState.ts) is broader than a specific training objective. Preserve existing saved replacements and freeze the current suggestion baseline in tests. New IDs should start outside suggestion lists until explicitly evaluated. Independent planning approval still applies. Preserve the original starters when adding optional manual editions.

## Expansion queue

Use [inventory coverage](program-audit.md#inventory-stress-tests) and [fixtures](../src/exercises/library/programCoverage.test.ts) to decide when to proceed. Numbers below are queue positions only.

### Wave 1 · Six practical gaps

| # | Candidate | What it adds | Logging and review focus |
| --- | --- | --- | --- |
| 1 | Floor push-up | Horizontal push without a bench | Bodyweight reps. Check palm and toe contacts and trunk path. |
| 2 | Bilateral bent-over dumbbell row without support | Horizontal pull without a bench | Per hand. Check independent grips and trunk stability. |
| 3 | Seated selectorized chest press | Machine horizontal push | Stack and station. Establish handle path and seat reference. |
| 4 | Seated chest-supported selectorized row | Machine horizontal pull | Stack and station. Check chest pad and handle clearance. |
| 5 | Seated selectorized shoulder press | Machine vertical push | Stack and station. Review overhead range and back support. |
| 6 | Standing strict barbell overhead press from rack | Vertical push in a barbell setup | Total barbell. Check rack requirement, head clearance and bar path. |

Expected structural coverage if the new equipment is confirmed and the family mapping passes review:

| Inventory | Before | After | Remaining gap |
| --- | --- | --- | --- |
| Dumbbells and floor | 4/7 | 6/7 | Vertical pull |
| Machines and floor including all three new stations | 3/7 | 6/7 | Hinge |

These seven slots are a product stress test. A slot match does not authorize substitution or establish that a person can perform a movement. An unspecified machine inventory cannot stand in for the three new stations.

### Wave 2 · Twelve options for common setups

| # | Candidates | Decision to resolve |
| --- | --- | --- |
| 7–9 | Neutral close-handle pulldown, supinated straight-bar pulldown, low cable row with wide straight bar | Confirm baseline grips first, required handles and elbow paths |
| 10–12 | Rope pushdown, single-arm cable pushdown, seated EZ-bar preacher curl | Attachment, working arm and pad contact |
| 13–15 | Close-grip barbell bench press, dumbbell floor press, standing bilateral cable chest fly | Define grip, floor stop and dual-pulley requirement |
| 16–18 | Seated machine hip abduction, seated machine hip adduction, standing cable hip extension with ankle cuff | Pelvic support, direction and side tracking |

### Wave 3 · Eighteen additional movements

| # | Candidates | Main new constraint |
| --- | --- | --- |
| 19–21 | Barbell front squat, dumbbell forward lunge, dumbbell step-up | Front rack, moving foot, box height |
| 22–24 | Sumo barbell deadlift, 45° bodyweight hip extension, cable pull-through | Floor geometry, pad position, low cable path |
| 25–27 | Supinated chin-up, neutral-grip pull-up, parallel-bar dip | Bar geometry, hand spacing and body clearance |
| 28–30 | Rope face pull, bent-over dumbbell reverse fly, bilateral dumbbell front raise | Rope separation, torso position, distinct arm paths |
| 31–33 | Reverse crunch, kneeling rope cable crunch, hanging bent-knee raise | Pelvic motion, kneeling support, suspension |
| 34–36 | Standing dumbbell calf raise, sled calf press, standing EZ-bar curl | Foot support, sled limits and bar identity |

### Wave 4 · Eighteen conditional candidates

| # | Candidates | Reason to defer |
| --- | --- | --- |
| 37–39 | Smith flat bench press, Smith incline bench press, Smith back squat | Guided rails, counterbalance and station-specific load convention |
| 40–42 | Plate-loaded chest-supported T-bar row, plate-loaded incline chest press, plate-loaded shoulder press | Lever geometry and independent arm loading |
| 43–45 | Assisted parallel-bar dip, weighted pronated pull-up, weighted parallel-bar dip | Separate assistance from added load and body mass |
| 46–48 | Seated concentration curl, reverse EZ-bar curl, standing low-cable straight-bar curl | Elbow support, forearm orientation and attachment |
| 49–51 | Seated supported dumbbell wrist curl, seated supported reverse dumbbell wrist curl, standing dumbbell shrug | Wrist articulation, small-range motion and close-up readability |
| 52–54 | Single-leg dumbbell Romanian deadlift, single-leg sled press, half-kneeling single-arm cable press | Balance, unilateral loading and independent support side |

Before each batch, complete the [variant brief](exercise-brief.md), verify equipment and logging support, review both characters and endpoint contacts, then run search, offline, backup, legacy record, replacement and program tests. Report newly covered requests and remaining gaps. Stop when a batch fails to add a meaningful choice.

## Evidence and limits

- [StrengthLog](https://www.strengthlog.com/bench-press-variations/) distinguishes variations and alternatives. [Fitbod](https://fitbod.me/exercises/dumbbell-bench-press) links them from the exercise detail. KCHLK should separate these actions because changing a workout has lasting effects.
- [Bench inclination study](https://pubmed.ncbi.nlm.nih.gov/33049982/) measured acute electrical activity at five inclinations. [Pulldown grip study](https://pubmed.ncbi.nlm.nih.gov/24662157/) found similar whole-repetition lat activity across the tested pronated grip widths. Avoid continuous muscle percentages or growth predictions. Review any new muscle emphasis against the exact setup.
- [Exercise variation review](https://pubmed.ncbi.nlm.nih.gov/35438660/) has a limited participant population. Treat deliberate variation as a user choice. This evidence cannot select the best variant for an individual.
