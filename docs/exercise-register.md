# Exercise register

Planning inventory, December 2026. The running app has 100 demonstrations. Only live IDs are durable. The order reflects missing capabilities and reuse opportunities, not a workout prescription. Names here describe variants in English. Each published entry needs its own Russian and English copy.

[Architecture and migration](exercise-library.md) · [Variant brief](exercise-brief.md) · [Evidence policy](methodology.md)

## Reading the register

- A row specifies one setup to avoid counting a synonym twice. Related variants can share motion code. Load labels describe current logging.
- **Bar** means total including the bar. **Each** means per dumbbell. **Stack** means the displayed setting on an identified machine. **Plates** means plates added to an identified machine, excluding its sled. **BW** means reps without an external load field. **Assist** records positive assistance separately. **Time** means elapsed seconds. **Side** records the chosen side per set. For a side plank, select the supporting forearm. Record the working arm for single-arm rows and the planted front leg for reverse lunges.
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
| 06 | `dumbbellBicepsCurl` · [/biceps](http://127.0.0.1:5173/biceps) | Standing single-arm dumbbell curl | Each + Side | Elbow flexion and stationary limb |
| 07 | `romanianBarbellDeadlift` · [/romanian-deadlift](http://127.0.0.1:5173/romanian-deadlift) | Romanian deadlift from standing | Bar | [Hinge with suspended reversal](../src/exercises/library/romanianBarbellDeadlift/review.md) |
| 08 | `seatedCableRow` · [/cable-row](http://127.0.0.1:5173/cable-row) | Seated low row with a close neutral handle and footplates | Stack | [Seated cable pull](../src/exercises/library/seatedCableRow/review.md) |
| 09 | `barbellHipThrust` · [/hip-thrust](http://127.0.0.1:5173/hip-thrust) | Barbell hip thrust with back supported on a bench and a padded bar | Bar | [Bench pivot and hip extension](../src/exercises/library/barbellHipThrust/review.md) |
| 10 | `seatedDumbbellShoulderPress` · [/shoulder-press](http://127.0.0.1:5173/shoulder-press) | Seated bilateral shoulder press with an upright backrest | Each | [Paired dumbbells and press layers](../src/exercises/library/seatedDumbbellShoulderPress/review.md) |
| 11 | `straightBarCablePushdown` · [/triceps-pushdown](http://127.0.0.1:5173/triceps-pushdown) | Standing straight-bar pushdown on a high pulley | Stack | [Cable drive and triceps layers](../src/exercises/library/straightBarCablePushdown/review.md) |
| 12 | `seatedMachineLegExtension` · [/leg-extension](http://127.0.0.1:5173/leg-extension) | Seated bilateral knee extension | Stack | [Lever and quadriceps layers](../src/exercises/library/seatedMachineLegExtension/review.md) |
| 13 | `lyingMachineLegCurl` · [/leg-curl](http://127.0.0.1:5173/leg-curl) | Prone bilateral leg curl | Stack | [Roller and hamstrings](../src/exercises/library/lyingMachineLegCurl/review.md) |
| 14 | `standingMachineCalfRaise` · [/calf-raise](http://127.0.0.1:5173/calf-raise) | Standing bilateral calf raise | Stack | [Step and shoulder pads](../src/exercises/library/standingMachineCalfRaise/review.md) |
| 15 | `inclineSledLegPress` · [/leg-press](http://127.0.0.1:5173/leg-press) | Bilateral 45° sled press | Plates | [Rails and footplate](../src/exercises/library/inclineSledLegPress/review.md) |
| 16 | `floorCrunch` · [/crunch](http://127.0.0.1:5173/crunch) | Bent-knee floor crunch with forward reach | BW | [Segmental flexion](../src/exercises/library/floorCrunch/review.md) |
| 17 | `dumbbellBenchPress` · [/dumbbell-bench](http://127.0.0.1:5173/dumbbell-bench) | Dumbbell bench press | Each | [Technique and evidence](../src/exercises/library/dumbbellBenchPress/review.md) |
| 18 | `inclineBarbellBenchPress` · [/incline-bench](http://127.0.0.1:5173/incline-bench) | Incline barbell bench press at 30° | Bar | [Technique and evidence](../src/exercises/library/inclineBarbellBenchPress/review.md) |
| 19 | `inclineDumbbellBenchPress` · [/incline-dumbbell-bench](http://127.0.0.1:5173/incline-dumbbell-bench) | Incline dumbbell bench press at 30° | Each | [Technique and evidence](../src/exercises/library/inclineDumbbellBenchPress/review.md) |
| 20 | `chestSupportedDumbbellRow` · [/chest-supported-row](http://127.0.0.1:5173/chest-supported-row) | Chest-supported dumbbell row | Each | [Technique and evidence](../src/exercises/library/chestSupportedDumbbellRow/review.md) |
| 21 | `singleArmDumbbellRow` · [/single-arm-row](http://127.0.0.1:5173/single-arm-row) | Single-arm dumbbell row | Each, side | [Technique and evidence](../src/exercises/library/singleArmDumbbellRow/review.md) |
| 22 | `bentOverBarbellRow` · [/barbell-row](http://127.0.0.1:5173/barbell-row) | Bent-over barbell row | Bar | [Technique and evidence](../src/exercises/library/bentOverBarbellRow/review.md) |
| 23 | `pronatedPullUp` · [/pull-up](http://127.0.0.1:5173/pull-up) | Strict pronated pull-up | BW | [Technique and evidence](../src/exercises/library/pronatedPullUp/review.md) |
| 24 | `dumbbellGobletSquat` · [/goblet-squat](http://127.0.0.1:5173/goblet-squat) | Single dumbbell goblet squat | Each | [Technique and evidence](../src/exercises/library/dumbbellGobletSquat/review.md) |
| 25 | `dumbbellReverseLunge` · [/reverse-lunge](http://127.0.0.1:5173/reverse-lunge) | Dumbbell reverse lunge | Each, side | [Technique and evidence](../src/exercises/library/dumbbellReverseLunge/review.md) |
| 26 | `dumbbellBulgarianSplitSquat` · [/bulgarian-split-squat](http://127.0.0.1:5173/bulgarian-split-squat) | Dumbbell Bulgarian split squat | Each, side | [Technique and evidence](../src/exercises/library/dumbbellBulgarianSplitSquat/review.md) |
| 27 | `seatedMachineLegCurl` · [/seated-leg-curl](http://127.0.0.1:5173/seated-leg-curl) | Seated machine leg curl | Stack | [Technique and evidence](../src/exercises/library/seatedMachineLegCurl/review.md) |
| 28 | `standingDumbbellHammerCurl` · [/hammer-curl](http://127.0.0.1:5173/hammer-curl) | Standing dumbbell hammer curl | Each | [Technique and evidence](../src/exercises/library/standingDumbbellHammerCurl/review.md) |
| 29 | `standingBarbellBicepsCurl` · [/barbell-curl](http://127.0.0.1:5173/barbell-curl) | Standing straight-bar biceps curl | Bar | [Technique and evidence](../src/exercises/library/standingBarbellBicepsCurl/review.md) |
| 30 | `standingDumbbellShoulderPress` · [/standing-shoulder-press](http://127.0.0.1:5173/standing-shoulder-press) | Standing dumbbell shoulder press | Each | [Technique and evidence](../src/exercises/library/standingDumbbellShoulderPress/review.md) |
| 31 | `forearmPlank` · [/plank](http://127.0.0.1:5173/plank) | Forearm plank | Time | [Technique and evidence](../src/exercises/library/forearmPlank/review.md) |
| 32 | `flatDumbbellFly` · [/dumbbell-fly](http://127.0.0.1:5173/dumbbell-fly) | Flat dumbbell fly | Each | [Technique and evidence](../src/exercises/library/flatDumbbellFly/review.md) |
| 33 | `seatedMachineChestFly` · [/machine-fly](http://127.0.0.1:5173/machine-fly) | Seated machine chest fly | Stack | [Technique and evidence](../src/exercises/library/seatedMachineChestFly/review.md) |
| 34 | `assistedNeutralPullUp` · [/assisted-pull-up](http://127.0.0.1:5173/assisted-pull-up) | Assisted neutral-grip pull-up | Assist | [Technique and evidence](../src/exercises/library/assistedNeutralPullUp/review.md) |
| 35 | `straightArmCablePulldown` · [/straight-arm-pulldown](http://127.0.0.1:5173/straight-arm-pulldown) | Straight-arm cable pulldown | Stack | [Technique and evidence](../src/exercises/library/straightArmCablePulldown/review.md) |
| 36 | `plateLoadedHackSquat` · [/hack-squat](http://127.0.0.1:5173/hack-squat) | Plate-loaded hack squat | Plates | [Technique and evidence](../src/exercises/library/plateLoadedHackSquat/review.md) |
| 37 | `barbellGluteBridge` · [/glute-bridge](http://127.0.0.1:5173/glute-bridge) | Barbell glute bridge from floor | Bar | [Technique and evidence](../src/exercises/library/barbellGluteBridge/review.md) |
| 38 | `standingCableHipAbduction` · [/cable-hip-abduction](http://127.0.0.1:5173/cable-hip-abduction) | Standing cable hip abduction with ankle cuff | Stack, side | [Technique and evidence](../src/exercises/library/standingCableHipAbduction/review.md) |
| 39 | `dumbbellRomanianDeadlift` · [/dumbbell-rdl](http://127.0.0.1:5173/dumbbell-rdl) | Dumbbell Romanian deadlift | Each | [Technique and evidence](../src/exercises/library/dumbbellRomanianDeadlift/review.md) |
| 40 | `seatedPlateLoadedCalfRaise` · [/seated-calf-raise](http://127.0.0.1:5173/seated-calf-raise) | Seated plate-loaded calf raise | Plates | [Technique and evidence](../src/exercises/library/seatedPlateLoadedCalfRaise/review.md) |
| 41 | `seatedMachineReverseFly` · [/reverse-fly](http://127.0.0.1:5173/reverse-fly) | Seated machine reverse fly | Stack | [Technique and evidence](../src/exercises/library/seatedMachineReverseFly/review.md) |
| 42 | `singleArmCableLateralRaise` · [/cable-lateral-raise](http://127.0.0.1:5173/cable-lateral-raise) | Single-arm cable lateral raise | Stack, side | [Technique and evidence](../src/exercises/library/singleArmCableLateralRaise/review.md) |
| 43 | `inclineDumbbellBicepsCurl` · [/incline-curl](http://127.0.0.1:5173/incline-curl) | Incline bilateral dumbbell curl | Each | [Technique and evidence](../src/exercises/library/inclineDumbbellBicepsCurl/review.md) |
| 44 | `standingOverheadRopeExtension` · [/overhead-rope-extension](http://127.0.0.1:5173/overhead-rope-extension) | Standing overhead rope cable extension | Stack | [Technique and evidence](../src/exercises/library/standingOverheadRopeExtension/review.md) |
| 45 | `lyingEzBarTricepsExtension` · [/french-press](http://127.0.0.1:5173/french-press) | Lying EZ-bar triceps extension on flat bench | Bar | [Technique and evidence](../src/exercises/library/lyingEzBarTricepsExtension/review.md) |
| 46 | `forearmSidePlank` · [/side-plank](http://127.0.0.1:5173/side-plank) | Forearm side plank on floor | Time, side | [Technique and evidence](../src/exercises/library/forearmSidePlank/review.md) |
| 47 | `pushUp` · [/push-up](http://127.0.0.1:5173/push-up) | Floor push-up | bodyweight | [Review 1](expansion-evidence.md) |
| 48 | `bentOverDumbbellRow` · [/bent-over-dumbbell-row](http://127.0.0.1:5173/bent-over-dumbbell-row) | Bent-over dumbbell row | perDumbbell | [Review 2](expansion-evidence.md) |
| 49 | `seatedMachineChestPress` · [/seated-machine-chest-press](http://127.0.0.1:5173/seated-machine-chest-press) | Seated machine chest press | stack | [Review 3](expansion-evidence.md) |
| 50 | `seatedMachineRow` · [/seated-machine-row](http://127.0.0.1:5173/seated-machine-row) | Seated chest-supported machine row | stack | [Review 4](expansion-evidence.md) |
| 51 | `seatedMachineShoulderPress` · [/seated-machine-shoulder-press](http://127.0.0.1:5173/seated-machine-shoulder-press) | Seated machine shoulder press | stack | [Review 5](expansion-evidence.md) |
| 52 | `standingBarbellOverheadPress` · [/standing-barbell-overhead-press](http://127.0.0.1:5173/standing-barbell-overhead-press) | Strict barbell overhead press | totalBarbell | [Review 6](expansion-evidence.md) |
| 53 | `neutralGripLatPulldown` · [/neutral-grip-lat-pulldown](http://127.0.0.1:5173/neutral-grip-lat-pulldown) | Close neutral-grip lat pulldown | stack | [Review 7](expansion-evidence.md) |
| 54 | `supinatedLatPulldown` · [/supinated-lat-pulldown](http://127.0.0.1:5173/supinated-lat-pulldown) | Supinated lat pulldown | stack | [Review 8](expansion-evidence.md) |
| 55 | `wideGripCableRow` · [/wide-grip-cable-row](http://127.0.0.1:5173/wide-grip-cable-row) | Wide-grip cable row | stack | [Review 9](expansion-evidence.md) |
| 56 | `ropeCablePushdown` · [/rope-cable-pushdown](http://127.0.0.1:5173/rope-cable-pushdown) | Rope triceps pushdown | stack | [Review 10](expansion-evidence.md) |
| 57 | `singleArmCablePushdown` · [/single-arm-cable-pushdown](http://127.0.0.1:5173/single-arm-cable-pushdown) | Single-arm cable pushdown | stack · arm | [Review 11](expansion-evidence.md) |
| 58 | `seatedEzBarPreacherCurl` · [/seated-ez-bar-preacher-curl](http://127.0.0.1:5173/seated-ez-bar-preacher-curl) | Seated EZ-bar preacher curl | totalBarbell | [Review 12](expansion-evidence.md) |
| 59 | `closeGripBarbellBenchPress` · [/close-grip-barbell-bench-press](http://127.0.0.1:5173/close-grip-barbell-bench-press) | Close-grip barbell bench press | totalBarbell | [Review 13](expansion-evidence.md) |
| 60 | `dumbbellFloorPress` · [/dumbbell-floor-press](http://127.0.0.1:5173/dumbbell-floor-press) | Dumbbell floor press | perDumbbell | [Review 14](expansion-evidence.md) |
| 61 | `standingCableChestFly` · [/standing-cable-chest-fly](http://127.0.0.1:5173/standing-cable-chest-fly) | Standing cable chest fly | stack | [Review 15](expansion-evidence.md) |
| 62 | `seatedMachineHipAbduction` · [/seated-machine-hip-abduction](http://127.0.0.1:5173/seated-machine-hip-abduction) | Seated machine hip abduction | stack | [Review 16](expansion-evidence.md) |
| 63 | `seatedMachineHipAdduction` · [/seated-machine-hip-adduction](http://127.0.0.1:5173/seated-machine-hip-adduction) | Seated machine hip adduction | stack | [Review 17](expansion-evidence.md) |
| 64 | `standingCableHipExtension` · [/standing-cable-hip-extension](http://127.0.0.1:5173/standing-cable-hip-extension) | Standing cable hip extension | stack · leg | [Review 18](expansion-evidence.md) |
| 65 | `barbellFrontSquat` · [/barbell-front-squat](http://127.0.0.1:5173/barbell-front-squat) | Barbell front squat | totalBarbell | [Review 19](expansion-evidence.md) |
| 66 | `dumbbellForwardLunge` · [/dumbbell-forward-lunge](http://127.0.0.1:5173/dumbbell-forward-lunge) | Dumbbell forward lunge | perDumbbell · frontLeg | [Review 20](expansion-evidence.md) |
| 67 | `dumbbellStepUp` · [/dumbbell-step-up](http://127.0.0.1:5173/dumbbell-step-up) | Dumbbell step-up | perDumbbell · leg | [Review 21](expansion-evidence.md) |
| 68 | `sumoBarbellDeadlift` · [/sumo-barbell-deadlift](http://127.0.0.1:5173/sumo-barbell-deadlift) | Sumo barbell deadlift | totalBarbell | [Review 22](expansion-evidence.md) |
| 69 | `bodyweightHipExtension` · [/bodyweight-hip-extension](http://127.0.0.1:5173/bodyweight-hip-extension) | 45° bodyweight hip extension | bodyweight | [Review 23](expansion-evidence.md) |
| 70 | `cablePullThrough` · [/cable-pull-through](http://127.0.0.1:5173/cable-pull-through) | Cable pull-through | stack | [Review 24](expansion-evidence.md) |
| 71 | `chinUp` · [/chin-up](http://127.0.0.1:5173/chin-up) | Supinated chin-up | bodyweight | [Review 25](expansion-evidence.md) |
| 72 | `neutralGripPullUp` · [/neutral-grip-pull-up](http://127.0.0.1:5173/neutral-grip-pull-up) | Neutral-grip pull-up | bodyweight | [Review 26](expansion-evidence.md) |
| 73 | `parallelBarDip` · [/parallel-bar-dip](http://127.0.0.1:5173/parallel-bar-dip) | Parallel-bar dip | bodyweight | [Review 27](expansion-evidence.md) |
| 74 | `ropeFacePull` · [/rope-face-pull](http://127.0.0.1:5173/rope-face-pull) | Rope face pull | stack | [Review 28](expansion-evidence.md) |
| 75 | `bentOverDumbbellReverseFly` · [/bent-over-dumbbell-reverse-fly](http://127.0.0.1:5173/bent-over-dumbbell-reverse-fly) | Bent-over dumbbell reverse fly | perDumbbell | [Review 29](expansion-evidence.md) |
| 76 | `dumbbellFrontRaise` · [/dumbbell-front-raise](http://127.0.0.1:5173/dumbbell-front-raise) | Dumbbell front raise | perDumbbell | [Review 30](expansion-evidence.md) |
| 77 | `reverseCrunch` · [/reverse-crunch](http://127.0.0.1:5173/reverse-crunch) | Reverse crunch | bodyweight | [Review 31](expansion-evidence.md) |
| 78 | `kneelingCableCrunch` · [/kneeling-cable-crunch](http://127.0.0.1:5173/kneeling-cable-crunch) | Kneeling rope cable crunch | stack | [Review 32](expansion-evidence.md) |
| 79 | `hangingKneeRaise` · [/hanging-knee-raise](http://127.0.0.1:5173/hanging-knee-raise) | Hanging knee raise | bodyweight | [Review 33](expansion-evidence.md) |
| 80 | `standingDumbbellCalfRaise` · [/standing-dumbbell-calf-raise](http://127.0.0.1:5173/standing-dumbbell-calf-raise) | Standing dumbbell calf raise | perDumbbell | [Review 34](expansion-evidence.md) |
| 81 | `sledCalfPress` · [/sled-calf-press](http://127.0.0.1:5173/sled-calf-press) | Sled calf press | plates | [Review 35](expansion-evidence.md) |
| 82 | `standingEzBarBicepsCurl` · [/standing-ez-bar-biceps-curl](http://127.0.0.1:5173/standing-ez-bar-biceps-curl) | Standing EZ-bar curl | totalBarbell | [Review 36](expansion-evidence.md) |
| 83 | `smithBenchPress` · [/smith-bench-press](http://127.0.0.1:5173/smith-bench-press) | Smith machine bench press | plates | [Review 37](expansion-evidence.md) |
| 84 | `inclineSmithBenchPress` · [/incline-smith-bench-press](http://127.0.0.1:5173/incline-smith-bench-press) | Incline Smith machine bench press | plates | [Review 38](expansion-evidence.md) |
| 85 | `smithSquat` · [/smith-squat](http://127.0.0.1:5173/smith-squat) | Smith machine back squat | plates | [Review 39](expansion-evidence.md) |
| 86 | `chestSupportedTBarRow` · [/chest-supported-t-bar-row](http://127.0.0.1:5173/chest-supported-t-bar-row) | Chest-supported T-bar row | plates | [Review 40](expansion-evidence.md) |
| 87 | `plateLoadedInclineChestPress` · [/plate-loaded-incline-chest-press](http://127.0.0.1:5173/plate-loaded-incline-chest-press) | Plate-loaded incline chest press | plates | [Review 41](expansion-evidence.md) |
| 88 | `plateLoadedShoulderPress` · [/plate-loaded-shoulder-press](http://127.0.0.1:5173/plate-loaded-shoulder-press) | Plate-loaded shoulder press | plates | [Review 42](expansion-evidence.md) |
| 89 | `assistedParallelBarDip` · [/assisted-parallel-bar-dip](http://127.0.0.1:5173/assisted-parallel-bar-dip) | Assisted parallel-bar dip | assistance | [Review 43](expansion-evidence.md) |
| 90 | `weightedPronatedPullUp` · [/weighted-pronated-pull-up](http://127.0.0.1:5173/weighted-pronated-pull-up) | Weighted pronated pull-up | addedWeight | [Review 44](expansion-evidence.md) |
| 91 | `weightedParallelBarDip` · [/weighted-parallel-bar-dip](http://127.0.0.1:5173/weighted-parallel-bar-dip) | Weighted parallel-bar dip | addedWeight | [Review 45](expansion-evidence.md) |
| 92 | `seatedConcentrationCurl` · [/seated-concentration-curl](http://127.0.0.1:5173/seated-concentration-curl) | Seated dumbbell concentration curl | perDumbbell · arm | [Review 46](expansion-evidence.md) |
| 93 | `reverseEzBarCurl` · [/reverse-ez-bar-curl](http://127.0.0.1:5173/reverse-ez-bar-curl) | Reverse EZ-bar curl | totalBarbell | [Review 47](expansion-evidence.md) |
| 94 | `standingCableBicepsCurl` · [/standing-cable-biceps-curl](http://127.0.0.1:5173/standing-cable-biceps-curl) | Standing straight-bar cable curl | stack | [Review 48](expansion-evidence.md) |
| 95 | `seatedDumbbellWristCurl` · [/seated-dumbbell-wrist-curl](http://127.0.0.1:5173/seated-dumbbell-wrist-curl) | Seated dumbbell wrist curl | perDumbbell | [Review 49](expansion-evidence.md) |
| 96 | `seatedReverseDumbbellWristCurl` · [/seated-reverse-dumbbell-wrist-curl](http://127.0.0.1:5173/seated-reverse-dumbbell-wrist-curl) | Seated reverse dumbbell wrist curl | perDumbbell | [Review 50](expansion-evidence.md) |
| 97 | `dumbbellShrug` · [/dumbbell-shrug](http://127.0.0.1:5173/dumbbell-shrug) | Standing dumbbell shrug | perDumbbell | [Review 51](expansion-evidence.md) |
| 98 | `singleLegDumbbellRomanianDeadlift` · [/single-leg-dumbbell-romanian-deadlift](http://127.0.0.1:5173/single-leg-dumbbell-romanian-deadlift) | Single-leg dumbbell Romanian deadlift | perDumbbell · leg | [Review 52](expansion-evidence.md) |
| 99 | `singleLegSledPress` · [/single-leg-sled-press](http://127.0.0.1:5173/single-leg-sled-press) | Single-leg sled press | plates · leg | [Review 53](expansion-evidence.md) |
| 100 | `halfKneelingSingleArmCablePress` · [/half-kneeling-single-arm-cable-press](http://127.0.0.1:5173/half-kneeling-single-arm-cable-press) | Half-kneeling single-arm cable press | stack · arm | [Review 54](expansion-evidence.md) |

For entries 47–100, the load column uses exact manifest keys. `addedWeight` measures only the extra mass attached to the athlete. The [review queue](expansion-evidence.md) follows the same order.

All 100 await specialist review. Do not infer approval from the current preview flag. Historical single-arm sets lack a side field. Leave the side unknown.

## When to start testing programs

Use coverage fixtures instead of a total count. A minimal gym scenario should exercise horizontal and vertical pushes and pulls, knee- and hip-dominant lower-body work and a trunk option. Test a second scenario with different equipment. Report uncovered requests and reasons, including unavailable apparatus, missing review, unsupported measurement or absent animation. The first expansion still lacks many compatible replacements. Never treat a full row count as evidence of a complete plan.

