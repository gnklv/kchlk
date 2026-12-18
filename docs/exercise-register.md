# Exercise register

Planning inventory, December 2026. The running app has six demonstrations. The other 40 rows are candidate scopes for research. Only live IDs are durable. The order reflects missing capabilities and reuse opportunities, not a workout prescription. Names here describe variants in English. Each published entry needs its own Russian and English copy.

[Architecture and migration](exercise-library.md) · [Variant brief](exercise-brief.md) · [Evidence policy](methodology.md)

## Reading the register

- A row specifies one setup to avoid counting a synonym twice. Related variants can share motion code. The first six load labels describe current logging. Later rows propose semantics to validate.
- **Bar** means total including the bar. **Each** means per dumbbell. **Stack** means the displayed setting on an identified machine. **Plates** means plates added to an identified machine, excluding its sled. **BW** means reps without an external load field. **Assist** records positive assistance separately. **Time** means elapsed seconds. **Side** requires left and right results. Side tracking and new measurement modes are pending.
- Equipment lists are planning notes. The production manifest must distinguish all required items, optional items and alternative setups. A supported machine configuration is one item with a specific equipment identity.
- No candidate is approved for automatic programs. Each source is a starting point for the stated question. It does not settle the entire technique, camera, muscle map or suitability for a particular user. Stay in research until the exact setup has been checked.

## Existing demonstrations

