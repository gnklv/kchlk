# Review of the 54 catalog additions

**All 54 entries await specialist review.** This desk review compares the [manifest](../src/exercises/library/expansion.ts) at `6d98379` with the [exercise reference queue](expansion-evidence.md) and selected studies. The table uses queue numbers 1–54, equivalent to catalog positions 47–100. Each ID occurs once. The queue contains the individual demonstration links. The studies below address selected classification questions. Only a subset of the demonstration sources was independently checked.

## Decisions for the planner

1. Preserve the intended movement and target. A family match identifies a candidate for review. Check direction, support, grip, range, working side, load convention and equipment before comparing candidates. Review each direction of a proposed substitution separately.
2. Keep performance history scoped to the exact exercise and comparable setup. Even a change between two machines using the same unit can change the resistance path. A [meta-analysis of 13 studies](https://pubmed.ncbi.nlm.nih.gov/37582807/) found that strength gains depended in part on the test modality. It supplies no conversion between machines, free weights or individual exercises.
3. Count both sides for time estimates when the manifest records a working side. Keep separate records for each side. Retain the per-dumbbell unit when both hands carry weights in a single-leg exercise.
4. A positive assistance value and a positive added weight have opposite meanings. Never infer a starting load from another mode. Bodyweight, added mass and assistance need separate progress histories.
5. Keep technique review, substitution approval and programming approval separate. Before enabling either automated use, record the reviewed version, reviewer, scope, exclusions, and tests. Until then support explicit manual selection. A completed manual session supplies no approval.

## Priority questions for specialist review

- **Unsupported rows, queue 2.** Check spinal extensor stabilization separately from the supported rows in 4 and 40. In a [comparison of three rows](https://pubmed.ncbi.nlm.nih.gov/19620925/) involving seven men, trunk demands varied by exercise. The study did not directly compare these three catalog machines and dumbbells. Avoid estimating lumbar load from the family alone.
- **Bench angle, 37–38 and 41.** A [five-angle study](https://pubmed.ncbi.nlm.nih.gov/33049982/) found changes in pectoral and anterior deltoid activity across inclinations. Preserve bench angle as a distinction. Extrapolation to a particular lever or Smith rail requires separate review.
- **Pulls and curls, 7–8 and 47.** The [pulldown width study](https://pubmed.ncbi.nlm.nih.gov/24662157/) compared pronated widths only. It cannot settle neutral versus supinated selection. In a [curl comparison](https://pubmed.ncbi.nlm.nih.gov/36976950/), ten bodybuilders showed greater ascending brachioradialis excitation with supination than pronation. Avoid claiming the reverse EZ curl preferentially recruits that muscle. The study did not measure brachialis or establish a hierarchy for the illustrated EZ bends.
- **Deadlifts, 22 and 52.** [Sumo and conventional deadlift data](https://pubmed.ncbi.nlm.nih.gov/11932579/) support distinguishing knee extensor involvement. A [single-limb study](https://pubmed.ncbi.nlm.nih.gov/19574661/) recorded gluteus medius activity in a single-limb deadlift. Check its stabilization role in the two-dumbbell illustration independently of bilateral hinges.
- **Core, 31–33.** The [lower-body poses](../src/exercises/library/expanded/lower.ts) rotate a rigid trunk for the kneeling crunch. Verify visible spinal flexion against the [cable crunch reference](https://www.strengthlog.com/cable-crunch/) and distinguish it from hip motion. The [hanging pose](../src/exercises/library/expanded/pulls.ts) moves the thighs and pitches the torso without an independent pelvic curl. The [knee raise reference](https://www.strengthlog.com/hanging-knee-raise/) addresses both hip flexors and abs. Confirm pelvic movement before assigning primary abdominal work or replacing trunk flexion.

These acute comparisons do not yield muscle contribution percentages, recovery times, growth predictions or individual training prescriptions.

## Classification and substitution checks

The last column describes proposed constraints for future review. It conveys no current eligibility.

| Queue | Exercise ID | Check before considering a replacement |
| --- | --- | --- |
| 1 | `pushUp` | Horizontal press with fixed hands. Preserve floor access and bodyweight logging. |
| 2 | `bentOverDumbbellRow` | Bilateral unsupported horizontal pull. Check sustained hinge capacity and load per dumbbell. |
| 3 | `seatedMachineChestPress` | Supported horizontal press. Require chest press station and stack identity. |
| 4 | `seatedMachineRow` | Supported horizontal pull. Verify chest pad contact and neutral handles. |
| 5 | `seatedMachineShoulderPress` | Seated vertical press on a stack. Distinguish the plate-loaded station in 42. |
| 6 | `standingBarbellOverheadPress` | Standing vertical press. Check rack access, trunk stabilization and strict knee position. |
| 7 | `neutralGripLatPulldown` | Vertical pull with neutral handle and thigh support. |
| 8 | `supinatedLatPulldown` | Vertical pull with straight bar and supinated grip. Verify grip preference independently of width. |
| 9 | `wideGripCableRow` | Horizontal pull with flared elbows. Check mid-back and rear deltoid intent against lat-focused rows. |
| 10 | `ropeCablePushdown` | Bilateral elbow extension with high pulley and rope. |
| 11 | `singleArmCablePushdown` | Single-handle elbow extension. Track working arm and budget both sides. |
| 12 | `seatedEzBarPreacherCurl` | Elbow flexion with supported upper arms. Verify EZ bar and preacher pad together. |
| 13 | `closeGripBarbellBenchPress` | Compound horizontal press with triceps emphasis. Preserve bench and rack requirements. |
| 14 | `dumbbellFloorPress` | Floor contact limits descent. Preserve range constraint and load per dumbbell. |
| 15 | `standingCableChestFly` | Horizontal adduction. Require two usable cables and clarify the stack value per side. |
| 16 | `seatedMachineHipAbduction` | Outward hip motion. Require lateral pads and abduction capability. |
| 17 | `seatedMachineHipAdduction` | Inward hip motion. Require medial pads and adduction capability. |
| 18 | `standingCableHipExtension` | Hip extension with low pulley and cuff. Track moving leg separately from support leg. |
| 19 | `barbellFrontSquat` | Squat with front rack. Review bar support and front-rack tolerance. |
| 20 | `dumbbellForwardLunge` | Moving lunge. Track front leg, direction of step and load per dumbbell. |
| 21 | `dumbbellStepUp` | Step-up with a box. Record leading leg and check box height. |
| 22 | `sumoBarbellDeadlift` | Floor pull with wide stance. Review knee and hip extension together. |
| 23 | `bodyweightHipExtension` | Supported hinge. Verify pad position and hip motion against spinal extension. |
| 24 | `cablePullThrough` | Bilateral hinge with rope and low pulley behind the lifter. |
| 25 | `chinUp` | Suspended vertical pull with supinated grip. Check unassisted capacity. |
| 26 | `neutralGripPullUp` | Suspended vertical pull requiring parallel handles. |
| 27 | `parallelBarDip` | Bodyweight dip on rails. Keep distinct from bench and overhead pressing. |
| 28 | `ropeFacePull` | Check shoulder rotation and scapular motion in addition to horizontal abduction. |
| 29 | `bentOverDumbbellReverseFly` | Horizontal abduction in an unsupported hinge. Review sustained trunk support. |
| 30 | `dumbbellFrontRaise` | Shoulder flexion. Preserve movement plane when comparing raises. |
| 31 | `reverseCrunch` | Check pelvic curl and shoulder support throughout the return. |
| 32 | `kneelingCableCrunch` | Verify trunk flexion, kneeling support, rope and high cable. |
| 33 | `hangingKneeRaise` | Hip flexion in suspension. Check grip demand and pelvic curl. |
| 34 | `standingDumbbellCalfRaise` | Standing bilateral plantar flexion. Verify balance and load per dumbbell. |
| 35 | `sledCalfPress` | Supported plantar flexion. Distinguish ankle travel from sled leg pressing. |
| 36 | `standingEzBarBicepsCurl` | Standing elbow flexion. Use EZ bar total mass and check bend orientation. |
| 37 | `smithBenchPress` | Guided horizontal press. Require Smith station, flat bench and plate convention. |
| 38 | `inclineSmithBenchPress` | Guided incline press. Require incline bench and check rail alignment. |
| 39 | `smithSquat` | Guided squat. Check rail path and stops. Verify the exact reference before approval. |
| 40 | `chestSupportedTBarRow` | Horizontal pull on a supported lever. Require the pad and correct station. |
| 41 | `plateLoadedInclineChestPress` | Incline lever press. Verify station and total plates across arms. |
| 42 | `plateLoadedShoulderPress` | Vertical lever press. Verify overhead path and plate convention. |
| 43 | `assistedParallelBarDip` | Knee-supported dip. More assistance reduces the effort required at a given setup. |
| 44 | `weightedPronatedPullUp` | Require pull-up bar and belt. Record added mass only. |
| 45 | `weightedParallelBarDip` | Require parallel bars and belt. Record added mass only. |
| 46 | `seatedConcentrationCurl` | Elbow flexion with thigh support. Track working arm and bench access. |
| 47 | `reverseEzBarCurl` | Pronated elbow flexion. Review the proposed ranking of elbow flexors. |
| 48 | `standingCableBicepsCurl` | Bilateral elbow flexion with low pulley and straight bar. |
| 49 | `seatedDumbbellWristCurl` | Supported wrist flexion. Check palm-up position and fixed elbows. |
| 50 | `seatedReverseDumbbellWristCurl` | Supported wrist extension. Preserve direction and palm-down orientation. |
| 51 | `dumbbellShrug` | Scapular elevation with straight elbows. Exclude rows from direct exchanges. |
| 52 | `singleLegDumbbellRomanianDeadlift` | Unilateral hinge. Track stance leg and balance demands with two weights. |
| 53 | `singleLegSledPress` | Track pressing leg and sled setup. Review unloaded limb clearance. |
| 54 | `halfKneelingSingleArmCablePress` | Track pressing arm and verify kneeling side, anti-rotation demand and handle height. |

The original links for items 39 and 54 were inaccessible during this review. Alternate descriptions are available in [PureGym's Smith squat section](https://www.puregym.com/blog/free-weights-beginners-guide/) and [Men’s Health Training Guide, page 57](https://subscribe.hearstmags.com/circulation/shared/data/14720_049460_MHBegGuide_DL.pdf#page=57). Physical execution, machine fit, timing and expert sign-off remain open for the whole queue.

The registry now distinguishes spinal extensor stabilization in the unsupported dumbbell row and gluteus medius stabilization in the single-leg hinge. These are provisional coaching labels. Neither adds set credit or transfers performance data.

## Reproducing the matrix

Run `pnpm --silent catalog:audit > replacement-matrix.csv` from the repository root. The export uses the same [decision function](../src/programs/domain/catalogPolicy.ts) as the picker and replacement command. It evaluates 100 sources against 100 targets, including the diagonal. The first failed check becomes the decision. At this revision, 60 original directions remain eligible and 242 involving additions await review. Equipment, recent pain flags, duplicates and the current session still filter the eligible pool at runtime. A shared load label grants no permission to carry a weight over.

Filter by `pending-review` to inspect primary muscle changes, working sides, units and target requirements. Check range, support, intent and available apparatus against the reference queue. Record decisions for each direction in `reviewedPairs` with both exercise revisions and the supporting review record. Both manifests need a reviewed status and current positive planning revisions. A changed revision invalidates the pair. New variants cannot exchange assistance, bodyweight and added weight across modes.

## First planning review queue

The 13 candidates below match existing slot families and logging conventions. These are provisional product decisions. Other variants remain available to manual programs. For example, the bilateral abduction station cannot fill a slot that records separate legs, and the sumo deadlift has no dedicated objective in the current templates.

| Slot | Review candidates |
| --- | --- |
| Squat | Front squat, Smith squat |
| Flat press | Seated machine chest press, flat Smith bench press |
| Row | Unsupported dumbbell row, seated machine row, supported T-bar row |
| Vertical pull | Neutral-grip and supinated pulldowns |
| Overhead press | Standing barbell, seated machine and plate-loaded shoulder presses |
| Lunge | Dumbbell forward lunge |

To enable an addition for the generator, confirm its slot in `reviewTargets`, review the manifest, and record the approved objective and unambiguous direct and indirect volume mapping at its current revision. The adapter, selection and acceptance paths all check admission. The test suite uses temporary fixtures for the approved case. Update the frozen baseline tests only alongside recorded approvals.

The [exercise variation review](https://pubmed.ncbi.nlm.nih.gov/35438660/) informs the decision to avoid automatic rotation. [Fitbod's workout editor](https://help.fitbod.me/hc/en-us/articles/360006335593-Editing-Workouts-in-Fitbod) is a product reference for user-initiated swaps and filtering. Neither source validates an individual pair.
