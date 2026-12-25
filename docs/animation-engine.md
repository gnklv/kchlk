# KCHLK exercise animation engine

All 100 exercises share the same 3D kinematics and flat SVG illustrations. The main screen and camera lab use a single movement registry.

## Core design

Each repetition has one timeline and one 3D pose at any instant. That pose can produce multiple 2D illustrations. TypeScript computes the coordinates of the joints and equipment. We calculate flexion angles, segment lengths, grip positions and support points in 3D before projection. SVG draws silhouettes, clothing, muscle contours and overlapping surfaces.

You can pause a repetition, switch from the side view to the front view or show both at once. The hand stays in the same position in space even when projection changes the apparent length of the forearm.

The lab supports azimuths from 0° to 180° and camera elevations from 0° to 25° (−50° to 90° for the bench press). Poses and joint constraints define the motion. The engine does not yet simulate forces, inertia or load.

## From time to image

```mermaid
flowchart LR
  A[Player or slider] --> B[Time within the repetition]
  B --> C[Phase and movement progress]
  C --> D[3D pose and equipment]
  D --> E[Projection for each selected view]
  E --> F[Layered 2D scene]
  F --> G[SVG illustration]
  F -.-> H[Canvas 2D for comparison if needed]
```

### 1. Player

Each demonstration has one player that tracks time, speed and playback state. The browser adapter calls `requestAnimationFrame`, passes in elapsed time and stops the loop when the component unmounts. Hiding the tab freezes the clock. Dragging the slider pauses playback.

Changing the view, character or layer visibility preserves the playback position. Slow motion changes the clock rate. Redrawing a paused frame requires no running timer.

### 2. Phases and range of motion

The engine distinguishes three quantities.

| Quantity | Meaning | Biceps curl example |
| --- | --- | --- |
| Repetition time | Slider position over the full cycle | 0 → 40 → 100% |
| Movement progress | Normalized travel from the starting pose to the opposite extreme and back | 0 → 1 → 0 |
| Model range of motion | Range of a specific pose parameter | Forearm rotation between its two extreme orientations |

In the demonstration, the curl takes 1.6 seconds with cosine easing and the return takes 2.4 seconds with cubic easing. At 20% and 70% of the cycle, the hand passes through the same point in opposite directions. It reaches the end of the curl at 40%. These timings are illustrative. We sample the path at evenly spaced progress values regardless of tempo.

A hold uses `holdTimeline` with zero playback duration and constant progress. The player skips clock startup, trajectory sampling and repetition controls. The inspector compares two samples for stillness. The user records hold duration independently.

The outward and return phases each define a duration and an easing function. The UI stores the Russian phase labels. Scrubbing to 100% displays the final frame. The player wraps to zero when playback resumes. Scrubbing and autoplay use the same calculation.

In a multi-joint movement, progress drives several coordinated functions. Each joint responds to the phase in its own way. Never present the percentage of a repetition as a joint angle, distance traveled or individual target.

### 3. Spatial pose

The world axes are fixed to the gym, using the character’s initial standing position as the reference. X points to the character’s right, Y up and Z forward. The axes stay fixed when the character lies down. We use model units for distances and radians for calculations involving angles. Projection applies the scale, drawing origin and vertical inversion.

[defineMovement](../src/exercises/domain/defineMovement.ts) defines the shared contract. The [library](../src/exercises/library/index.ts) pairs each manifest with a loader. The registry keys define the `ExerciseId` type. The following TypeScript code runs without Vue or a browser.

```ts
import { library } from "./library";
import { getFigureProportions } from "./domain/proportions";

const { default: movement } = await library.dumbbellLateralRaise.load();
const shape = getFigureProportions(false);
const path = movement.path(shape);
const sample = movement.repetition.sample(0.25);
const frame = movement.frame(sample, shape);
const rightElbow = frame.pose.raise.right.elbow;
```

- `repetition.sample(cycle)` converts elapsed time as a fraction of the cycle into progress and direction.
- `pose(progress, shape)` returns the exercise-specific pose. The `fullPose` function in [skeleton.ts](../src/exercises/domain/skeleton.ts) provides consistent access to both sides of the body and fills in the stationary segments for the curl.
- `frame(sample, shape)` computes the pose, path marker and any additional dynamics. The same position on the lifting and return phases has opposite directions of travel.
- `path(shape)` samples 51 evenly spaced progress values. The path and marker use the same `track` function. For dumbbells we track the grip center. For barbells and the cable attachment we track the right end.

