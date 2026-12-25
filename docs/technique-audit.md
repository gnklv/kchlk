# Exercise demonstration audit

This review covers the original 46 exercises. See the [variant review](variant-review.md) for the other 54. All 100 await independent specialist review. This is a software and visual inspection of the [exercise register](exercise-register.md). The numbers describe the illustration only.

## Findings

- **Incline sled leg press.** The previous color curve faded as the knee bent. The revised cue follows the knee distance to a rail-parallel line through the ankle. The hip cue stays constant. [Review and limitations](../src/exercises/library/inclineSledLegPress/review.md).
- **Reverse lunge.** Added gluteus medius to stabilizers. The shaded front leg identifies the recorded side. The rear leg also contributes. [Evidence and limits](../src/exercises/library/dumbbellReverseLunge/review.md).
- **Straight-arm pulldown.** The elbows retain a slight bend. The display assigns the triceps one role for elbow control. The [review](../src/exercises/library/straightArmCablePulldown/review.md) also records the long head’s role at the shoulder.
- **Arm logging.** The standing dumbbell curl demonstrates the right arm. Record the actual working arm for each set. [Existing results](journal-storage.md#single-arm-curl-compatibility) retain unknown sides.
- **View selection.** Use an oblique view to separate the hands during flyes and see lateral travel in hip abduction. A profile can hide that motion. Compare the raised crunch from above and in profile to separate abdominal shading from shoulder travel. A rear pull-up view alone cannot establish chin clearance.

## Method

Rendered both models in isolated Chrome at the endpoints and at half displacement, inspecting two presets for the intermediate pose. Holds use the same pose at both endpoints. Sampled 101 equally spaced progress values per model and exercise, including both ends. All 9,292 samples matched their declared contact targets to six decimal places in model units. Some targets are constructed by the motion solver itself. These checks cannot rule out mesh intersections or establish that a machine fits a real person.

The [direction tests](../src/exercises/domain/technique.test.ts) check first-phase displacement or a static hold for every ID. The [inspection tests](../src/exercises/domain/inspection.test.ts) check segment lengths and contacts. The [playback tests](../src/exercises/domain/movements.test.ts) cover return and path alignment. The range checks are regression bounds for this artwork. The fixed camera does not measure users.

## Review sheet

Rounded right-side model angles in degrees at progress 0 and 1. Straight segments read zero. Shoulder angles use the trunk axis and omit the plane of motion. A dash indicates that another landmark or a static pose is more informative. The final column lists what the human reviewer should inspect in the lab. Record any concern with model, view, phase and screenshot before changing approval status.

| Demonstration | Joint | Male | Female | Visual checkpoint |
| --- | --- | --- | --- | --- |
| [barbellBenchPress](../src/exercises/library/barbellBenchPress/manifest.ts) | Elbow | 2 → 123 | 2 → 115 | Bar, elbows and bench contact at the low point |
| [barbellSquat](../src/exercises/library/barbellSquat/manifest.ts) | Knee | 13 → 124 | 12 → 124 | Rack position and planted feet at depth |
| [latPulldown](../src/exercises/library/latPulldown/manifest.ts) | Elbow | 8 → 142 | 8 → 144 | Front of head clearance and slight torso change |
| [dumbbellLateralRaise](../src/exercises/library/dumbbellLateralRaise/manifest.ts) | Shoulder | 10 → 90 | 16 → 90 | Soft elbows and hand height at shoulder level |
| [conventionalBarbellDeadlift](../src/exercises/library/conventionalBarbellDeadlift/manifest.ts) | Hip | 138 → 3 | 139 → 2 | Floor start, bar clearance and hip lockout |
| [dumbbellBicepsCurl](../src/exercises/library/dumbbellBicepsCurl/manifest.ts) | Elbow | 8 → 126 | 8 → 126 | Right arm curls while the left remains still |
| [romanianBarbellDeadlift](../src/exercises/library/romanianBarbellDeadlift/manifest.ts) | Hip | 5 → 100 | 5 → 100 | Standing start and suspended reversal |
| [seatedCableRow](../src/exercises/library/seatedCableRow/manifest.ts) | Elbow | 11 → 112 | 11 → 115 | Handle reaches trunk with feet on plates |
| [barbellHipThrust](../src/exercises/library/barbellHipThrust/manifest.ts) | Hip | 82 → 12 | 82 → 10 | Bench edge supports upper back throughout |
| [seatedDumbbellShoulderPress](../src/exercises/library/seatedDumbbellShoulderPress/manifest.ts) | Elbow | 122 → 4 | 122 → 4 | Back support and dumbbell clearance overhead |
| [straightBarCablePushdown](../src/exercises/library/straightBarCablePushdown/manifest.ts) | Elbow | 102 → 6 | 102 → 6 | Upper arms stay close to trunk |
| [seatedMachineLegExtension](../src/exercises/library/seatedMachineLegExtension/manifest.ts) | Knee | 90 → 8 | 90 → 7 | Roller follows the lower shin |
| [lyingMachineLegCurl](../src/exercises/library/lyingMachineLegCurl/manifest.ts) | Knee | 8 → 105 | 7 → 105 | Pelvis stays on pad as heels rise |
| [standingMachineCalfRaise](../src/exercises/library/standingMachineCalfRaise/manifest.ts) | — | — | — | Heel rises around a supported forefoot |
| [inclineSledLegPress](../src/exercises/library/inclineSledLegPress/manifest.ts) | Knee | 16 → 89 | 17 → 89 | Platform travels with both soles |
| [floorCrunch](../src/exercises/library/floorCrunch/manifest.ts) | — | — | — | Shoulders rise while pelvis and feet stay down |
| [dumbbellBenchPress](../src/exercises/library/dumbbellBenchPress/manifest.ts) | Elbow | 2 → 120 | 2 → 120 | Separate dumbbell paths and bench support |
| [inclineBarbellBenchPress](../src/exercises/library/inclineBarbellBenchPress/manifest.ts) | Elbow | 2 → 136 | 2 → 128 | Bar clearance and contact on incline |
| [inclineDumbbellBenchPress](../src/exercises/library/inclineDumbbellBenchPress/manifest.ts) | Elbow | 2 → 120 | 2 → 120 | Symmetric dumbbell travel on incline |
| [chestSupportedDumbbellRow](../src/exercises/library/chestSupportedDumbbellRow/manifest.ts) | Elbow | 5 → 75 | 5 → 75 | Chest stays against inclined pad |
| [singleArmDumbbellRow](../src/exercises/library/singleArmDumbbellRow/manifest.ts) | Elbow | 5 → 103 | 5 → 103 | Supporting hand and knee remain on bench |
| [bentOverBarbellRow](../src/exercises/library/bentOverBarbellRow/manifest.ts) | Elbow | 8 → 121 | 8 → 117 | Bar approaches trunk without standing up |
| [pronatedPullUp](../src/exercises/library/pronatedPullUp/manifest.ts) | Elbow | 5 → 140 | 5 → 141 | Fixed overhead grip and chin clearance |
| [dumbbellGobletSquat](../src/exercises/library/dumbbellGobletSquat/manifest.ts) | Knee | 13 → 129 | 12 → 130 | Weight stays in front of chest |
| [dumbbellReverseLunge](../src/exercises/library/dumbbellReverseLunge/manifest.ts) | Knee | 9 → 96 | 10 → 96 | Right foot stays planted as left foot steps back |
| [dumbbellBulgarianSplitSquat](../src/exercises/library/dumbbellBulgarianSplitSquat/manifest.ts) | Knee | 20 → 95 | 20 → 95 | Rear shoe stays on elevated support |
| [seatedMachineLegCurl](../src/exercises/library/seatedMachineLegCurl/manifest.ts) | Knee | 8 → 105 | 7 → 105 | Thigh pad and roller stay aligned |
| [standingDumbbellHammerCurl](../src/exercises/library/standingDumbbellHammerCurl/manifest.ts) | Elbow | 8 → 124 | 8 → 124 | Neutral dumbbell orientation |
| [standingBarbellBicepsCurl](../src/exercises/library/standingBarbellBicepsCurl/manifest.ts) | Elbow | 14 → 134 | 14 → 134 | Shared bar stays level |
| [standingDumbbellShoulderPress](../src/exercises/library/standingDumbbellShoulderPress/manifest.ts) | Elbow | 122 → 4 | 122 → 4 | Head clearance and standing balance |
| [forearmPlank](../src/exercises/library/forearmPlank/manifest.ts) | — | — | — | Forearm and toe support with straight trunk |
| [flatDumbbellFly](../src/exercises/library/flatDumbbellFly/manifest.ts) | — | — | — | Hands converge with softly bent elbows |
| [seatedMachineChestFly](../src/exercises/library/seatedMachineChestFly/manifest.ts) | — | — | — | Handles converge while back stays supported |
| [assistedNeutralPullUp](../src/exercises/library/assistedNeutralPullUp/manifest.ts) | Elbow | 6 → 139 | 6 → 137 | Knees move with assistance pad |
| [straightArmCablePulldown](../src/exercises/library/straightArmCablePulldown/manifest.ts) | Shoulder | 133 → 16 | 133 → 16 | Bar travels to thighs with fixed elbow bend |
| [plateLoadedHackSquat](../src/exercises/library/plateLoadedHackSquat/manifest.ts) | Knee | 18 → 105 | 19 → 105 | Back follows carriage and feet stay fixed |
| [barbellGluteBridge](../src/exercises/library/barbellGluteBridge/manifest.ts) | Hip | 54 → 9 | 53 → 7 | Upper back stays on floor |
| [standingCableHipAbduction](../src/exercises/library/standingCableHipAbduction/manifest.ts) | — | — | — | Right ankle moves laterally with cuff |
| [dumbbellRomanianDeadlift](../src/exercises/library/dumbbellRomanianDeadlift/manifest.ts) | Hip | 5 → 100 | 5 → 100 | Both weights reverse before touching floor |
| [seatedPlateLoadedCalfRaise](../src/exercises/library/seatedPlateLoadedCalfRaise/manifest.ts) | — | — | — | Heel rises while thigh pad follows knees |
| [seatedMachineReverseFly](../src/exercises/library/seatedMachineReverseFly/manifest.ts) | — | — | — | Hands separate with chest supported |
| [singleArmCableLateralRaise](../src/exercises/library/singleArmCableLateralRaise/manifest.ts) | Shoulder | 17 → 90 | 17 → 90 | Cable clearance at the hip |
| [inclineDumbbellBicepsCurl](../src/exercises/library/inclineDumbbellBicepsCurl/manifest.ts) | Elbow | 8 → 128 | 8 → 124 | Arms hang below shoulders at start |
| [standingOverheadRopeExtension](../src/exercises/library/standingOverheadRopeExtension/manifest.ts) | Elbow | 108 → 8 | 109 → 8 | Elbows extend overhead with rope clear of head |
| [lyingEzBarTricepsExtension](../src/exercises/library/lyingEzBarTricepsExtension/manifest.ts) | Elbow | 7 → 107 | 4 → 107 | Bar lowers toward head with upper arms steady |
| [forearmSidePlank](../src/exercises/library/forearmSidePlank/manifest.ts) | — | — | — | Right elbow and outer shoe support the hold |
