# KCHLK

KCHLK is a mobile-first web app for strength training. It helps people see how an exercise moves, how far the equipment travels, and which muscles are involved.

[Open KCHLK](https://gnklv.github.io/kchlk/)

## Visual identity

KCHLK pairs the forward-leaning KK monogram with KCHLK Display. Acid Yellow (`#F6F429`) is the brand accent in both themes. Use dark lettering on Acid. On light surfaces, keep text and icons dark and pair yellow highlights with a distinct shape, outline or check mark. Muscle highlights and movement paths retain their own colors.

Open the [component gallery](http://127.0.0.1:5173/design-system) from Settings during development. The [design system guide](docs/design-system.md) covers the tokens, component APIs and interaction checks.

## Using KCHLK

Open Settings in the header to switch between Russian (default) and English or choose System (default), Light, or Dark. System follows changes to the device theme immediately. The exercise viewer and camera lab share these preferences in local storage. If storage is unavailable, changes last until the page reloads.

The app opens on **Workout**. An unfinished workout takes priority. Otherwise, the active program shows the current Monday–Sunday week with planned and logged dates for this cycle. Tap the week to open the calendar. Quick start offers today’s workout first, then the earliest future date, the most recent overdue date and finally the first undated workout. Tap **Start workout** to begin immediately. Once the cycle ends, open **Next cycle** to review each exercise, edit the week or repeat it unchanged.

Open **Exercises** for the [catalog](http://127.0.0.1:5173/exercises). Search by name, muscle or equipment in Russian or English. Combine filters, star favorites and switch between grid and list. Open any exercise for its full viewer, including the [squat](http://127.0.0.1:5173/squat) and [biceps curl](http://127.0.0.1:5173/biceps).

Choose **Add to workout** to build a draft. Select **Start workout** to start the clock. Checking the first set also starts it. A planned day starts its clock immediately.

Use **Exercise note** in the viewer or workout to keep a cue across gyms. For machines and cables, enter a label before the first set and open **Notes & setup**. Save the seat, backrest and other adjustments. Select a saved label next time to see them again. Clear the fields and save to remove a setup. **Workout note** is saved automatically for one session and can be edited in its summary.

For the standing dumbbell curl, select the working arm for each set. New programs prescribe sets per arm. Older plans retain their original total until explicitly edited.

Before checking a set, choose **Warm-up and plates** for a barbell or **Warm-up sets** for dumbbells, cable stacks and plate-loaded machines. Enter the working load in the same units as the exercise. Check the bar mass including collars and adjust **Plate pairs** to match your gym. Other equipment uses a configurable step. With **No gym**, calculator preferences stay on this device outside journal backups. For a named gym, edit defaults in the profile. Calculator overrides apply only while the calculator is open.

Choose a two- or three-stage ramp. Review the actual loads and add the warm-up to the draft. You can opt into filling the first blank work weight. Existing inputs stay intact. Edit warm-up reps and loads before checking them. The plate calculator remains available after starting the exercise. See [calculation assumptions](docs/methodology.md#warm-up-sets-and-plate-loading).

To create a **Superset**, add two different exercises to a workout, finish any warm-ups and choose a partner under the exercise. Remaining work sets are paired in order. Log the first set to move to its partner. Rest starts after the second set if more work remains. Unmatched sets keep normal timing. Unpairing preserves inputs and completed rounds.

For a **Drop set**, choose an unfinished weighted set and add a lower-weight stage after it. Check the original set first. Enter a positive weight below the previous stage and log the reps. You can add another stage or turn an unfinished drop into a regular set. The final stage uses the original set's rest. Both features exclude exercises logged by side.

Groups belong to this workout. Repeating it from History preserves complete pairs and drop stages. Creating a program instead keeps the base sets without links or extra drops. [Group behavior and limits](docs/methodology.md#supersets-and-drop-sets) explain how the log handles these results.

Open the exercise counter to jump between entries. Rest starts after a checked set if another set remains. Planned sets use their assigned rest. Other sets default to 90 seconds and can be configured or switched off for this workout. Adjust the countdown by 15 seconds or skip it. Pause freezes both clocks. Finishing opens a summary that you can reopen from History. For planned workouts, compare each exercise with its original targets. Completion counts checked work sets even outside the target range. Substitutions count toward completion. The muscle breakdown uses only marked sets performed with the original exercise. Extra work and warm-ups stay separate.

Tap an exercise in Workout for a quick technique preview. Use the copy button beside **Set** to repeat an exercise as a separate entry with one blank set. Selecting the same exercise from the catalog returns to its newest entry. Record total barbell weight including the bar, weight per dumbbell or the selected cable stack weight in kilograms. Check each completed set. Uncheck a set to correct it before finishing. Only checked sets go into History. The catalog layout, favorites, unfinished workout and history live in IndexedDB on this device. Clearing site data removes them. See [journal storage](docs/journal-storage.md) for migration, recovery and concurrency checks.

In **Workout**, choose **Create program** to plan days and set targets. Search by exercise, muscle or equipment in either language. Use **My program** to start a day, skip it, review versions or repeat the cycle. Editing keeps active workouts and history on their original version. **Replace today** changes only outstanding planned sets. Programs are stored locally alongside the journal.

Use **Find a replacement** in the program editor or **Replace today** while training. Open **Available equipment** to exclude a busy station or enable gear for this choice only. Each option shows shared primary muscles, required equipment and how to log the load. Review retained targets in the editor. A live swap preserves checked sets and any active rest timer. It removes pending warm-ups and unfinished drop stages tied to planned sets. The remaining planned sets start with blank measurements. Where available, choose **Recalculate warm-up** and enter the new working load. See [exercise replacements](docs/program-engine.md#exercise-replacements).

Open **Profile → My abilities** to set comfortable reps for six bodyweight movements and seconds for two planks. Leave an answer blank to use eligible training history or enter zero to exclude the movement from Auto. [Capacity checks](docs/program-engine.md#physical-capacity) apply to new suggestions. Your saved plans stay unchanged.

Choose **Workout → Create program → Starter programs** to browse nine editable routines for two, three or four training days. **Auto** compares both versions, adapts compatible slots to available equipment and familiar exercises, and ranks optional additions from all 100 exercises. Open **Weekly workload** to see estimated direct and indirect sets and check recovery in a sample week. The editor updates the estimates as you change the plan. Open **Add an exercise** to search or browse the matches for a day. **Originals** and **New variants** keep their fixed exercise lists. The picker recalculates time, equipment and history for the selected exercises. For a dumbbell workout without a bench, try the new **Dumbbell basics** or **Short sessions**. [Compare the two editions](docs/program-audit.md#current-starter-audit). With an active program, choose **My program → New program** first. Expand the profile summary to try other goals, experience levels or gear without changing your profile. Mark unavailable stations, check the estimated minutes per day and confirm that the listed equipment is available. Open the editor, adjust the week and save to activate it. A time warning preserves the complete routine for editing. Only saving replaces future workouts.

For otherwise equal choices, the picker favors routines with a larger share of exercises logged on at least two days in the past 28 days. Expand **Familiar exercises** to see which ones counted. If two comparable workouts point to difficulty, review the dates, final-set reserve and ratings before choosing **Remove one set**. This updates the day estimate. Each change is optional and applies only to that exercise on that day.

The [starter catalog](src/programs/starterCatalog.ts) is pending specialist review. Expand **Movement frequency** to see how many days include each movement group. The original **Machines and cables** uses chest flyes without a press. Its new version uses machines only and includes chest and shoulder presses. If a compatible alternative fits your schedule and budget, you can preview it before editing. A missing station, missing gear or an [active pain flag](docs/program-engine.md#pain-flags) on the same exercise blocks that template. You can still build a custom week. [Starter rules and limitations](docs/program-engine.md#manual-starter-programs) explain the suggested targets.

Choose **History → Repeat workout** to preview a saved session, reorder exercises or leave some out. Archived, empty and incompatible entries are skipped. Start immediately or choose **Edit before starting**. The new free workout keeps set counts, warm-ups, sides and machine labels. Previous measurements appear as hints beside blank sets. Only results you check are saved. Repeating a planned session leaves its original schedule intact. If a draft already exists, resume it first.

Choose **Create program** in the preview to turn the selected working sets into an editable first day. One-sided exercises need equal counts on both sides. Review targets and rest times before saving. Replacing an existing program requires confirmation.

In **History**, select an exercise and expand **Personal records**. Tap a result to find the original set. A first result establishes a baseline. **New records** in a workout summary shows only strict improvements over earlier sessions, even when revisiting an old summary. Records track maximum load, reps at each load, bodyweight reps, longest hold and minimum assistance. Name each machine consistently. Unlabeled machines, unknown sides for unilateral exercises, incompatible measurements, warm-ups and sets marked with pain are excluded. Records are calculated locally from saved history.

Open **History → Trends → Ratings** to see readiness before training (1–5) and effort after training (1–10). Each average counts one answer per workout. The two questions have independent response counts. Missing answers appear as dashes and never count as zero. Select a week on either chart to see both averages and open individual workout summaries. Editing an effort score updates the chart.

Open **History → Trends** to compare the last 4, 8 or 12 weeks with the preceding period. Each bar covers seven local dates ending on the same weekday as today. Select a week to inspect its sets and tap a set to find it in History. A dash means no qualifying data. A short bar can represent a recorded zero. Totals include logged work with pain flags, which remain visible. Warm-ups, incompatible entries and missing unilateral sides are excluded.

Exercise trends separate stations and sides. Volume sums recorded kg × reps using the exercise load convention, including per-dumbbell values. Unlabeled machines show counts only. Muscle trends follow the muscle map's direct set rules. Where sides differ, each side includes bilateral sets once.

Estimated 1RM uses the [Epley formula](https://pmc.ncbi.nlm.nih.gov/articles/PMC9465738/) with weight × (1 + reps / 30). The app limits this estimate to flat barbell bench press, back squat and conventional deadlift work sets with 2–10 reps, explicit zero RIR and no pain flag. These are product filters. Accuracy varies by exercise and rep count ([Reynolds et al.](https://pubmed.ncbi.nlm.nih.gov/16937972/)). Estimates stay separate from records and load recommendations.

Open **History → Muscle map** or tap **Muscle map** in a workout summary. Select a date to compare logged work (orange) and the estimated rest interval (yellow). Tap a highlighted area or a muscle in the list to see contributing exercises and working sets. The front and rear views use your selected model. Uncolored areas have no active marker. This does not establish readiness.

Before checking your first set, you can rate how you feel from 1 (poor) to 5 (excellent). After finishing, rate the effort of the whole workout from 1 (easy) to 10 (max effort). Open **History → Summary** to add or change that effort rating later. Tap a selected number again to clear it. Both answers are optional and do not change your plan or load suggestions.

Open **History** to select an exercise and see up to eight comparable results. In **Workout**, check a work set to open optional feedback. Choose reps in reserve (RIR) and report pain separately. Timed holds only ask about pain. Tap a selected answer again to clear it. Open the set row to edit feedback, mark a free warm-up or remove a set. **Copy values** fills an empty set from the previous completed work set on the same side without copying feedback or completion. **Review missing feedback** returns to the first unanswered work set. You can finish without answering. Give each machine a consistent label. In the program editor, optionally set a target RIR alongside a rep range. For matching loads, choose **Repeat load**, enter a custom load or dismiss the suggestion. Reps and completion always remain manual. See [progress rules](docs/program-engine.md#progress-and-next-session-guidance).

Use **Profile → My gyms** to save equipment, available machines and accessories, bar weights, plate pairs and load increments for each location. New gyms start with your general equipment categories and standard load defaults. Switch gyms on the Workout screen before adding the first exercise. Changing the active gym in your profile during a workout applies to the next workout. Full backups include named gyms.

In History and exercise details, machine suggestions use the current workout’s gym or the selected gym when there is no draft. The log still shows all locations. Use the same machine label within a gym to retrieve earlier loads. Without a label, machine trends show sets and reps only. Free weights share a history across gyms.

Open **Profile** in the header to set sex, goal, experience, muscle focus, weekly frequency, duration and available equipment. Setup also appears on the first visit to Workout or Exercises unless a workout is in progress. Choose **Browse exercises** for a free workout without completing setup. The catalog ranks available gear first, then muscle focus, and keeps every exercise accessible. Choose **Create program → Week from profile** for an editable draft. The latest sessions fill the requested number of days in chronological order. Only compatible exercises and working set counts carry over. To build from scratch, choose day numbers under each exercise in the desired order. Tap a day total to review the selection. The list uses the equipment categories and priority in your profile. Unfilled days remain blank. Review equipment, duration, rest and targets before saving. Expand the time estimate in the editor for its assumptions. Going over budget does not remove exercises.

Open **Week overview** in the editor or saved plan. Select a day to jump to it. The overview adds the displayed day estimates and counts each side separately. Each set belongs to one catalog group. These counts describe planned work and do not estimate individual muscle contributions. Moving an exercise to another day carries its targets and rest with it. Fill or remove any empty day before saving.

Use **Plan a training block** in a new program or **Next cycle** to choose 4, 6 or 8 weeks. The block starts on the day you save it. Workout home shows calendar progress. Review completed and partial workouts at each cycle boundary. Dates are scheduled separately. A block can contain several cycles of different lengths.

If **Auto** has no matching starter, review the suggested changes to frequency, equipment or session time before opening an alternative. The preview leaves your profile unchanged. Some kits still have no matching routine.

Run `pnpm --silent programs:population` for the [648-profile Auto ranking audit](docs/recommendation-audit.md#auto-ranking-and-26-week-population-replay) and paired 26-week replay of exact matches.

Run `pnpm --silent programs:simulate` to reproduce the [24-week recommendation audit](docs/recommendation-audit.md). Add `--trace` for weekly decisions.

**Next cycle** shows sessions, working sets, readiness and effort by block week. After three comparable weeks, review [one optional set adjustment](docs/program-engine.md#adaptive-volume-review). Expand **View supporting results** to inspect each workout. Accept the change beside the exercise or repeat the plan unchanged. An increase is limited to a third set for regular trainees pursuing muscle growth.

**Possible plateau** shows four dates with identical performance under comparable conditions. **Select deload** groups eligible set reductions for review. Choose **One cycle** for temporary reductions or **Update plan** for lasting edits. Compare estimated minutes before confirming. After completing it, use **Review previous plan** to inspect the original targets in the editor or repeat the lighter version. See [training block rules](docs/program-engine.md#training-blocks).

**Auto** and **Next cycle** can offer [one optional exercise variation](docs/program-engine.md#optional-exercise-variation) when recent results match. At a block boundary, **Next cycle** skips positions changed in that block and avoids the previous two movements at each position. You can still choose an earlier exercise manually. Pin an exercise in the editor to keep it across cycles. Accepting a suggestion preserves the prescription and keeps the two exercises’ results separate.

Two comparable workouts with low readiness or two with high effort pause progression suggestions. During a workout, today’s low readiness or recent work on the same muscles can also defer an increase. [See the feedback rules](docs/program-engine.md).

**Next cycle** compares planned sets with the original cycle. Suggested additions stop after one increase per block or two extra attempts above the starting plan. After three comparable workouts with declining reps, you may see an option to remove one set and extend rest within your time limit. Selecting it changes future cycles. You can keep the current plan or review it manually.

**Next cycle** checks the combined changes against each day's time limit. If a day would run over, deselect changes or use **Keep changes that fit** to review a smaller selection before saving. Existing rest intervals stay intact.

After two comparable completed cycles with results on different local dates, **Next cycle** can offer a higher minimum within a repetition or hold range, a longer rest or one fewer set. Expand **Results** to inspect both cycles. Each change starts unchecked. Choose **Edit plan** to adjust the draft before saving, or **Repeat unchanged** to reuse the current version. Changes create a new version and an undated cycle together. Each set requires pain feedback. Rep targets also require a planned and recorded reserve. At the top of the range, check the [guidance for your load type](docs/progression-evidence.md) before changing weight, assistance or exercise. See [cycle review rules](docs/program-engine.md#next-cycle-review).

In **Workout → Calendar → Schedule workouts**, select available weekdays and start today or next Monday. Review the suggested dates and tap **Apply schedule**. Existing dates stay fixed unless you allow moves. The planner can continue into later weeks. It uses the current cycle only and saves the dates locally. Expand **Muscle recovery** in the workout summary to review daily working sets, how many had 0–1 reps in reserve (RIR) and the earliest date the planner would consider for each target muscle. This estimate does not automatically shift existing workouts. See the [spacing rules](docs/program-engine.md#automatic-scheduling).

If the nearest workout is earlier than the interval suggested by logged work, select **Review dates**. The calendar offers a single move when it fits the weekdays saved by the planner and the other booked workouts. If no day fits, open the planner to review the remaining dates. Starting a workout stays available. For manual dates and older schedules without weekday selections, the calendar considers every weekday.

Open **My program → Cycle calendar** to select a workout and tap a date. Tap another date to move it or use **Clear date**. Dates are optional and editable until the workout starts or is skipped. Passing a date never skips a workout automatically. Each new cycle starts without dates.

Open **My program → Weekly results** to compare planned sets and estimated time with saved workouts. Each week follows a program cycle. Use the arrows to review earlier cycles and expand a day to inspect its exercises. Partial sessions count toward logged workouts. Scheduled and running days have no recorded result yet. Free workouts stay in History.

Under **Muscles this week**, expand a muscle to see its role in each exercise. In the editor, mark a set group as **Direct** or **Indirect** for that muscle. Tap again to clear. Only your marks count. A dash indicates no entries. Two sets per side count as two in this view and four for session timing. These notes stay with the program version. They never affect automatic selection or progression. The preview does not prescribe new exercises or loads. The [program readiness audit](docs/program-audit.md) tests three sample weeks against the current inventory. The [program engine design](docs/program-engine.md) describes how to turn those scenarios into editable plans.

Birth year, height and dated weight entries are optional under **Measurements**. Data stays in the local IndexedDB workspace. Deleting a weight in the editor takes effect on Save. A stale tab must reload the profile before it can save over newer changes.

The viewer defaults to the selected profile sex or the male character for guests. Switching the model in the profile or exercise viewer changes all exercise illustrations independently of profile sex. Drag horizontally across the figure or use the rotation slider to move from the front (0°) through the side (90°) to the back (180°). The main squat view lifts the camera slightly near the front to keep the knees and hips visible. You can switch between oblique (70°), side, front and rear views without losing your place, zoom in on the working area, choose a male or female character, toggle the muscle highlight and equipment path, and scrub through a repetition. The percentage below the figure tracks the full repetition, including the return to the starting position.

[Open the standing dumbbell lateral raise](http://127.0.0.1:5173/lateral-raise) or [inspect both arms in the camera lab](http://127.0.0.1:5173/lab?lateral-raise). The initial 20° view shows the shoulder contours and one arc tracking the right grip. Compare elbow heights from the front and check forward travel in profile. The detail view keeps the right dumbbell and shoulder in frame throughout the repetition.

[Open the seated lat pulldown](http://127.0.0.1:5173/pulldown) or [inspect it in the camera lab](http://127.0.0.1:5173/lab?pulldown). The 165° view keeps both elbows and the latissimus fibres visible. Use the side view for the cable, weight stack and handle clearance. The tower fades near the front and rear views to keep the figure visible.

[Pronated pull-ups](http://127.0.0.1:5173/pull-up) require a pull-up bar and record repetitions only. [Goblet squats](http://127.0.0.1:5173/goblet-squat) use one dumbbell held vertically. For [reverse lunges](http://127.0.0.1:5173/reverse-lunge), record the front leg and the weight of one dumbbell. The model steps back with the left foot.

[Bulgarian split squats](http://127.0.0.1:5173/bulgarian-split-squat) use the same front-leg convention with the rear foot on a bench. Log the displayed stack weight for [seated leg curls](http://127.0.0.1:5173/seated-leg-curl) and the weight of one dumbbell for [standing hammer curls](http://127.0.0.1:5173/hammer-curl).

[Standing barbell curls](http://127.0.0.1:5173/barbell-curl) include the bar in the total weight. For [standing shoulder presses](http://127.0.0.1:5173/standing-shoulder-press), enter the mass of one dumbbell. The [forearm plank](http://127.0.0.1:5173/plank) shows a fixed position with adjustable views. Enter each hold in whole seconds.

The [flat dumbbell fly](http://127.0.0.1:5173/dumbbell-fly) and [machine chest fly](http://127.0.0.1:5173/machine-fly) share an arm arc with different supports. Log one dumbbell or the stack setting respectively. [Assisted pull-ups](http://127.0.0.1:5173/assisted-pull-up) record counterweight separately as assistance. [Straight-arm pulldowns](http://127.0.0.1:5173/straight-arm-pulldown) record stack weight. For the [hack squat](http://127.0.0.1:5173/hack-squat), enter the total added plates. The [floor glute bridge](http://127.0.0.1:5173/glute-bridge) records total barbell weight and has its own history separate from the bench-supported hip thrust.

For [cable hip abduction](http://127.0.0.1:5173/cable-hip-abduction), select the leg wearing the cuff. For the [single-arm cable lateral raise](http://127.0.0.1:5173/cable-lateral-raise), select the arm holding the handle. Both demonstrations show the right side. The [dumbbell Romanian deadlift](http://127.0.0.1:5173/dumbbell-rdl) and [incline curl](http://127.0.0.1:5173/incline-curl) record one dumbbell's mass. Log total added plates for [seated calf raises](http://127.0.0.1:5173/seated-calf-raise) and the stack setting for the [reverse fly](http://127.0.0.1:5173/reverse-fly).

Log the stack setting for the [overhead rope extension](http://127.0.0.1:5173/overhead-rope-extension) and total weight including the EZ bar for the [lying triceps extension](http://127.0.0.1:5173/french-press). The [side plank](http://127.0.0.1:5173/side-plank) demonstrates right forearm support. Record each hold separately with its support side and whole seconds.

Compare the [chest-supported dumbbell row](http://127.0.0.1:5173/chest-supported-row), [single-arm dumbbell row](http://127.0.0.1:5173/single-arm-row) and [bent-over barbell row](http://127.0.0.1:5173/barbell-row). The single-arm demo shows the right arm. Select the working side on each set. Use one dumbbell's weight or the total loaded barbell weight.

[Open the 45° leg press](http://127.0.0.1:5173/leg-press) or [inspect the moving platform](http://127.0.0.1:5173/lab?leg-press). Enter the sum of plates added to both sides, excluding the empty carriage.

[Open the floor crunch](http://127.0.0.1:5173/crunch) or [inspect the shoulder arc](http://127.0.0.1:5173/lab?crunch). Record repetitions only.

[Open the lying leg curl](http://127.0.0.1:5173/leg-curl) or [inspect the hamstrings](http://127.0.0.1:5173/lab?leg-curl). Use 90° to follow the roller.

[Open the standing calf raise](http://127.0.0.1:5173/calf-raise) or [inspect the calf layers](http://127.0.0.1:5173/lab?calf-raise). Compare heel travel at 90° with the two gastrocnemius heads at 180°.

[Open the seated leg extension](http://127.0.0.1:5173/leg-extension) or [inspect the lever and quadriceps](http://127.0.0.1:5173/lab?leg-extension). Check the pad travel at 90° and the thigh layers at 35°. Log the displayed stack weight.

[Open the straight-bar cable pushdown](http://127.0.0.1:5173/triceps-pushdown) or [inspect its triceps layers](http://127.0.0.1:5173/lab?triceps-pushdown). Compare the fixed elbows at 90° and the posterior arm at 120°. Log the displayed stack weight.

[Open the seated dumbbell shoulder press](http://127.0.0.1:5173/shoulder-press) or [inspect the triceps layers](http://127.0.0.1:5173/lab?shoulder-press). The arc follows the right grip. Record the mass of one dumbbell.

[Open the barbell hip thrust](http://127.0.0.1:5173/hip-thrust) or [inspect the bench contact](http://127.0.0.1:5173/lab?hip-thrust). At 90° hide the plates in the lab to compare the pelvis, knee and shoulder heights at the top.

[Open the seated cable row](http://127.0.0.1:5173/cable-row) or [inspect the low pulley](http://127.0.0.1:5173/lab?cable-row). The 125° view shows the posterior torso and handle travel. At 90° compare the two foot supports, elbow travel and moving stack.

[Open the Romanian deadlift](http://127.0.0.1:5173/romanian-deadlift) or [inspect both knee crossings](http://127.0.0.1:5173/lab?romanian-deadlift). The 115° view shows the hips and posterior thigh. Switch to 90° and hide the plates in the lab to inspect the reversal below the knee. See the [variant notes](src/exercises/library/romanianBarbellDeadlift/review.md).

[Open the conventional deadlift](http://127.0.0.1:5173/deadlift). The 140° view shows the hip hinge, posterior thigh and bar path. Use 90° to inspect the side profile, 0° for hand placement and 180° for the back. The illustrative lift takes 2 seconds and the controlled return takes 2.4 seconds.

Compare the [flat dumbbell press](http://127.0.0.1:5173/dumbbell-bench), [incline barbell press](http://127.0.0.1:5173/incline-bench) and [incline dumbbell press](http://127.0.0.1:5173/incline-dumbbell-bench). The backrest is set to 30° for both incline variants. Log one dumbbell or the entire loaded bar.

[Open the flat barbell bench press](http://127.0.0.1:5173/bench). The camera follows an arc from overhead (0°) through profile (90°) to the head of the bench (180°). The default oblique view is 135°. Switch to **Overhead** to inspect the grip and elbows or **Side** to see bar travel.

Open **Muscles worked** for primary movers, assisting muscles and stabilizers in each exercise. Review the movement and anatomical sources in `docs/methodology.md` before assigning these roles or drawing a new exercise.

The illustrations use simple, faceless silhouettes. The anatomy and movement paths are schematic and still need expert review.

## Extending the exercise library

Start with the [library design](docs/exercise-library.md), [variant register](docs/exercise-register.md) and [review template](docs/exercise-brief.md). The register includes research candidates outside the shipping catalog.

## Roadmap

- Choose views for each exercise based on what they reveal, such as grip width, elbow position, or the path of the weight.
- Verify installation, updates and offline launches on physical iOS and Android devices.
- Validate the load guidance against the repeat baseline. Adapt training loads to goals, experience, available equipment, and training history. Consider sex when assessing how research applies to an individual. Character selection only affects the illustration.

See the [development plan and acceptance criteria](docs/roadmap.md) and the [research plan, sources, and validation scenarios](docs/methodology.md).

## Development

Use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

### Push checks and deployment

After cloning, run `pnpm install --frozen-lockfile` and `pnpm hooks:install` once. The latter sets this clone's local Git hooks path to `.githooks`. The [pre-push hook](.githooks/pre-push) checks each distinct outgoing branch tip in a temporary directory using local dependencies. It skips deletions and tag-only updates. Local edits and the working directory's `dist/` stay untouched. Refresh dependencies when the lockfile changes.

Run `pnpm check` to check the working tree directly. It runs Vitest, Vue type checking, a Pages build and [offline artifact validation](build/verify-pages.mjs). The build must contain the expected project URLs, a valid service worker script and matching integrity hashes for all cached assets.

The [Pages workflow](.github/workflows/pages.yml) installs from the frozen lockfile on Node 24 and repeats the checks for pushes and pull requests targeting `master`. Only pushes to `master` and manual runs on `master` can publish. Set the Pages source to **GitHub Actions** in the repository settings. Before uploading the artifact, CI runs `pnpm test:offline` in Chrome. To reproduce locally, install Google Chrome and run `pnpm check` followed by `pnpm test:offline`. The [browser test](build/smoke-offline.mjs) uses an isolated local origin and synthetic data. The pre-push hook remains browser-independent.

After deployment a separate read-only job [checks the live worker](build/verify-release.mjs) against the SHA-256 recorded during the build. It uses that verified worker's manifest to check the root URL and every published resource, including lazy exercise modules. Requests run six at a time with retries for propagation delays. A failed pre-deployment check blocks publication. A failed live check reports the mismatch after publication without rolling back the release.

### Install and test offline

Use a production build on localhost or HTTPS. Development mode leaves the service worker off. Open Settings and wait for **Ready offline** after the first online load. Install with the KCHLK button when available or follow the browser instructions for [iPhone](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios) or [Android](https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DAndroid). Check readiness inside the installed app too.

```sh
pnpm build
pnpm preview
```

For a GitHub Pages project named `kchlk`, use `pnpm build:pages` and `pnpm preview --mode pages`. This prepares `dist/` for the `/kchlk/` base. Hash routes such as `/kchlk/#/workout` allow direct opening on a static host. For another project name, change the Pages base in [vite.config.ts](vite.config.ts). Neither command publishes anything.

The [build hook](build/offline.mjs) generates a release-specific [service worker](build/worker.js) with integrity checks for the shell, local font, icons and all movement chunks. Asset caching stays separate from IndexedDB. New releases wait for all KCHLK tabs and standalone windows to close. If files are evicted, reopen online to refill the cache. Clearing site data can also remove workouts.

### Backups

In Settings, choose **Download** under **Backup**. Keep the unencrypted JSON private. To transfer between devices or origins, choose **From file**, compare the counts and confirm **Replace data**. Download the destination's current data first if you want to keep a copy. This replaces the local profile, journal, programs, draft and preferences. There is no cloud sync or merge. See the [restore contract](docs/journal-storage.md#full-backups).

**Emergency recovery.** A temporary session or a tab conflict can export `kchlk-journal.json`. Import it through **Settings → From file → Replace journal**. This replaces history, programs, the draft, favorites and catalog layout while preserving your current profile, measurements, language and theme. If the existing profile or journal fails validation, use a full backup and confirm recovery separately. Storage must be writable. Keep the original file.

**Undo last import** is available in Settings before the next successful journal or profile edit or another import. Undoing emergency recovery can bring back damaged data.

### Animation engine

The 100 exercises share a [typed exercise registry](src/exercises/library/index.ts). Each [variant](docs/exercise-library.md) has its own manifest and loads its motion on demand. The [variant picker](src/catalog/variants.ts) keeps exercise IDs, previous loads, notes and records separate. The [54 new demonstrations](docs/expansion-evidence.md) are included in manual workouts, Auto and compatible replacements pending specialist review. Each dynamic movement defines timing, pose and a single landmark for the equipment path. The demo computes one model per frame and shares it across cameras. Each camera resolves visibility independently. See the [engine guide](docs/animation-engine.md#adding-an-exercise) for the steps to add a movement.

### Camera lab

Open [the camera lab](http://127.0.0.1:5173/lab) while running the dev server, or follow the link in the demo header. The lab is excluded from production builds.

The main demo and the lab share the same 2.5D figure. A depth buffer determines which surfaces are visible. The renderer smooths their outlines and draws flat SVG paths. Select **Camera views** for four synchronized views or **Dynamics** for one adjustable view with phase bookmarks and joint moment indicators.

[Inspect the biceps curl](http://127.0.0.1:5173/lab?biceps) at 70°. The two biceps heads merge towards the elbow. The illustrative muscle belly shortens to 76% of its initial length. Thickness scales with the inverse square root of the length ratio to approximate constant volume. Colour tracks the dumbbell’s gravitational moment about the elbow relative to a horizontal forearm. The four bookmarks pause playback at the bottom, both maximum-moment positions and the top.

[Inspect the squat](http://127.0.0.1:5173/lab?squat) at 70°. Knee and hip flexion drive the shape of the thighs and glutes. The illustrative length increases at full depth are 18% for the vasti, 5% for the rectus femoris and 20% for the glutes. Colour follows the barbell’s gravitational moment about each joint, scaled to that joint’s own peak over the repetition. At 0°, switch between **Surface** and **Deep layer** to reveal the vastus intermedius beneath the rectus femoris. At 180° both glutes are visible. Toggle **Thighs and glutes** to inspect the contours alone.

The squat and curl illustrations omit body weight and inertia. The percentages describe external moments only. They cannot measure muscle activation or compare forces between muscles. Add `&woman` to either exercise link to open the female character.

[Inspect the deadlift](http://127.0.0.1:5173/lab?deadlift) at lift-off, knee passage on the ascent, lockout and knee passage on the descent. Both crossings are found from the moving knee and bar. At 90° toggle **Plates** off to see the shaft clear the leg. At 140° or 180° switch to **Deep layer** to see the semimembranosus beneath the semitendinosus. The colour and shape cues use joint angles and torso inclination. The return retraces the same poses with its own timing.

[Inspect the bench press](http://127.0.0.1:5173/lab?bench) with independently adjustable azimuth and elevation. Use **Top** and **Bottom** to inspect the endpoints. The descent lasts 2.2 seconds and the press lasts 1.6 seconds. [Inspect the triceps from below](http://127.0.0.1:5173/lab?bench&triceps) and toggle **Deep layer** to reveal the medial head beneath the long and lateral heads. The chest, triceps and anterior deltoid use separate illustrative colour curves based on upper arm position, elbow bend and bar descent. These curves do not measure activation. The model uses a fixed shoulder girdle and schematic chest contact. Technique review is pending.

[Adjust standing proportions](http://127.0.0.1:5173/lab?proportions) from the front through the side to the back (0–180°). Each slider blends from the original (0%) to the athletic design (100%) and allows exaggeration up to 150%. Joint heights stay fixed. Each character retains independent settings until the page reloads.

For context on landmark heights, see [Table 2 of the elite flag football study](https://doi.org/10.3389/fnut.2025.1534453). Skeletal breadths and girths describe different measurements from the widths of a projected silhouette.

Choose **Inspection** to overlay the skeleton, joint angles and contact points. Use the frame controls to step through the repetition at 30 samples per second or select one of 12 previews from the active camera. Expand **Geometry** to check segment lengths, grip and ankle positions, loop closure and numerical validity. These checks cover model coordinates. Review silhouettes and occlusion visually.

For the squat and biceps curl, the four panels start at 0°, 45°, 70°, and 90°. Drag a figure horizontally to rotate its camera, or select it and adjust the azimuth slider. Elevation affects all four views. Scrub through the repetition to compare the same pose, especially where the dumbbell overlaps the upper arm. Resetting the cameras preserves the current phase and character.

Select **Close-up** to inspect the working area in all four views. Toggle **Biceps** to compare the highlight with the changing silhouette. **Full body** returns to the full figure without resetting playback.

The trajectory follows the dumbbell or the near end of the bar. The solid line runs from the starting point to the current position. The dotted line completes the path. The curl takes 1.6 seconds to lift and 2.4 seconds to return. The squat uses a 2.4-second descent and a 1.8-second ascent. These timings are illustrative. All views share the same timing.

### Commands

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run the Vitest suite |
| `pnpm typecheck` | Check TypeScript and Vue components |
| `pnpm build` | Check types and build the app into `dist/` with Vite |
| `pnpm preview` | Serve the production build locally |
| `pnpm format` | Format the source files with Prettier |

Pose calculations live in `src/exercises/domain/` and run independently of Vue. The shared renderer lives in `src/exercises/illustration/` and the camera and playback controls live in `src/exercises/presentation/`. All views use the same point in the repetition.

See the [animation engine guide](docs/animation-engine.md).

### Exercise naming

Use the full English exercise name in code. Include the equipment when it distinguishes variants, such as `BarbellBenchPress` and `DumbbellBenchPress`.

- Use camelCase for modules and tests, as in `dumbbellBicepsCurl.ts` and `dumbbellBicepsCurl.test.ts`.
- Name pose functions `get<Exercise>Pose`, as in `getDumbbellBicepsCurlPose`.
- Use PascalCase and the `Figure` suffix for Vue components and their files, as in `ContourFigure.vue`.