The dumbbell axis is a unit vector along the handle. The handle center coincides with the grip point. The hand and dumbbell must move together, so avoid independent curves for them. The current illustration represents the hand and grip as a single point. A zero offset preserves this simplification during the initial migration.

The pose calculation is a pure function. Any frame can be sampled directly without playing earlier frames. Geometry is independent of Vue, SVG, browser timing and the user profile. Changing the character preserves the phase. When proportions change, recalculate the pose and equipment path together.

### 4. Projection and illustration

[exerciseViews.ts](../src/exercises/presentation/exerciseViews.ts) collects camera profiles, routes and lab settings. The first button sets the initial azimuth. Switching views preserves time and pose. The camera stays fixed throughout the repetition.

Two angles define the camera position. Azimuth runs from +Z toward +X. Elevation increases upward from the horizontal. View definitions use degrees, which we convert to radians for trigonometry. At 90° elevation, azimuth determines the orientation of the drawing in the screen plane. Projection remains orthographic.

Exercises that share camera settings preserve the selected view and manual adjustments when switching between them. A different profile loads the new exercise’s initial view. For the bench press, `benchCamera` converts the angles to the local coordinates of the supine figure.

Use four reference directions to check projections at arbitrary angles.

The table uses gym coordinates. Screen horizontal points right and vertical points down. Greater depth means a point is closer to the viewer. Project relative to the frame center first, then apply scale and translation.

| View (azimuth, elevation) | Horizontal | Vertical | Depth |
| --- | --- | --- | --- |
| Front (0°, 0°) | −X | −Y | Z |
| Side (90°, 0°) | Z | −Y | X |
| Rear (180°, 0°) | X | −Y | −Z |
| Overhead (180°, 90°) | X | −Z | Y |

**Why use an oblique view?** At 90° azimuth, two hands that differ only in X coincide on screen. At 70°, their projected separation is about 34% of the original distance, while the horizontal projection of motion along Z retains about 94% of its length. These values follow from |cos 70°| and sin 70° at zero elevation. Use a side view when the exact shape of the arc in the YZ plane matters. Compute numeric joint angle readouts from the original pose.

| Exercise | Initial azimuth | Additional view |
| --- | --- | --- |
| Biceps curl | 70° | 90° for range of motion |
| Squat | 70° | 0° for knee position |
| Incline barbell and dumbbell presses | 30° | 90° for backrest and 0° for hand spacing |
| Flat barbell and dumbbell presses | 135° | 0° overhead for grip and elbows |
| Romanian deadlift | 115° | 90° for the reversal below the knee |
| Conventional deadlift | 140° | 90° for bar travel |
| 45° leg press | 120° | 90° for travel and 35° for knee tracking |
| Floor crunch | 70° | 90° for the shoulder arc, elevated oblique for the abdominal wall |
| Lying leg curl | 115° | 90° for the roller and 145° for the posterior thigh |
| Standing calf raise | 135° | 90° for heel travel and 180° for the calf layers |
| Seated leg extension | 60° | 90° for lever travel and 35° for the quadriceps |
| Straight-bar cable pushdown | 120° | 90° for the elbow pivot and 165° for triceps layers |
| Seated dumbbell shoulder press | 15° | 90° for the backrest and 150° for triceps layers |
| Barbell hip thrust | 110° | 90° with plates hidden for the upper-back pivot and shin angle |
| Chest-supported dumbbell row | 125° | 90° for chest contact and 165° for symmetry |
| Single-arm dumbbell row | 100° | 45° for palm support and 145° for the working side |
| Bent-over barbell row | 125° | 90° for bar clearance and 165° for elbow travel |
| Pronated pull-up | 165° | 90° for clearance and 180° for the lats |
| Dumbbell goblet squat | 55° | 90° for trunk angle and 0° for the grip |
| Dumbbell reverse lunge | 100° | 90° for rear heel and knee travel and 0° for stance |
| Bulgarian split squat | 100° | 90° for the rear support and 0° for dumbbell clearance |
| Seated machine leg curl | 75° | 90° for alignment with the knee pivot |
| Standing hammer curl | 70° | 90° for wrist alignment and 0° for symmetry |
| Standing barbell curl | 55° | 90° for the bar path and 0° for grip width |
| Standing shoulder press | 15° | 90° for overhead alignment |
| Forearm plank | 80° | 90° for trunk alignment and 0° for forearm spacing |
| Flat dumbbell fly | 155° | 0° for the wide arc and 90° for elbow height |
| Seated machine chest fly | 35° | 90° for lever travel |
| Assisted pull-up | 145° | 90° for pad and counterweight direction |
| Straight-arm pulldown | 125° | 90° for the cable and elbow angle |
| Hack squat | 72° | 90° for sled travel |
| Floor glute bridge | 117° | 90° for hip alignment with plates hidden in the lab |
| Cable hip abduction | 150° | 0° for cuff travel and 90° for the hip layers |
| Dumbbell Romanian deadlift | 115° | 90° for the hinge and 0° for clearance |
| Seated calf raise | 125° | 90° for the heel arc and 155° for the soleus |
| Seated reverse fly | 145° | 180° for the posterior deltoids and middle trapezius |
| Cable lateral raise | 25° | 0° for the cross-body cable path |
| Overhead rope extension | 55° | 90° for cable travel and 0° for rope separation |
| Lying EZ-bar extension | 60° | 90° for the bar arc and 0° for grip spacing |
| Side plank | 75° | 90° for alignment and 180° for the supporting forearm |
| Incline dumbbell curl | 62° | 90° for upper arm position |
| Seated cable row | 125° | 90° for handle clearance and 180° for scapular motion |
| Lat pulldown | 165° | 90° for the cable and weight stack |
| Dumbbell lateral raise | 20° | 0° to compare elbow heights |

