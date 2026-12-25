# KCHLK

[Open KCHLK](https://gnklv.github.io/kchlk/) · [Roadmap](docs/roadmap.md) · [Release checks](docs/offline-validation.md)

KCHLK is a mobile-first strength training PWA built with Vue, TypeScript and Vite. It runs on the device. The catalog has 100 animated exercises and nine editable starter programs. Exercise demonstrations and program prescriptions still await independent specialist review.

## First workout

1. Open **Workout** and set up your profile, or choose **Browse exercises** to start without a profile. Choose a language and theme in **Settings**.
2. Choose **Find a program** for a two-, three- or four-day routine. Review the equipment and estimated time, open the editor and save. You can also **Build manually** or add individual exercises from the catalog.
3. Open an exercise to rotate the figure, switch models and inspect the highlighted muscles. For a moving exercise, scrub the repetition or toggle the path. Changing the illustration leaves the profile unchanged.
4. Start the workout. Check each completed set and review the summary before returning to **History**. Only checked sets enter history.

## Logging and progress

Enter total barbell weight including the bar, weight per dumbbell or the displayed machine setting. Use the indicated side for unilateral movements. Record holds in seconds and assisted movements using the counterweight. Open a workout entry to check technique without leaving the session.

Use **Exercise note** in the viewer or workout to keep a cue across gyms. For machines and cables, enter a label before the first set and open **Notes & setup**. Save the seat, backrest and other adjustments. Select a saved label next time to see them again. Clear the fields and save to remove a setup. **Workout note** is saved automatically for one session and can be edited in its summary.

Before checking a set, choose **Warm-up and plates** for a barbell or **Warm-up sets** for dumbbells, cable stacks and plate-loaded machines. Enter the working load in the same units as the exercise. Check the bar mass including collars and adjust **Plate pairs** to match your gym. Other equipment uses a configurable step. With **No gym**, calculator preferences stay on this device outside journal backups. For a named gym, edit defaults in the profile. Calculator overrides apply only while the calculator is open.

To create a **Superset**, add two different exercises to a workout, finish any warm-ups and choose a partner under the exercise. Remaining work sets are paired in order. Log the first set to move to its partner. Rest starts after the second set if more work remains. Unmatched sets keep normal timing. Unpairing preserves inputs and completed rounds.

For a **Drop set**, choose an unfinished weighted set and add a lower-weight stage after it. Check the original set first. Enter a positive weight below the previous stage and log the reps. You can add another stage or turn an unfinished drop into a regular set. The final stage uses the original set's rest. Both features exclude exercises logged by side.

Groups belong to this workout. Repeating it from History preserves complete pairs and drop stages. Creating a program instead keeps the base sets without links or extra drops. [Group behavior and limits](docs/methodology.md#supersets-and-drop-sets) explain how the log handles these results.

Open the exercise counter to jump between entries. Rest starts after a checked set if another set remains. Planned sets use their assigned rest. Other sets default to 90 seconds and can be configured or switched off for this workout. Adjust the countdown by 15 seconds or skip it. Pause freezes both clocks. Finishing opens a summary that you can reopen from History. For planned workouts, compare each exercise with its original targets. Completion counts checked work sets even outside the target range. Substitutions count toward completion. The muscle breakdown uses only marked sets performed with the original exercise. Extra work and warm-ups stay separate.

Use **Find a replacement** in the program editor or **Replace today** while training. Open **Available equipment** to exclude a busy station or enable gear for this choice only. Each option shows shared primary muscles, required equipment and how to log the load. Review retained targets in the editor. A live swap preserves checked sets and any active rest timer. It removes pending warm-ups and unfinished drop stages tied to planned sets. The remaining planned sets start with blank measurements. Where available, choose **Recalculate warm-up** and enter the new working load. See [exercise replacements](docs/program-engine.md#exercise-replacements).

Choose **History → Repeat workout** to preview a saved session, reorder exercises or leave some out. Archived, empty and incompatible entries are skipped. Start immediately or choose **Edit before starting**. The new free workout keeps set counts, warm-ups, sides and machine labels. Previous measurements appear as hints beside blank sets. Only results you check are saved. Repeating a planned session leaves its original schedule intact. If a draft already exists, resume it first.

History shows ten sessions per page. Records and trends use the entire journal. Selecting a personal record opens the page containing that set. Use the muscle map to inspect recorded work and estimated recovery windows.

## Programs

Use **Auto** to compare both starter editions with your preferences, equipment and history. Confirm the equipment for the chosen routine before editing. Save a program with no block or choose 4, 6 or 8 weeks. Schedule the days of the current cycle separately. Starting early asks for confirmation.

At the end of a cycle, review the suggested changes, edit the plan or repeat it. **Next block** appears when the block is complete. The [program engine](docs/program-engine.md) describes eligibility, recovery, progression, time limits and the distinction between temporary and lasting changes.

## Offline use and backups

Use a production build on localhost or HTTPS. Development mode leaves the service worker off. Open Settings and wait for **Ready offline** after the first online load. Install with the KCHLK button when available or follow the browser instructions for [iPhone](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios) or [Android](https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DAndroid). Check readiness inside the installed app too.

The journal, profile and programs live in IndexedDB. Clearing site data can erase them. Close all KCHLK tabs and standalone windows to let a waiting update activate.

In Settings, choose **Download** under **Backup**. Keep the unencrypted JSON private. To transfer between devices or origins, choose **From file**, compare the counts and confirm **Replace data**. Download the destination's current data first if you want to keep a copy. This replaces the local profile, journal, programs, draft and preferences. There is no cloud sync or merge. See the [restore contract](docs/journal-storage.md#full-backups).

**Emergency recovery.** A temporary session or a tab conflict can export `kchlk-journal.json`. Import it through **Settings → From file → Replace journal**. This replaces history, programs, the draft, favorites and catalog layout while preserving your current profile, measurements, language and theme. If the existing profile or journal fails validation, use a full backup and confirm recovery separately. Storage must be writable. Keep the original file.

**Undo last import** is available in Settings before the next successful journal or profile edit or another import. Undoing emergency recovery can bring back damaged data.

## Development

Use Node.js 24 and pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

### Push checks and deployment

After cloning, run `pnpm install --frozen-lockfile` and `pnpm hooks:install` once. The latter sets this clone's local Git hooks path to `.githooks`. The [pre-push hook](.githooks/pre-push) checks each distinct outgoing branch tip in a temporary directory using local dependencies. It skips deletions and tag-only updates. Local edits and the working directory's `dist/` stay untouched. Refresh dependencies when the lockfile changes.

Run `pnpm check` to check the working tree directly. It runs Vitest, Vue type checking, a Pages build and [offline artifact validation](build/verify-pages.mjs). The build must contain the expected project URLs, a valid service worker script and matching integrity hashes for all cached assets.

The [Pages workflow](.github/workflows/pages.yml) installs from the frozen lockfile on Node 24 and repeats the checks for pushes and pull requests targeting `master`. Only pushes to `master` and manual runs on `master` can publish. Set the Pages source to **GitHub Actions** in the repository settings. Before uploading the artifact, CI runs `pnpm test:offline` in Chrome. To reproduce locally, install Google Chrome and run `pnpm check` followed by `pnpm test:offline`. The [browser test](build/smoke-offline.mjs) uses an isolated local origin and synthetic data. The pre-push hook remains browser-independent.

After deployment a separate read-only job [checks the live worker](build/verify-release.mjs) against the SHA-256 recorded during the build. It uses that verified worker's manifest to check the root URL and every published resource, including lazy exercise modules. Requests run six at a time with retries for propagation delays. A failed pre-deployment check blocks publication. A failed live check reports the mismatch after publication without rolling back the release.

### Local preview

```sh
pnpm build
pnpm preview
```

For the Pages base path, run `pnpm build:pages` and `pnpm preview --mode pages`. Open `/kchlk/` on the preview origin.

### Tests and audits

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run the default Vitest suite |
| `pnpm typecheck` | Check Vue and TypeScript |
| `pnpm build` | Build for the origin root |
| `pnpm test:offline` | Exercise the existing Pages build in isolated Chrome |
| `pnpm --silent catalog:audit` | Export the directed exercise replacement matrix as CSV |
| `pnpm --silent programs:audit` | Export the profile and equipment selection matrix as JSON |
| `pnpm programs:replay` | Run the 100 opt-in exercise replays |
| `pnpm --silent programs:simulate` | Compare repeat and acceptance policies over 24 weeks |
| `pnpm --silent programs:population` | Rank 648 requests and replay exact matches over 26 weeks |
| `pnpm format` | Format the application sources |

## Developer guides

- [Design system](docs/design-system.md) and [component gallery](http://127.0.0.1:5173/design-system)
- [Exercise register](docs/exercise-register.md), [authoring guide](docs/exercise-library.md) and [review template](docs/exercise-brief.md)
- [Animation engine](docs/animation-engine.md), [body rendering](docs/body-rendering.md) and [camera lab](http://127.0.0.1:5173/lab)
- [Journal storage and recovery](docs/journal-storage.md)
- [Research methodology](docs/methodology.md), [progression evidence](docs/progression-evidence.md) and [starter review](docs/program-audit.md)
- [Recommendation simulations](docs/recommendation-audit.md) and [selection coverage](docs/auto-selection-audit.md)

The component gallery and camera lab require the development server.
