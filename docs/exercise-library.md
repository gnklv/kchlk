# Scaling the KCHLK exercise library

The [registry](../src/exercises/library/index.ts) ships 100 demonstrations. The original 46 each own a [manifest](../src/exercises/library/barbellSquat/manifest.ts) and a [motion module](../src/exercises/library/barbellSquat/motion.ts). The [register](exercise-register.md) lists the current variants and supporting research. Use the [variant brief](exercise-brief.md) before implementation.

The next 54 variants share a [manifest directory](../src/exercises/library/expansion.ts) and [lazy motion module](../src/exercises/library/expanded/motions.ts). The [rig](../src/exercises/library/expanded/rig.ts) binds the limbs and trunk. Separate routines solve presses, pulls, arm work and lower-body or trunk movements. Each ID has a distinct record and path. [Selection groups](../src/catalog/variants.ts) are independent of solver routing and planning eligibility.

## The acceptance test for this architecture

A new variant of a supported movement should need one feature folder and one explicit registration. It should appear in search, profile ranking, the lab, a shareable link, the full viewer and workout preview. No edits to those screens or to journal validation. Existing IDs and recorded results survive. A new physical mechanism or log format can require deliberate extension of the engine.

## Implemented boundaries

- Register a stable key, a static manifest and a literal dynamic import in one place. Follow the [engine guide](animation-engine.md#adding-an-exercise). The key identifies the exercise variant. The journal also stores separate entry and set IDs. The slug provides the public path and lab flag. Registry order controls the lab menu, `labOrder` resolves simultaneous flags and `catalogOrder` sets the default catalog order.
- Search, profile ranking, load labels, cameras, lab controls and journal validation read metadata without running a solver. The public viewer loads the selected motion. The lab, component gallery and geometry tests use the eager [adapter](../src/exercises/domain/movements.ts).
- The preview badge preserves existing UI behavior. Review is pending for all 100. Neither catalog presence nor a missing badge qualifies a variant for automatic plans.
- Completed legacy weight-and-repetition entries with unknown IDs display the stored ID and results read-only. Drafts and favorites still require active keys. Migrate these references before retiring any exercise. This change requires no IndexedDB schema migration.
- Existing solvers remain in `domain`. New pose shapes may still need skeleton and illustration adapters. The sections below describe further work on rendering, planning and measurement.

## Audit before migration at `e04df2e`

| Previous dependency | What breaks at scale | Proposed boundary |
| --- | --- | --- |
| [movements.ts](../src/exercises/domain/movements.ts) defines ExerciseId from executable animations | A journal import pulls motion code into the dependency graph. A retired key can fail validation of the entire journal. | Small identity directory, separate persisted references and lazy motion loading |
| [Catalog](../src/catalog/catalog.ts), [labels](../src/exercises/presentation/exercises.ts), [roles](../src/exercises/domain/muscleRoles.ts), [views](../src/exercises/presentation/exerciseViews.ts) and movements each list the variants | One new variant has at least five registration points. The default locale and playback state can leak into metadata. | One typed manifest per variant with localized data and pure references |
| [Skeleton](../src/exercises/domain/skeleton.ts), [model](../src/exercises/illustration/model.ts), [details](../src/exercises/illustration/details.ts), [scene](../src/exercises/illustration/scene.ts) and [SVG](../src/exercises/illustration/ContourFigure.vue) identify pose shapes | A new pose can require coordinated edits across the drawing pipeline. | Adapt solved poses into a common frame before rendering |
| [Inspection tests](../src/exercises/domain/inspection.test.ts) assume two fixed feet and specific bone counts | Pull-ups, moving footplates and changes in contact violate standing assumptions. | Common invariants plus declared contact and rig checks |
| [Training log](../src/training/log.ts) assumes weight and reps and deduplicates by exercise | Holds, bodyweight work, sided results and repeated slots lose meaning. | Separate entry identity, measurement schema and historical snapshots |
| [Profile ranking](../src/catalog/personalization.ts) treats glutes specially, gear is one string | A bench press requires a bench as well as a bar. A filter category cannot describe all training priorities. | Many-to-many priority tags and explicit equipment requirements |

Keep the pure 3D solvers, deterministic seeking, shared path sampling, SVG art, 180° control, two models and lab. [Current engine](animation-engine.md) remains the baseline during migration.

## 1. One published variant, one owner

A family groups similar movements for authoring and discovery. A variant is the durable unit of technique, planning and comparison. A demonstration revision describes how the variant looks. An entry is a particular occurrence in a workout. Never use a route, ordinal, current translation or animation filename as a persisted exercise ID.

| Change | Identity decision |
| --- | --- |
| Better drawing, new camera, localization or alternate character | Preserve the variant ID. Update presentation revision. |
| Conventional to Romanian deadlift, barbell to dumbbells or floor bridge to bench-supported hip thrust | Separate variants. Reuse the relevant solvers and art. |
| Same cable movement on another machine | Preserve the variant when the setup remains equivalent. Use machine identity for comparison. |
| Same exercise twice in a session | Two entry IDs, one variant ID. |
| Same unilateral exercise on opposite sides | Side belongs to the result. The demo can mirror the movement. |

Use an explicit, type-checked registry with literal dynamic imports. New variants should be easy to find in review. Do not scan the filesystem at runtime or build a custom plugin language.

```text
exercises/
  library/
    index.ts                       one registration per variant
    romanianBarbellDeadlift/
      manifest.ts                  lightweight product facts and labels
      motion.ts                    parameters or a custom solver
      scene.ts                     only when shared recipes are insufficient
      checks.test.ts               variant-specific tests
      review.md                    references and open questions
  families/                        reusable hinge, press, row and other solvers
  equipment/                       bar, cable, bench, lever, sled and attachment rules
  illustration/                    shared silhouette, muscles, depth and projection
  presentation/                    player, controls and view adapters
```

The proposed split is logical. Move existing files only when migrating their responsibilities. A folder may contain a single manifest and tests if it reuses a complete demonstration. Keep shared abstractions close to their first two real consumers.

```ts
// Design sketch. The first six keep their current keys and paths.
const library = {
  conventionalBarbellDeadlift: {
    manifest: conventional,
    load: () => import("./conventionalBarbellDeadlift/motion"),
  },
  romanianBarbellDeadlift: {
    manifest: romanian,
    load: () => import("./romanianBarbellDeadlift/motion"),
  },
} as const satisfies Record<string, Registration>

type ActiveExerciseId = keyof typeof library
```

Use the registry key as the sole ID. Registration validates the manifest and loader types. Export a pure metadata projection for domain queries. Derive route and alias lookup, catalog lists, translations, equipment facets, lab menu and availability from it. No Vue refs, DOM objects, geometry imports or side effects in a manifest. Keep display ordering explicit and deterministic. A label change never resets favorites.

### Target manifest fields for planning and publication

| Field group | Contents |
| --- | --- |
| Discovery | Canonical slug, legacy routes, localized names and aliases, localized summary, display order |
| Semantics | Family, patterns, priority tags, phases, laterality, support and grip |
| Requirements | Alternatives of complete equipment sets, optional items and required attachment types |
| Anatomy | Primary, assisting and stabilizing muscle IDs, illustrated subset, optional phase differences |
| Logging | Measurement kind, load basis, side convention, machine comparability and schema version |
| Demonstration | Recipe reference, thumbnail frame, ordered camera presets, range and optional controls |
| Publication | Visibility, evidence reference, review scope, revision and explicit program eligibility |

Avoid parallel editable copies of these facts. Keep muscle IDs, equipment capabilities and translation keys in shared vocabularies. Validate references at build time. The planner reads the same metadata as the catalog, with stricter eligibility predicates.

## 2. Add the smallest mechanism that fits

| Level | Add | Example | What stays unchanged |
| --- | --- | --- | --- |
| A. Configuration | Reviewed grip, support, geometry parameters and presets of an existing recipe | Incline press once a configurable bench exists | Core, UI and logging |
| B. Composition | New combination of supported grips, trajectories and contacts | Romanian deadlift using hinge and bar components | Generic renderer and player |
| C. Capability | An unsupported constraint, timeline, muscle surface or measurement | Sled, articulated roller, static hold | Previously registered exercise folders |

These levels describe reuse after migration. The first inclined bench or hinge variation may expose a missing capability. Build fixtures for it before claiming level A. New biomechanics still require review at every level.

### Frame contract

1. Evaluate the timeline at an arbitrary point. A repetition can have named phases, including a pause. A hold can render a fixed pose without a return leg. Training duration is independent of illustration playback.
2. Solve the skeleton and equipment once in world coordinates. Each constraint has one driver. For example, a bar can drive both hands, while a dumbbell can follow a grip. Never solve both directions in the same pass.
3. Emit named landmarks, rigid transforms, active contacts, optional highlight dynamics and an optional tracking point. The same landmark drives marker and path. A plank can omit both. Do not force a stationary hold through a dummy repetition.
4. Supply a drawing recipe for existing shared body parts, equipment and muscle layers. Add a specialized layer only for geometry the primitives cannot express. The generic projector never switches on an exercise ID. SVG stays the delivery format.
5. Render and inspect the same solved frame. Declare fixed, sliding, pivoting and phase-limited contacts in support-local coordinates. Keep the current lab checks as regression fixtures for existing variants. Test the relevant constraints instead of asserting two fixed feet on every future variant.

Example of a useful counterexample: a sled press can preserve every limb length yet slide the feet through the plate. Check the feet in plate coordinates. In a pull-up the hands stay fixed in world space. In a crunch the back contact changes. A check that accepts all three based only on segment lengths provides false confidence.

## 3. Publication and planning

Keep three independent decisions.

- **Visibility** — research only, lab, public preview, public or retired. The lab can exercise a prototype before it appears in the catalog.
- **Review** — evidence, motion, visual and specialist review each refer to a particular variant revision. The current preliminary flag only controls a label. Passing automated checks cannot certify technique.
- **Eligibility** — manual logging and automatic selection are separate. Automatic selection defaults to off and requires an explicit review decision, compatible logging and an available demonstration. A material change reopens affected reviews.

A priority is a ranking hint. The catalog keeps alternatives visible. Planning requires a complete compatible setup. Model equipment as any one of several complete requirement sets. A flat barbell press may require the bar, compatible rack and bench together. The current profile’s six gear categories cannot prove this. Ask for missing inventory details when needed, and keep unknown distinct from absent. Never interpret a historical barbell preference as access to every barbell station.

A replacement must match the purpose of the planned slot, relevant movement pattern and constraints, fit the available apparatus and pass the same review gates. Explain differences and let the user choose a change for today or a plan revision. Same muscle involvement alone is insufficient. Never copy kilograms between variants by default. If no candidate fits, report the exact gap.

## 4. Historical compatibility before new load types

Keep active IDs typed, but decode persisted references independently of the active animation map. Use a historical directory of immutable legacy meanings, including all 100 current IDs and their load conventions. Never recycle an ID. Keep deprecated routes as aliases when a name changes.

| Case | Expected behavior |
| --- | --- |
| Known active variant | Current card and historical measurement semantics |
| Retired variant | Read-only result with saved title or historical directory entry. Preserve the original ID. No new planning. |
| Unknown ID from newer data | Preserve structurally valid work. Use a read-only fallback, disable unsupported actions and retain the original payload. Never drop the entire journal for one missing demo. |
| Unknown measurement format or malformed payload | Preserve raw data for recovery. Do not reinterpret, auto-complete or silently discard it. |
| Missing animation chunk | Keep text and recorded sets accessible. Offer a retry. Do not claim full offline readiness. |

Drafts and results use a measurement union. Holds store only `seconds` as raw text in drafts and positive whole seconds in history. Assisted pull-ups reuse the draft weight input with an assistance label. Completed sets store `assistanceKg` and `reps` so the counterweight remains identifiable after a variant retires. Existing weight and rep records retain their original shape. IndexedDB stores both formats in the existing object stores. Future incompatible changes require a versioned migration of both drafts and history. Preserve current numeric kilogram precision and raw decimal-comma input. Snapshot the variant ID, manifest revision, fallback title, metric version, load basis and relevant apparatus at log time. IndexedDB v3 stores stable entry and set identifiers. Preserve legacy unknown machine and side explicitly.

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

## 5. Performance and offline use

Each ExerciseThumb samples one pose without a player or path. IntersectionObserver mounts illustrations within 180 CSS pixels above and below the scroll container. Browsers without this API render all thumbnails. Load lightweight metadata first. Reserve card size, mount visible thumbnails with a small overscan, release distant illustrations and cancel obsolete asynchronous results after filtering. Use one active interactive viewer. Do not share raw SVG fragment IDs between repeated instances.

### Local sizing experiment before migration

Isolated desktop Chrome, current Vite dev server, 390 × 844 viewport. Mounted the real Vue ExerciseThumb in a two-column grid with 170 × 140 cells and a fixed male model. Repeated the same six IDs eight times to simulate 48 cells. Warmed with six, then measured synchronous mount through a forced layout three times per case. The last case used eight full components and forty reserved spaces. No production code was changed for the experiment.

| Cells | Mounted figures | Mount and layout samples, ms | Median, ms | Descendant elements |
| --- | --- | --- | --- | --- |
| 6 | 6 | 72, 70, 70 | 70 | 1,296 |
| 48 | 48 | 559, 592, 545 | 559 | 10,361 |
| 48 | 8 | 103, 103, 99 | 103 | 1,766 |

This measures DOM creation and layout on one machine. It excludes paint, scrolling, download, cold caches and real device performance. Eight is an experiment, not a fixed production window. Test responsive overscan, focus retention and rapid scrolling before choosing a limit. Benchmark a production build with 6, 48 and 100 items on target phones. Measure first visible grid, scroll stalls, model switches, memory after repeated filtering and time to open a player.

Load motion by family or variant only when needed for a visible figure. A tracking cache must include the variant revision and relevant shape. Any rendered thumbnail cache must also account for model, camera, theme, appearance, phase and renderer revision. Start without persistent thumbnail caches. When PWA support ships, include lazy chunks in the offline release manifest and verify direct links after an offline restart. Lazy execution and offline availability are separate decisions.

## 6. Rollout in reviewable increments

1. Protect the six shipped IDs, routes, lab links, load conventions and both translations. Preserve representative legacy journal fixtures. Keep old reader APIs as adapters during migration.
2. Extract the metadata directory and historical resolver. Move one existing exercise first, then the other five. No UI or projection changes. Remove duplicate sources once all consumers use projections. Test retirement and missing IDs before permitting deletion.
3. Split static thumbnails from playback. Bound offscreen work and rerun the benchmark. Keep list/grid switching, favorites, filtering, model selection and focus intact.
4. The [barbell hinge](../src/exercises/families/barbellHinge.ts) now supports conventional and Romanian deadlifts. Both strategies share the drawing pipeline. Keep the full-cycle clearance checks and distinct reversal rules for future additions.
5. The seated low row and pulldown share a cable solver. The seated leg extension uses a rotating lever with moving shin supports. The leg press records total added plates. The unweighted crunch accepts reps alone, with an empty draft weight and zero added load in completed records for compatibility. A variant with `sideBasis` requires a side on every completed draft set. The label identifies the working arm, moving leg or front leg. Older sessions without a side remain readable. The forearm plank uses the duration measurement. Introduce equipment-specific measurement adapters before enabling machine-specific history. Keep legacy inputs functional after each migration.
6. Test planning coverage against realistic inventories and rejected alternatives. Promote individual variants when their gates pass. A target count never grants automatic approval.

### Definition of done for one addition

- Unique permanent ID, path, lab key and aliases. Both languages searchable. The profile, catalog, viewer and lab resolve the same definition.
- Exact setup, references, muscle roles, limitations and decision history recorded. The [EMG interpretation paper](https://pubmed.ncbi.nlm.nih.gov/35006527/) explains why activation amplitude is not a validated predictor of growth.
- Both models pass geometry, attachment and visibility checks. Sample the complete cycle including reversal or use hold-specific checks. Test seeking, looping, 0°, 90°, 180°, oblique views and the recommended views. Inspect both themes and any optional layers.
- A valid set survives save, reload and history. Invalid input is rejected. No silent transfer of a load across different comparison keys. Free and planned work keep distinct entry identities.
- Add at least one counterexample that the shared checks alone would miss. Verify existing variants and old logs before release.

