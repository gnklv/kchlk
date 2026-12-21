# KCHLK roadmap

KCHLK started with six exercises using the same model in the main app and the camera lab. They are the standing dumbbell biceps curl, barbell back squat, flat barbell bench press, conventional barbell deadlift, seated lat pulldown and standing dumbbell lateral raise. The [animation engine guide](animation-engine.md) describes the shared movement contract.

The curl opens at 70° so the biceps and dumbbell path are both visible. The 90° profile shows the full arc without foreshortening. The front view at 0° shows the grip. The bench press also has an overhead view. Expert review of exercise technique is still pending.

The [exercise library design](exercise-library.md) covers safe expansion, the [variant register](exercise-register.md) lists 46 demonstrations, and the [brief](exercise-brief.md) records each review.

## What we want to learn

**First demo.** Can someone open an exercise on a phone and tell within a few seconds what moves, where the movement starts and ends, and which muscle is highlighted? Ask them to show both endpoints, identify the highlighted area and choose a view that shows the hand. Let them try without coaching from the developer. Record where they need help.

**First gym release.** Users can build a workout, review technique, log sets and see their previous results at the next session. The entire workflow should work offline after the first load. Automated recommendations come later.

## Milestones and acceptance criteria

| Milestone | What to try | Ready to move on when |
| --- | --- | --- |
| 1. Camera views | Compare the same dumbbell curl from several angles. | The primary and secondary views each reveal a specific detail. |
| 2. Reference exercise | Play a full repetition and inspect each phase on both characters. | Changing views preserves the pose. The hand, dumbbell and trajectory agree. The [first migration checks](animation-engine.md#acceptance-criteria-for-the-first-migration) pass. |
| 3. Engine validation | Compare the squat and bench press in profile and at an angle. Inspect the press from above. | The squat maintains its points of support. Both hands stay on the bar during the press. Two views have been checked for clarity and smooth playback on a phone. |
| 4. Catalog | Find and open any of the six exercises, including the deadlift, pulldown and lateral raise. | Each variant has a stable ID, equipment list, phases, verified views, muscle roles and a technique review status. |
| 5. Training log | Build a workout manually, record and correct a set, finish the workout and repeat it. | Unfinished sessions and history survive a restart. Editing a plan preserves actual results. The log distinguishes different ways of recording weight. |
| 6. Gym PWA | Install the app, open a workout offline, review technique and resume logging. | Phone tests cover cold starts after the first load, airplane mode and updates that preserve data. Users can export data and restore it successfully. |
| 7. Programs and progress | Compare equivalent sets, choose a program and get a recommendation for the next workout. | Rules have been checked against sources and sample histories. Users can see the reasoning behind each suggestion and edit or reject it. |

The milestones describe the order of demos. Work on the training log can begin with a single exercise after milestone 2. Illustration caching can be tested after milestone 3. Both can start before the full catalog is available.

## Program engine

The [readiness audit](program-audit.md) defines three sample weeks. The [engine design](program-engine.md) now covers three read-only previews with weekly constraints. Manual programs support local versioning, planned sessions and repeatable cycles. Comparable history and optional load guidance are available. Validate the prompts against recorded responses and the repeat baseline before automating any changes. Current demonstrations await specialist review.

## Movement checks in the camera lab

Use both characters for each check.

- **Bench press.** Check grip, elbow position and bar path.
- **Conventional deadlift.** Check when the plates leave the floor, how the hips and knees move together, how the bar clears the legs and whether the grip holds on the descent.
- **Lat pulldown.** Check contact with the seat and thigh pads, handle clearance in front of the face and weight stack travel.
- **Lateral raise.** Compare elbow heights, check clearance at the thighs and follow shoulder girdle rotation and both dumbbell paths.

All 46 movements now share one contract. The catalog, technique previews and local training log use the same exercise IDs. Production builds include offline startup and versioned backup restore. Test both on physical phones before release. Repeating a completed free workout is still pending. The [tool review and ten reference exercises](motion-research.md) describe the next experiment and limitations of available motion sources.

## Workflow for each exercise

1. **Research.** Before drawing, document the precise variant, sources and questions for a specialist using the [research plan](methodology.md). Review technique from the first exercise onward. Mark demonstrations as preliminary until an expert reviews them.
2. **Design and animation.** Check the endpoints and intermediate poses. Assess silhouette and muscle visibility on a phone. Compare the movement with a reference demonstration of the same variant.
3. **Development and review.** Check geometry, return motion, camera changes and independence of pose calculations from Vue. Run `pnpm test` and `pnpm build`. Test the controls manually on the target device.
4. **Publication.** Record technical readiness, visual review and the specialist's assessment separately. All three are required before publishing a demonstration as technique instruction.

## Research and technical decisions

Collect technique references alongside animation work. Before building the log, agree on weight units, how to record each side, substitutions and skipped exercises. Before automating program selection, assess how goals, experience, available equipment, training history and sex affect the applicability of each recommendation. Character selection only changes the illustration.

Measure SVG playback on a physical phone using the squat and bench press. Compare Canvas 2D if profiling shows that drawing takes a substantial share of frame time. The [engine guide](animation-engine.md#adding-an-exercise) covers how to add exercises. A free camera remains deferred.