Compare the reference and candidate views at identical frames for both characters at phone screen size. Check the start, both extremes and any frames where contours cross. Include a view in the UI when it clarifies a specific detail. Prepare the silhouette and layers for each new angle. Rotating a flat SVG cannot reveal the hidden side of the body.

**Bench press.** The [bench press family](../src/exercises/families/benchPress.ts) uses a fixed bench frame with the head end toward world −Z. Only the torso and backrest incline. The camera and skeleton share the same conversion from bench coordinates. The overhead view shows grip, elbow position and bar travel along the bench. The side view shows bar height. If only Y changes, the bar stays in place overhead. In that case, hide the collapsed path and keep the elbow motion visible. Place the side view alongside it for comparison. In tests, change only Y and verify that overhead screen coordinates stay fixed, depth changes and the side view shows vertical displacement.

Set the bounds of each view using the full repetition so the scale stays constant. Before enabling a mathematically valid projection, check the silhouette, occlusion and visibility of the relevant cues.

Projection returns 2D points and depth, which determine the layers of the scene. Some angles may require custom contours and explicit occlusion rules. When the forearm points at the viewer, its projected length approaches zero. Show the hand and the end of the segment in that frame and avoid dividing by zero.

The curl uses a static silhouette with one moving arm. The squat requires separate feet, lower legs, thighs and torso. Introduce additional body segments as new movements require them.

### 5. Visual cues

**Path.** Choose a point to track for each exercise, such as the dumbbell center or the midpoint of the bar. Sample poses across the phases, project the same point consistently and connect its positions. Include phase boundaries. Recalculate the path when the movement, proportions or view changes. During playback, only the current position needs updating. Hide the line in views where the path collapses to a point.

**Muscles.** Each exercise variant has an agreed list of muscles and their roles. The illustrator defines the contours on the relevant segments and how they change between poses. Highlights stay attached to the body as the camera moves. Color indicates muscle involvement. Contour deformation is illustrative and cannot quantify the share of effort or determine a training load. See the [methodology](methodology.md) for the review process.

### 6. Choosing a renderer

The main screen and lab use SVG. The presentation layer isolates a function that converts the projection and display settings into frame data. These data include body segment positions and rotations, muscle contours, equipment, the path and the order of overlapping elements. Store coordinates in drawing units. Tests can inspect a frame without a browser. Vue objects, DOM nodes and the Canvas context stay outside this boundary.

