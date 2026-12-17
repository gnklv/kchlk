# Forma

Forma is a mobile-first web app for strength training. It helps people see how an exercise moves, how far the equipment travels, and which muscles are involved.

## Current demo

The first working exercise is the standing dumbbell biceps curl. You can switch between oblique (70°), side and front views without losing your place, zoom in on the working arm, choose a male or female character, toggle the muscle highlight and dumbbell path, and scrub through a repetition. The percentage below the figure tracks the full repetition, including the return to the starting position.

The illustrations use simple, faceless silhouettes. The anatomy and movement paths are schematic and still need expert review.

## Roadmap

- Add the barbell squat, barbell bench press, lat pulldown, and dumbbell lateral raise.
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

The four panels start at 0°, 45°, 70°, and 90°. Select a figure to adjust its azimuth. Elevation affects all four views. Scrub through the repetition to compare the same pose, especially where the dumbbell overlaps the upper arm. Resetting the cameras preserves the current phase and character.

Select **Крупно** to inspect the arm in all four views. Toggle **Бицепс** to compare the highlight with the changing silhouette. **Весь рост** returns to the full figure without resetting playback.

The trajectory follows the dumbbell. The solid line runs from the lower limit to the current position. The dotted line completes the path. The demo takes 1.6 seconds to lift and 2.4 seconds to return at normal speed. All views share the same timing.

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