| # | Stable ID and link | Exact scope | Load | Reuse candidate |
| --- | --- | --- | --- | --- |
| 01 | `barbellBenchPress` · [/bench](http://127.0.0.1:5173/bench) | Flat barbell bench press | Bar | Supine press and bench camera |
| 02 | `barbellSquat` · [/squat](http://127.0.0.1:5173/squat) | High-bar back squat | Bar | Standing squat and back rack |
| 03 | `latPulldown` · [/pulldown](http://127.0.0.1:5173/pulldown) | Seated front pulldown | Stack | High pulley and seated support |
| 04 | `dumbbellLateralRaise` · [/lateral-raise](http://127.0.0.1:5173/lateral-raise) | Standing bilateral lateral raise | Each | Paired dumbbell grips |
| 05 | `conventionalBarbellDeadlift` · [/deadlift](http://127.0.0.1:5173/deadlift) | Conventional deadlift from floor | Bar | Hinge with shared bar |
| 06 | `dumbbellBicepsCurl` · [/biceps](http://127.0.0.1:5173/biceps) | Standing single-arm dumbbell curl | Each | Elbow flexion and stationary limb |

All six await specialist review. Do not infer approval from the current preview flag. Historical single-arm sets lack a side field. Leave the side unknown.

## First expansion • 10 research briefs

| # | Candidate ID | Scope and equipment | Load | First engineering and research question |
| --- | --- | --- | --- | --- |
| 07 | `romanianBarbellDeadlift` | Romanian deadlift from standing, barbell | Bar | Can we reuse the hinge while changing start, knee motion and reversal without enforcing floor contact? [Comparison of deadlift variants](https://pubmed.ncbi.nlm.nih.gov/30662500/) |
| 08 | `seatedCableRow` | Seated low row, neutral close handle, footplates | Stack | Can one cable solver serve a low anchor and a different trunk constraint? [Row and pulldown study](https://pubmed.ncbi.nlm.nih.gov/15228624/) |
| 09 | `barbellHipThrust` | Hip thrust with shoulders on bench, barbell and pad | Bar | Track bench edge, foot contacts and bar at pelvis. Keep floor bridge separate. [Hip extension exercise review](https://pubmed.ncbi.nlm.nih.gov/40276368/) |
| 10 | `seatedDumbbellShoulderPress` | Bilateral seated press, dumbbells, upright backrest | Each | How do the backrest and two independent grips affect usable views? [Press positions and equipment](https://pubmed.ncbi.nlm.nih.gov/23096062/) |
| 11 | `straightBarCablePushdown` | Standing pushdown, high pulley, straight handle | Stack | Pin the upper-arm convention and handle before comparing elbow extension variants. [Arm position study](https://pubmed.ncbi.nlm.nih.gov/35819335/) |
| 12 | `seatedMachineLegExtension` | Seated bilateral knee extension, lever and shin roller | Stack | Check roller travel relative to the shin and the machine pivot. [Knee extension versus leg press](https://pubmed.ncbi.nlm.nih.gov/41630124/) |
| 13 | `lyingMachineLegCurl` | Prone bilateral leg curl, roller machine | Stack | Check prone support and roller position. Separate seated and prone setups. [Training at different lengths](https://pubmed.ncbi.nlm.nih.gov/33009197/) |
| 14 | `inclineSledLegPress` | Bilateral 45-degree plate-loaded sled press | Plates | Model rails and a moving footplate. Verify the exact sled separately. [Multi-joint comparison](https://pubmed.ncbi.nlm.nih.gov/41630124/) |
| 15 | `standingMachineCalfRaise` | Standing bilateral raise, selectorized shoulder pads and step | Stack | Add forefoot pivot and heel path. [Standing versus seated comparison](https://pubmed.ncbi.nlm.nih.gov/38156065/) |
| 16 | `floorCrunch` | Supine bent-knee crunch on a stable floor | BW | Validate changing back contact and segmental flexion. [Stable and labile curl-ups](https://pubmed.ncbi.nlm.nih.gov/10842409/) |

Pair #07 with the first migration. Use #08 to test hardware reuse. Prototype #12 and a timed hold as contract fixtures early, before committing to a common timeline. For each paper check the population, apparatus and range against the proposed variant. Acute activation, joint kinetics and training outcomes answer different questions.

## Second expansion • 15 candidates

| # | Scope | Load | Capability to reuse or introduce |
| --- | --- | --- | --- |
| 17 | Flat dumbbell bench press | Each | Bench plus free grips |
| 18 | Incline barbell bench press | Bar | Adjustable bench and bar |
| 19 | Incline dumbbell bench press | Each | Incline support plus free grips |
| 20 | Chest-supported bilateral dumbbell row on incline bench | Each | Prone support |
| 21 | One-arm dumbbell row with hand and knee on bench | Each, side | Asymmetric support |
| 22 | Standing bent-over barbell row | Bar | Hinge support plus row |
| 23 | Pronated pull-up on fixed bar | BW | Fixed hands and moving body |
| 24 | Goblet squat holding one dumbbell | Each | Two hands on one implement |
| 25 | Dumbbell reverse lunge | Each, side | Changing foot contact |
| 26 | Dumbbell rear-foot-elevated split squat | Each, side | Rear support |
| 27 | Seated bilateral machine leg curl | Stack | Seated lever |
| 28 | Standing bilateral hammer curl | Each | Neutral grips |
| 29 | Standing straight-bar biceps curl | Bar | Shared grip constraint |
| 30 | Standing dumbbell overhead press | Each | Standing overhead reach |
| 31 | Forearm plank on floor | Time | Static support, optional setup motion |

## Third expansion • 15 candidates

| # | Scope | Load | Capability to reuse or introduce |
| --- | --- | --- | --- |
| 32 | Flat dumbbell fly | Each | Supine wide arc |
| 33 | Seated machine chest fly with hand grips | Stack | Paired machine levers |
| 34 | Neutral-grip assisted pull-up with knee pad | Assist | Counterweight direction |
| 35 | Straight-arm high cable pulldown | Stack | Cable and shoulder arc |
| 36 | Plate-loaded hack squat | Plates | Sled and shoulder support |
| 37 | Barbell glute bridge from floor | Bar | Floor support |
| 38 | Standing cable hip abduction with ankle cuff | Stack, side | Ankle attachment |
| 39 | Dumbbell Romanian deadlift | Each | Hinge with free grips |
| 40 | Seated plate-loaded calf raise | Plates | Knee pad and forefoot pivot |
| 41 | Seated reverse machine fly | Stack | Reverse levers |
| 42 | One-arm low cable lateral raise | Stack, side | Cross-body cable |
| 43 | Incline bilateral dumbbell curl | Each | Bench and elbow flexion |
| 44 | Standing overhead rope cable extension | Stack | Flexible split attachment |
| 45 | Lying EZ-bar triceps extension on flat bench | Bar | Shared bent bar |
| 46 | Forearm side plank on floor | Time, side | Lateral support and two timers |

## When to start testing programs

Use coverage fixtures instead of a total count. A minimal gym scenario should exercise horizontal and vertical pushes and pulls, knee- and hip-dominant lower-body work and a trunk option. Test a second scenario with different equipment. Report uncovered requests and reasons, including unavailable apparatus, missing review, unsupported measurement or absent animation. The first expansion still lacks many compatible replacements. Never treat a full row count as evidence of a complete plan.