| Option | Where to try it | Implementation costs |
| --- | --- | --- |
| [SVG](https://developer.mozilla.org/en-US/docs/Web/SVG) | A single demonstration, two synchronized views, tapping a muscle to select it | Individual elements are accessible through the DOM. Measure update costs when many contours change at once |
| [Canvas 2D](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) | Many figures moving at once, dense motion trails, frame sequences for export | Manage redraws, scale the buffer for pixel density and implement hit testing |

Keep buttons, labels, the slider and text descriptions in HTML with either renderer. In the catalog, show still frames first and play only the selected demonstration. For a Canvas comparison, [Path2D](https://developer.mozilla.org/en-US/docs/Web/API/Path2D/Path2D) can reuse some contours from SVG path data. Fills, masks, transforms and layer order require separate handling.

Frame data form the first boundary. A common graphics API and a second full renderer are outside the current scope. Consider overlaying Canvas on SVG only for an isolated effect, since the two coordinate systems and occlusion order would need to stay synchronized.

**When to revisit this choice.** Test one view, two views and rapid scrubbing in a production build on a physical phone. At 60 Hz the entire frame has a budget of about 16.7 ms. Check dropped frames and touch latency. Profile calculations, DOM updates and painting. If rendering takes most of the time, compare SVG and Canvas 2D using the same pose sequence, image size and pixel density. Visually compare the extreme and intermediate frames. We have no such measurements yet.

## Validation across 100 exercises

For the 54 additions, use the [per-exercise checks](expansion-evidence.md) and [rig tests](../src/exercises/library/expanded/motions.test.ts). Check contact stability separately from visual placement. A fixed anchor verifies drift relative to the first frame. This alone cannot detect clipping or prove the starting position is correct. The original checks follow below.

| Exercise | Motion input | What to verify | Views |
| --- | --- | --- | --- |
| `DumbbellBicepsCurl` | Forearm rotation about the elbow | Constant forearm length in 3D, grip aligned with the handle | Side, front |
| `BarbellSquat` | Coordinated lower leg, thigh and torso angles | Feet stay planted, bar stays in contact with the torso | Side, front |
| `DumbbellBenchPress` | Paired, converging grips | Forearms vertical at the bottom and inner plates separated at the top | Overhead, side |
| `InclineBarbellBenchPress` | Grip width fixed, upper chest target | Bar stays level on a 30° incline, feet stay planted | Side, oblique |
| `InclineDumbbellBenchPress` | Independent grips above an inclined torso | Symmetric descent, contact with backrest, no overlapping weights | Overhead, oblique |
| `BarbellBenchPress` | One 3D bar path and grip points | Both hands stay on the bar, shoulders stay on the bench, elbows move smoothly between poses | Side, overhead |
| `RomanianBarbellDeadlift` | Hip hinge from standing | Soft knees, plates stay off the floor, shaft clears both legs, no quadriceps overlay | Side, rear oblique |
| `ConventionalBarbellDeadlift` | Hip and knee motion with a fixed grip | Feet stay on the floor, plates lift off together, bar clears the knees | Side, oblique |
| `InclineSledLegPress` | Both hips and knees extend | A rigid footplate moves with both feet along parallel rails | Oblique, side |
| `FloorCrunch` | The rib cage turns relative to a fixed pelvis | Both feet remain planted and the shoulder follows an arc | Elevated oblique, side |
| `LyingMachineLegCurl` | Shins rotate around fixed knee pivots | Posterior rollers, grips and pelvis remain in contact | Elevated oblique, side |
| `StandingMachineCalfRaise` | Heels rise with nearly straight knees | Soles remain tangent to the step and the shoulder carriage travels vertically | Rear, side |
| `SeatedMachineLegExtension` | Both knees extend around a fixed axis | Rollers track the lower shins, hands hold the grips and feet clear the floor | Side, front oblique |
| `StraightBarCablePushdown` | Forearms rotate around fixed elbows | Both hands follow the straight bar, the bar clears the thighs and stack travel matches the cable | Side, rear oblique |
| `SeatedDumbbellShoulderPress` | Bilateral press in a forward-angled plane | Feet, seat and back stay fixed. Each handle stays perpendicular to its forearm. Inside plates clear the head. | Front, side, rear oblique |
| `BarbellHipThrust` | Thoracic pivot on a transverse bench | Feet remain planted, pad follows pelvis, shoulders and knees align at the top | Side, rear oblique |
| `ChestSupportedDumbbellRow` | Paired neutral grips | Fixed feet and chest pad, synchronized arm paths | Rear oblique, side |
| `SingleArmDumbbellRow` | Right arm pull | Left palm and knee stay supported, right foot stays planted | Side, oblique |
| `BentOverBarbellRow` | Fixed hinge with a bilateral pull | Bar clears both knees, fixed grip and torso angle | Rear oblique, side |
| `PronatedPullUp` | Shoulders rise beneath fixed grips | Hands remain on the bar, chin clears the bar and the feet travel with the pelvis | Side, rear |
| `DumbbellGobletSquat` | Shared squat stance with a front load | One upright dumbbell with both hands below its upper plate, fixed heels | Side, oblique |
| `DumbbellReverseLunge` | Left leg steps back before the lowest position | Right foot remains planted, rear toe lands, knee clears floor | Side, front |
| `DumbbellBulgarianSplitSquat` | Rear foot elevated | Fixed right foot and left instep on pad | Side, front |
| `SeatedMachineLegCurl` | Knee flexion with hips flexed | Fixed pivots, posterior roller and thigh restraint | Side, oblique |
| `StandingDumbbellHammerCurl` | Bilateral elbow flexion | Fixed elbows and rotating neutral grips | Front, side |
| `StandingBarbellBicepsCurl` | Shared straight bar | Fixed elbows and grip width | Front, side |
| `StandingDumbbellShoulderPress` | Standing overhead reach | Planted feet, synchronized weights | Front, side |
| `ForearmPlank` | Static hold | Fixed elbows, palms and toes | Side, head end |
| `FlatDumbbellFly` | Horizontal adduction | Fixed elbow bend and dumbbell clearance | Overhead, oblique |
| `SeatedMachineChestFly` | Paired levers | Hands stay on the grips | Front, side |
| `AssistedNeutralPullUp` | Counterbalanced ascent | Fixed grips and supported knees | Rear, side |
| `StraightArmCablePulldown` | Shoulder extension | Stable elbow bend and taut cable | Side, rear |
| `PlateLoadedHackSquat` | Guided squat | Feet stay on platform and shoulders follow pads | Side, front |
| `BarbellGluteBridge` | Floor hip extension | Fixed shoulder axis and planted feet | Side, oblique |
| `StandingCableHipAbduction` | Ankle cuff | Fixed stance foot and level pelvis | Rear, front |
| `DumbbellRomanianDeadlift` | Free weights beside the legs | Fixed stance and straight arms | Side, oblique |
| `SeatedPlateLoadedCalfRaise` | Loaded knee pad | Forefoot pivot and heel sweep | Side, rear |
| `SeatedMachineReverseFly` | Reverse levers | Chest support and stable elbow bend | Rear, side |
| `SingleArmCableLateralRaise` | Low pulley and handle | Cable crosses in front of the torso | Front, oblique |
| `InclineDumbbellBicepsCurl` | Supported elbow flexion | Upper arms stay fixed and plates clear seat | Side, front |
| `StandingOverheadRopeExtension` | Split rope | Fixed branch lengths and low pulley behind the body | Side, front |
| `LyingEzBarTricepsExtension` | Angled grips | Rigid bar follows forearms as elbows flex | Side, overhead |
| `ForearmSidePlank` | Static lateral support | Stacked feet and right forearm on mat | Front, head end |
| `SeatedCableRow` | Close neutral handle with a low pulley | Fixed pelvis, footplate contact, elbows behind the trunk at the finish, stack follows cable travel | Side, rear oblique |
| `LatPulldown` | Handle path relative to the pulley | Cable stays attached to the handle, grip stays fixed, supports remain visible | Side, rear |
| `DumbbellLateralRaise` | Shoulder and elbow motion on both sides | Both dumbbells follow the hands, left and right sides stay coordinated | Front, rear |

For the curl, set the angle and solve for the hand. For the bench press, position the bar, locate the hands, then solve for the elbows using segment lengths and the chosen plane of flexion. These are two ways to derive a pose. The engine shares geometry, timing and projection code. Each movement module owns its formulas.

## Code boundaries

The main screen and the lab share the modules in `src/exercises/`.

- [Lever rotation](../src/exercises/equipment/lever.ts) keeps the shin pads at fixed offsets from the knee axis. Inspection checks moving contacts alongside the fixed seat, backrest and grips.
- [Cable drive](../src/exercises/equipment/cable.ts) computes the change in free cable length for the two seated pulls and standing pushdown. The straight handle rotates around the elbow line while the cable attaches at the midpoint.
- [Seated cable pull](../src/exercises/families/seatedCablePull.ts) shares clavicle motion, arm reach, bilateral grips and cable attachment between the pulldown and row. Each variant controls its own shoulder trajectory, posture, leg support and handle path. Both use the same station renderer and tower projection.
- [Dumbbell geometry](../src/exercises/equipment/dumbbell.ts) places both plates about a grip and its unit handle axis. The standing raise and seated press share these attachments. The bench press and overhead press share upper-arm muscle projection, with separate orientation and colour cues.
- [Supported hip extension](../src/exercises/library/barbellHipThrust/motion.ts) anchors the upper back to a fixed edge. The leg solver uses the remaining sagittal thigh length after accounting for stance width. The hip thrust and both deadlifts share angle-driven lower-body deformation.
- [Barbell hinge](../src/exercises/families/barbellHinge.ts) shares stance, limb dimensions, grip, bar attachments and tracking. The conventional strategy solves the pelvis from the rising bar and shoulder. The Romanian strategy sets the trunk and leg angles and solves the hanging bar from arm reach. Both return the same pose shape for the skeleton, surface deformation, muscle projection and lab. The lab derives crossing order from the initial bar height relative to the knee.
- `domain` defines movement, phases, geometry and muscle dynamics. It has no browser or Vue dependencies.
- `presentation` controls playback and the camera. `useExerciseDemo` computes the pose and dynamics once per frame for all views.
- `illustration` builds body volumes, determines visible surfaces and projects them onto a plane. `ContourFigure.vue` draws outlines, clothing, muscles and the path in SVG.
- `src/lab/` contains development-only tools for checking camera angles, dynamics and proportions.
- The catalog, training plan and log link to demonstrations through a stable exercise variant ID. Replacing SVG preserves the exercise’s identity in the training history.

`buildSolids` computes volumes once per pose and equipment configuration. All panels share the resulting array without modifying it. Each camera maintains its own depth buffer. Toggling muscles or the path and changing zoom leave the volumes intact. Switching characters updates both geometry and the path. [scene.ts](../src/exercises/illustration/scene.ts) defines framing and layer projection rules.

## Camera lab

Open [the camera lab](http://127.0.0.1:5173/lab) while running the dev server, or open it from Settings. The lab is excluded from production builds.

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

## Adding an exercise

1. Document the variant and sources in the [methodology](methodology.md). Implement a pure pose function and define the repetition in `domain`.
2. Compose the pose, tracked point and optional dynamics with `defineMovement` in `library/<id>/motion.ts`. Specify how to obtain the full skeleton in `skeleton.ts`. Check contacts and the coordinate system in `inspection.ts`.
3. Add `library/<id>/manifest.ts` with localized labels, roles, discovery tags, load convention, views and lab settings. Register the permanent key, manifest and lazy import once in `library/index.ts`.
4. For a new pose shape, assemble the body and equipment in `illustration/model.ts`. Choose frame bounds and highlight layers in `scene.ts`. If the movement extends beyond the buffer, check the dimensions in `ContourFigure.vue`.
5. Add tests for exercise-specific constraints. The shared movement and skeleton tests iterate over the registry automatically. Check both characters in the lab and run `pnpm test` and `pnpm build`.

## Repetition checks for the dumbbell curl

- Tests cover the start, the opposite extreme, the return, phase boundaries, arbitrary seeking and speed changes without jumps.
- Across 101 evenly spaced frames, all coordinates are finite, segment lengths stay constant in 3D and the dumbbell center coincides with the grip.
- In both views, the drawn path passes within one drawing unit of the equipment center. This is the proposed visual tolerance.
- While paused, switching views and toggling layers preserves the pose. Two views share one timer.
- Manually compare both characters in both views at the start, midway through the lift, at the top and on the return. Check hand and elbow overlap separately in cases of strong foreshortening.
- Technical tests confirm that the illustration is internally consistent. A qualified specialist reviews anatomical accuracy and the applicability of the cues separately.

See the [body rendering and joint bending guidelines](body-rendering.md).
