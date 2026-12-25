# Scaling the KCHLK exercise library

The [registry](../src/exercises/library/index.ts) ships 100 demonstrations. The original 46 each own a [manifest](../src/exercises/library/barbellSquat/manifest.ts) and a [motion module](../src/exercises/library/barbellSquat/motion.ts). The [register](exercise-register.md) lists the current variants and supporting research. Use the [variant brief](exercise-brief.md) before implementation.

The other 54 variants share a [manifest module](../src/exercises/library/expansion.ts) and [lazy motion module](../src/exercises/library/expanded/motions.ts). The [rig](../src/exercises/library/expanded/rig.ts) binds the limbs and trunk. Separate routines solve presses, pulls, arm work and lower-body or trunk movements. Each ID has a distinct record and path. [Selection groups](../src/catalog/variants.ts) are independent of solver routing and planning eligibility.

## The acceptance test for this architecture

A new variant of a supported movement should need one feature folder and one explicit registration. It should appear in search, profile ranking, the lab, a shareable link, the full viewer and workout preview. No edits to those screens or to journal validation. Existing IDs and recorded results survive. A new physical mechanism or log format can require deliberate extension of the engine.

## Implemented boundaries

- Register a stable key, a static manifest and a literal dynamic import in one place. Follow the [engine guide](animation-engine.md#adding-an-exercise). The key identifies the exercise variant. The journal also stores separate entry and set IDs. The slug provides the public path and lab flag. Registry order controls the lab menu, `labOrder` resolves simultaneous flags and `catalogOrder` sets the default catalog order.
- Search, profile ranking, load labels, cameras, lab controls and journal validation read metadata without running a solver. The public viewer loads the selected motion. The lab, component gallery and geometry tests use the eager [adapter](../src/exercises/domain/movements.ts).
- All 100 demonstrations await specialist review. All registered variants participate in automatic draft selection subject to slot constraints.
- Completed legacy weight-and-repetition entries with unknown IDs display the stored ID and results read-only. Drafts and favorites still require active keys. Migrate these references before retiring any exercise. This change requires no IndexedDB schema migration.

## Variant identity

A family groups similar movements for authoring and discovery. A variant is the durable unit of technique, planning and comparison. A demonstration revision describes how the variant looks. An entry is a particular occurrence in a workout. Never use a route, ordinal, current translation or animation filename as a persisted exercise ID.

| Change | Identity decision |
| --- | --- |
| Better drawing, new camera, localization or alternate character | Preserve the variant ID. Update presentation revision. |
| Conventional to Romanian deadlift, barbell to dumbbells or floor bridge to bench-supported hip thrust | Separate variants. Reuse the relevant solvers and art. |
| Same cable movement on another machine | Preserve the variant when the setup remains equivalent. Use machine identity for comparison. |
| Same exercise twice in a session | Two entry IDs, one variant ID. |
| Same unilateral exercise on opposite sides | Side belongs to the result. The demo can mirror the movement. |

Use an explicit, type-checked registry with literal dynamic imports. New variants should be easy to find in review. Do not scan the filesystem at runtime or build a custom plugin language.

### Catalog choices

The [variant picker](../src/catalog/variants.ts) uses inline controls for complete groups and a list for irregular groups. A flat or incline bench press has three implements in each position (barbell, dumbbells and Smith machine). The six combinations have separate exercise IDs. Keep UI grouping independent of the animation family and [replacement policy](../src/programs/domain/catalogPolicy.ts).

When testing a new group, switch between variants during playback and while paused. Check phase, camera, equipment label, favorite, note and load basis. Confirm that the catalog adds the selected ID. Quick technique views and historical results must retain the recorded ID.

## Authoring

| Level | Add | Example | What stays unchanged |
| --- | --- | --- | --- |
| A. Configuration | Reviewed grip, support, geometry parameters and presets of an existing recipe | Incline bench press | Core, UI and logging |
| B. Composition | New combination of supported grips, trajectories and contacts | Romanian deadlift using hinge and bar components | Generic renderer and player |
| C. Capability | An unsupported constraint, timeline, muscle surface or measurement | Sled, articulated roller, static hold | Previously registered exercise folders |

### Frame contract

1. Evaluate the timeline at an arbitrary point. A repetition can have named phases, including a pause. A hold can render a fixed pose without a return leg. Training duration is independent of illustration playback.
2. Solve the skeleton and equipment once in world coordinates. Each constraint has one driver. For example, a bar can drive both hands, while a dumbbell can follow a grip. Never solve both directions in the same pass.
3. Emit named landmarks, rigid transforms, active contacts, optional highlight dynamics and an optional tracking point. The same landmark drives marker and path. A plank can omit both. Do not force a stationary hold through a dummy repetition.
4. Supply a drawing recipe for existing shared body parts, equipment and muscle layers. Add a specialized layer only for geometry the primitives cannot express. The generic projector never switches on an exercise ID. SVG stays the delivery format.
5. Render and inspect the same solved frame. Declare fixed, sliding, pivoting and phase-limited contacts in support-local coordinates. Keep the current lab checks as regression fixtures for existing variants. Test the relevant constraints instead of asserting two fixed feet on every future variant.

Example of a useful counterexample: a sled press can preserve every limb length yet slide the feet through the plate. Check the feet in plate coordinates. In a pull-up the hands stay fixed in world space. In a crunch the back contact changes. A check that accepts all three based only on segment lengths provides false confidence.

## Planning

All registered exercises can appear as optional additions to Auto. Specific template objectives, equipment, pain flags, load types and side rules still restrict choices. See the [selection audit](auto-selection-audit.md) and [replacement matrix](variant-review.md#reproducing-the-matrix). A pending review is separate from the ability to record or suggest an exercise.

A replacement must match the purpose of the planned slot, relevant movement pattern and constraints, fit the available apparatus and preserve logging compatibility. Explain differences and let the user choose a change for today or a plan revision. Same muscle involvement alone is insufficient. Never copy kilograms between variants by default. If no candidate fits, report the exact gap.

## Journal compatibility

IndexedDB v4 stores stable exercise, entry and set identifiers. Drafts preserve input strings. Recorded holds use seconds and assisted pull-ups use `assistanceKg` and reps. Preserve legacy entries with unknown sides. See [journal storage](journal-storage.md) before extending or migrating measurement types.

| Example | Recorded value | Forbidden shortcut |
| --- | --- | --- |
| Barbell bench press | Total kg including bar and reps | Count plates only |
| Single-arm row | Kg, reps and working side per set | Infer the other side or combine both sides |
| Two dumbbells | Kg per dumbbell and reps | Double the displayed kg retrospectively |
| Cable or sled | Displayed stack setting or added plates plus apparatus key | Compare settings on unrelated machines |
| Reverse lunge or Bulgarian split squat | Front leg, kg per dumbbell and reps | Label the rear leg as the working side |
| Unassisted pull-up or bodyweight crunch | Reps | Require entering zero kg |
| Low cable abduction | Stack setting, reps and moving leg or arm | Log the support side |
| Assisted pull-up | Assistance and reps | Treat more assistance as more external load |
| Forearm plank | Whole seconds per hold | Store seconds as reps |
| Side plank | Seconds per side | Invent reps or infer the unrecorded side |

## Performance and offline use

Each ExerciseThumb samples one pose without a player or path. IntersectionObserver mounts illustrations within 180 CSS pixels above and below the scroll container. Browsers without this API render all thumbnails. Load lightweight metadata first. Reserve card size, mount visible thumbnails with a small overscan, release distant illustrations and cancel obsolete asynchronous results after filtering. Use one active interactive viewer. Do not share raw SVG fragment IDs between repeated instances.

The [offline build](../build/offline.mjs) includes lazy motion chunks. Check a direct link to an unopened exercise after restarting offline.

## Definition of done for one addition

- Unique permanent ID, path, lab key and aliases. Both languages searchable. The profile, catalog, viewer and lab resolve the same definition.
- Exact setup, references, muscle roles, limitations and decision history recorded. The [EMG interpretation paper](https://pubmed.ncbi.nlm.nih.gov/35006527/) explains why activation amplitude is not a validated predictor of growth.
- Both models pass geometry, attachment and visibility checks. Sample the complete cycle including reversal or use hold-specific checks. Test seeking, looping, 0°, 90°, 180°, oblique views and the recommended views. Inspect both themes and any optional layers.
- A valid set survives save, reload and history. Invalid input is rejected. No silent transfer of a load across different comparison keys. Free and planned work keep distinct entry identities.
- Add at least one counterexample that the shared checks alone would miss. Verify existing variants and old logs before release.

## Exercise naming

Use the full English exercise name in code. Include the equipment when it distinguishes variants, such as `BarbellBenchPress` and `DumbbellBenchPress`.

- Use camelCase for modules and tests, as in `dumbbellBicepsCurl.ts` and `dumbbellBicepsCurl.test.ts`.
- Name pose functions `get<Exercise>Pose`, as in `getDumbbellBicepsCurlPose`.
- Use PascalCase and the `Figure` suffix for Vue components and their files, as in `ContourFigure.vue`.
