# Forma

Forma is a mobile-first web app for strength training. It helps people see how an exercise moves, how far the equipment travels, and which muscles are involved.

## Current demo

Select the exercise title to switch between the high-bar back squat and standing dumbbell biceps curl. The demo opens on the squat with the male character selected. Drag horizontally across the figure or use the rotation slider to move from the front (0°) to the side (90°). The main squat view lifts the camera slightly near the front to keep the knees and hips visible. You can switch between oblique (70°), side and front views without losing your place, zoom in on the working area, choose a male or female character, toggle the muscle highlight and dumbbell path, and scrub through a repetition. The percentage below the figure tracks the full repetition, including the return to the starting position.

The illustrations use simple, faceless silhouettes. The anatomy and movement paths are schematic and still need expert review.

## Roadmap

- Add the barbell bench press, lat pulldown, and dumbbell lateral raise.
- Choose views for each exercise based on what they reveal, such as grip width, elbow position, or the path of the weight.
- Support installation as a progressive web app and offline use.
- Plan workouts and log sets. Adapt training loads to goals, experience, available equipment, and training history. Consider sex when assessing how research applies to an individual. Character selection only affects the illustration.

See the [development plan and acceptance criteria](docs/roadmap.md) and the [research plan, sources, and validation scenarios](docs/methodology.md). Both documents are in Russian.

## Development

Use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

### Camera lab

Open [the camera lab](http://127.0.0.1:5173/lab) while running the dev server, or follow the link in the demo header. The lab is excluded from production builds.

[Compare SVG silhouettes](http://127.0.0.1:5173/lab?compare) at 20° or select **Сравнить**. Both drawings follow the same pose and camera. The experimental 2.5D view uses a depth buffer to find visible regions, smooths their boundaries and draws flat SVG paths. Drag either figure to rotate both from 0° to 180°. Beyond 90°, the left panel shows the same 2.5D character without muscle highlights because the original SVG only covers front and side views.

[Inspect the biceps curl](http://127.0.0.1:5173/lab?biceps) at 45° with the trajectory hidden. The right panel shows the two biceps heads merging towards the elbow. Toggle **Бицепс** to check the silhouette and scrub the return phase to see the fibres lengthen. Colour is an illustration cue, not a measurement of muscle activation.

[Compare biceps dynamics](http://127.0.0.1:5173/lab?dynamics) at 70°. The left panel keeps the existing 2.5D curl. The right panel shortens the illustrative belly to 76% of its initial length and scales its thickness by the inverse square root of the length ratio. These are artistic assumptions for a constant-volume proxy. The visible arm also includes other tissues. Turn highlights off to compare the contours alone. Colour tracks the dumbbell's gravitational moment about the elbow relative to a horizontal forearm, ignoring inertia and the forearm's own weight. The four bookmarks pause playback at the bottom, both maximum-moment positions and the top.

[Compare squat dynamics](http://127.0.0.1:5173/lab?squat&dynamics) with the current 2.5D squat. On the right, knee and hip flexion drive the shape of the thighs and glutes. The illustrative length increases at full depth are 18% for the vasti, 5% for the rectus femoris and 20% for the glutes. Colour follows the barbell's gravitational moment about each joint, scaled to that joint's own peak over the repetition. The model excludes body weight and inertia. The percentages cannot measure muscle activation or compare forces between muscles. Toggle **Бёдра и ягодицы** to inspect the contours alone.

[Inspect the squat](http://127.0.0.1:5173/lab?squat) at 70°. The right panel projects the quadriceps across the shorts and exposed thigh. At 0°, switch between **Поверхность** and **Глубокий слой** to reveal the vastus intermedius beneath the rectus femoris. This is a schematic cutaway on the same surface. The near glute becomes visible as the camera turns to the side. At 180° both glutes are visible and the quadriceps are hidden. Compare the standing and bottom positions at 90°, or add `&woman` to open the female character. Both previews share the same surface projection and preserve the silhouette when highlights are toggled.

[Compare standing proportions](http://127.0.0.1:5173/lab?proportions) from the front through the side to the back (0–180°). The left figure keeps the original proportions. Adjust upper body, waist taper and lower body on the right. Each slider blends from the original (0%) to the athletic design (100%) and allows exaggeration up to 150%. The controls are artistic parameters. Joint heights stay fixed across variants. Each character retains independent settings until the page reloads.

For context on landmark heights, see [Table 2 of the elite flag football study](https://doi.org/10.3389/fnut.2025.1534453). Skeletal breadths and girths describe different measurements from the widths of a projected silhouette.

Choose **Проверка** to overlay the skeleton, joint angles and contact points. Use the frame controls to step through the repetition at 30 samples per second or select one of 12 previews from the active camera. Expand **Геометрия** to check segment lengths, grip and ankle positions, loop closure and numerical validity. These checks cover model coordinates. Review silhouettes and occlusion visually.

The four panels start at 0°, 45°, 70°, and 90°. Drag a figure horizontally to rotate its camera, or select it and adjust the azimuth slider. Elevation affects all four views. Scrub through the repetition to compare the same pose, especially where the dumbbell overlaps the upper arm. Resetting the cameras preserves the current phase and character.

Select **Крупно** to inspect the working area in all four views. Toggle **Бицепс** to compare the highlight with the changing silhouette. **Весь рост** returns to the full figure without resetting playback.

The trajectory follows the dumbbell or the near end of the bar. The solid line runs from the starting point to the current position. The dotted line completes the path. The curl takes 1.6 seconds to lift and 2.4 seconds to return. The squat uses a 2.4-second descent and a 1.8-second ascent. These timings are illustrative. All views share the same timing.

The main demo and lab use the same procedural SVG figure, camera projection and motion model. Camera adjustment controls are exclusive to the lab.

### Commands

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run the Vitest suite |
| `pnpm typecheck` | Check TypeScript and Vue components |
| `pnpm build` | Check types and build the app into `dist/` with Vite |
| `pnpm preview` | Serve the production build locally |
| `pnpm format` | Format the source files with Prettier |

Pose calculations live in `src/exercises/domain/` and run independently of Vue. The SVG artwork and rendering component live in `src/exercises/presentation/`. All views use the same point in the repetition.

See the [animation engine design and migration plan](docs/animation-engine.md) (in Russian).

### Exercise naming

Use the full English exercise name in code. Include the equipment when it distinguishes variants, such as `BarbellBenchPress` and `DumbbellBenchPress`.

- Use camelCase for modules and tests, as in `dumbbellBicepsCurl.ts` and `dumbbellBicepsCurl.test.ts`.
- Name pose functions `get<Exercise>Pose`, as in `getDumbbellBicepsCurlPose`.
- Use PascalCase and the `Figure` suffix for Vue components and their files, as in `DumbbellBicepsCurlFigure.vue`.
