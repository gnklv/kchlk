# KCHLK roadmap

## Available today

- **Exercise library.** The [register](exercise-register.md) covers 100 movements. The catalog, camera lab and workout previews share stable exercise IDs and a common [animation contract](animation-engine.md). Both characters support multiple views, movement paths and muscle highlights. See the [library design](exercise-library.md) and [review brief](exercise-brief.md).
- **Personal setup.** Exercise cues, gym-specific machine settings, workout comments, profile, gym-specific equipment, plate inventories and load defaults, favorites, Russian and English interfaces, and light, dark and system themes.
- **Gym sessions.** Build a free workout or start a scheduled day. Preview warm-up sets and calculate symmetric barbell loading from available pairs. Review technique, record sets, pair exercises into supersets, add lower-load drop stages, pause, adjust rest, resume a draft and inspect the summary.
- **History.** Repeat a saved workout as a free session. Reorder or omit exercises, start immediately or edit a blank draft. Previous results come from the selected session. A separate action opens the program editor with the selected work sets.
- **Physical capacity.** [Eight optional answers](program-engine.md#physical-capacity) and comparable logs inform automatic selection. Validate repeatable reps, grip-specific answers and hold times against actual performance.
- **Starter programs.** Nine editable routines support two to four training days. Recent familiarity breaks ties. Users confirm equipment and review optional feedback-based set changes before activation. [Rules and limitations](program-engine.md#manual-starter-programs) cover the current defaults.
- **Programs.** Manual programs support local versions, recurring cycles, scheduling with recovery estimates, substitutions and weekly comparisons of planned and completed work.
- **Training blocks.** Optional 4, 6 and 8 week blocks show weekly work and feedback. [Adaptive volume review](program-engine.md#adaptive-volume-review) can suggest one set change after three comparable weeks. The [cycle review](program-engine.md#training-blocks) flags identical performance and offers optional grouped set reductions with a path back to the previous plan.
- **Exercise variation.** Auto and cycle review offer [one optional change](program-engine.md#optional-exercise-variation) based on recent results, available equipment and favorites. Users can pin exercises in the editor.
- **Load progression.** History and cycle review share [progression rules](program-engine.md#next-cycle-review) for all 100 exercises. Check assistance direction, hold targets and separate weighted variants during gym trials.
- **Next cycle.** Review [optional changes](program-engine.md#next-cycle-review) to rep targets and rest, edit the next week or repeat unchanged.
- **Personal records.** History shows best working sets by load, reps at a given load, hold time and minimum assistance. Summaries link each improvement to its original set.
- **Trends.** Compare rolling 4, 8 or 12 week periods by exercise or muscle. Each week links to the recorded sets. Eligible barbell lifts have a separate estimated one-rep max view.
- **Progress.** Comparable exercise history, optional load suggestions and a muscle map with recorded work and estimated recovery intervals. The map cannot establish individual readiness.
- **Delivery.** GitHub Pages deployment from master, an installable offline app after initial load, [IndexedDB storage](journal-storage.md) and versioned backup restore.

The [648-profile ranking audit](recommendation-audit.md#auto-ranking-and-26-week-population-replay) found 365 exact matches and 283 conditional alternatives. Check whether users understand the proposed changes before accepting a plan. Evaluate additional machine and barbell schedules and lower-body and pulling coverage before offering a floor-only routine.

## Proposed delivery order

[Variant selection](catalog-expansion.md) now covers presses and other movement groups. The [54 added demonstrations](expansion-evidence.md) have a [desk review and reproducible replacement matrix](variant-review.md). Auto considers the full registry for additions and compatible substitutions. Review draft selections in actual gyms. Each of the nine starters now has a [second manual edition](program-audit.md#current-starter-audit). Specialist validation remains pending.

| Priority | Feature | Acceptance check |
| --- | --- | --- |
| 1 | Specialist review of starter programs | Review the nine routines, movement demonstrations and dosage assumptions. Time the [sample weeks](program-audit.md) in the gym before considering automatic assignment. |
| 2 | Validate cycle suggestions | The [24-week simulation](program-audit.md#paired-cycle-replay) covers both editions of all nine starters. Test the temporary and lasting choices in the gym and compare accepted changes with unchanged repeats. Check possible plateau flags, deload selection, return to prior volume, effort, time and clarity. |
| 3 | Optional rewards | Prototype cosmetic unlocks for shoes, clothing and equipment. Keep the exercise silhouette and muscle highlights legible. Avoid incentives to skip rest or train through pain. |

## Journey review

The [original journey audit](journey-audit.md) and [release retest](journey-retest.md) cover first launch through renewal. The four original high-priority paths passed uninterrupted browser checks. Renewal and starter choices now survive equivalent journal refreshes in Chrome. Keyboard focus now returns through the editor, schedule and workout summary in Chrome. Undated repeats now show the latest closed cycle separately from the previous block. The sampled starter and editor disclosure rows now reach 44 CSS px. Navigation passed the double-size text check in Chrome. Block duration, dates and pending workout counts now carry through confirmation, auto scheduling and the calendar. Chrome checks covered renewal, partial scheduling and reload. Repeat on a physical phone before closing the mobile findings.

## Validation still needed

- **History and offline use.** Follow the [device checklist and local results](offline-validation.md). On physical phones, install the production build, enable airplane mode and repeat an older planned workout. Check that the selected set hints survive a cold start, a draft cannot be overwritten and the original week stays intact. Finish only part of the repeat. Check history after an app update and a backup round trip.
- **Timers.** Verify elapsed time after locking and reopening the phone. Background alerts on iPhone and Apple Watch remain outside the release criteria. The Apple Shortcuts experiment is deferred.
- **Guidance.** The [24-week paired simulation](recommendation-audit.md) now checks repeated strain, in-session recovery, daily time limits, exercise rotation, cumulative volume and rest changes across blocks. Check whether the new rest intervals improve final-set performance in actual workouts. Validate recommendations against recorded responses and a repeat baseline before automating changes. Check current research and comparable workout apps before expanding guidance.
- **Technique.** The [visual and motion audit](technique-audit.md) covers both models and the original 46 demonstrations. Specialist review is pending. Ask first-time users to identify the movement endpoints and highlighted muscle and choose a view that reveals the grip without coaching. Record where they need help.

## Catalog and workout accessibility checks

Run in both languages and themes with a narrow viewport and keyboard. Repeat with VoiceOver on a physical iPhone.

1. Scroll to the last exercise in grid and list views. Toggle the star twice. The same card should remain in view. Changing a filter should return to the top.
2. In Favorites, remove a focused item. Focus should move to the next star, the previous star at the end, or the active filter when no cards remain. Removing the filter should focus the filter button.
3. Open a dynamic exercise. Check that the Muscles section and Muscle highlights toggle have distinct names. Use arrow keys on the sliders and check the announced phase, percentage and angle. Escape should return focus to the exercise.
4. Add the first exercise. Start workout should be fully visible and focused. Press Enter and verify that focus reaches the technique button. Check subsequent additions and switches separately.

## Movement checks in the camera lab

Use both characters for each check. Switching views must preserve the pose.

- **Standing dumbbell curl.** Compare the opening 70° view with the full arc at 90° and the grip at 0°.
- **Back squat.** Inspect foot contact, depth and bar path in profile and at an angle.

- **Bench press.** Check grip, elbow position and bar path from the side and overhead.
- **Conventional deadlift.** Check when the plates leave the floor, how the hips and knees move together, how the bar clears the legs and whether the grip holds on the descent.
- **Lat pulldown.** Check contact with the seat and thigh pads, handle clearance in front of the face and weight stack travel.
- **Lateral raise.** Compare elbow heights, check clearance at the thighs and follow shoulder girdle rotation and both dumbbell paths.

The [tool review and ten reference exercises](motion-research.md) describe the next experiment and limitations of available motion sources.

## Workflow for each exercise

1. **Research.** Before drawing, document the precise variant, sources and questions for a specialist using the [research plan](methodology.md). Review technique from the first exercise onward. Mark demonstrations as preliminary until an expert reviews them.
2. **Design and animation.** Check the endpoints and intermediate poses. Assess silhouette and muscle visibility on a phone. Compare the movement with a reference demonstration of the same variant.
3. **Development and review.** Check geometry, return motion, camera changes and independence of pose calculations from Vue. Run `pnpm test` and `pnpm build`. Test the controls manually on the target device.
4. **Publication.** Record technical readiness, visual review and the specialist's assessment separately. All three are required before publishing a demonstration as technique instruction.

## Research and technical decisions

Collect technique references alongside animation work. When extending the log, preserve measurement units, side labels, substitutions and skipped exercises. Before automating program selection, assess how goals, experience, available equipment, training history and sex affect the applicability of each recommendation. Character selection only changes the illustration.

Measure SVG playback on a physical phone using the squat and bench press. Compare Canvas 2D if profiling shows that drawing takes a substantial share of frame time. The [engine guide](animation-engine.md#adding-an-exercise) covers how to add exercises. A free camera remains deferred.
