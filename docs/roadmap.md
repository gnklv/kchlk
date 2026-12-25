# KCHLK roadmap

The [README](../README.md) covers the shipped application and development commands. The next milestone is a controlled gym trial. Use synthetic data for destructive tests and keep real training records backed up.

## Before wider rollout

1. **Devices.** Run the [offline checklist](offline-validation.md#physical-device-checklist) in installed iPhone and Android apps. Check lock and resume, storage recovery, system keyboards, backup file selection and animation performance. Background notifications and the Apple Shortcuts experiment remain deferred.
2. **Technique.** Have a specialist review both models, exercise setup, movement limits and highlighted muscles. The [initial 46 demonstrations](technique-audit.md) and [54 additional variants](variant-review.md) have different review records. Track decisions against the exact exercise ID.
3. **Programs.** Review the nine routines and both fixed editions. Time actual sessions using the [field record](program-audit.md#field-record), including setup, equipment changes, queues and pauses. Compare the measurements with the editor estimate.
4. **Recommendations.** Compare suggested changes with unchanged repeats. Check whether users understand temporary reductions, lasting edits, recovery notices and block renewal. The [simulations](recommendation-audit.md) cover scripted responses. Individual outcomes still require field evidence.
5. **Coverage.** Investigate equipment and frequency gaps in the [selection matrix](auto-selection-audit.md#availability). In particular, the six-inventory ranking simulation found no exact bodyweight-only starter. Keep alternatives explicit and editable.

## Later exploration

Prototype cosmetic rewards for shoes, clothing and equipment without hiding anatomy or rewarding skipped rest. The [storage design](program-engine.md#local-persistence-and-later-sync) describes a possible path to sync. Today all records stay local.

## Catalog and workout accessibility checks

Run in both languages and themes with a narrow viewport and keyboard. Repeat with VoiceOver on a physical iPhone.

1. Scroll to the last exercise in grid and list views. Toggle the star twice. The same card should remain in view. Changing a filter should return to the top.
2. In Favorites, remove a focused item. Focus should move to the next star, the previous star at the end, or the active filter when no cards remain. Removing the filter should focus the filter button.
3. Open a dynamic exercise. Check that the Muscles section and Muscle highlights toggle have distinct names. Use arrow keys on the sliders and check the announced phase, percentage and angle. Escape should return focus to the exercise.
4. Add the first exercise. Verify that **Start workout** is visible and focused. Press Enter and check that focus reaches the technique button.
5. Change the block length, schedule workouts and leave the editor. Verify focus and selected values after returning, including after a journal refresh in another tab.
6. Start a planned day early, record partial work and inspect the cycle report. Verify the next scheduled day and the distinction between cycle and block totals.
7. Test these paths with enlarged text, keyboard navigation and VoiceOver. Confirm a user can reach validation errors inside collapsed sections.

## Movement checks in the camera lab

Use both characters for each check. Switching views must preserve the pose.

- **Standing dumbbell curl.** Compare the opening 70° view with the full arc at 90° and the grip at 0°.
- **Back squat.** Inspect foot contact, depth and bar path in profile and at an angle.
- **Bench press.** Check grip, elbow position and bar path from the side and overhead.
- **Conventional deadlift.** Check when the plates leave the floor, how the hips and knees move together, how the bar clears the legs and whether the grip holds on the descent.
- **Lat pulldown.** Check contact with the seat and thigh pads, handle clearance in front of the face and weight stack travel.
- **Lateral raise.** Compare elbow heights, check clearance at the thighs and follow shoulder girdle rotation and both dumbbell paths.

See the [motion references](motion-research.md) and [exercise authoring guide](exercise-library.md) for contact checks and review criteria. Profile SVG playback on a physical phone before considering another renderer.
