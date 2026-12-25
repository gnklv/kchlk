# Technical release review · KCHLK

Reviewed master at `9106e0f`, including independent architecture and storage reviews. **Keep the rollout to controlled testing.** Resolve R1–R3 before recommending the app as the only record of a workout. Treat R4 as a release risk for returning users. The previous [journey review](journey-retest.md) covers interaction design.

## Findings in recommended order

### R1 · High · A stale tab accepts work it cannot save

Reproduced in two Chrome tabs with BroadcastChannel disabled to simulate missed notifications. Both opened the same planned draft. Tab B saved 35 kg. Tab A submitted 40 kg and displayed the conflict warning, then still accepted 42 kg × 9 and a completed set. Its emergency export contained that set. Confirming “Load saved version” returned 35 kg. The revision check protected the winning draft. The extra work existed only in the stale tab.

[Workout controls](../src/training/Workout.vue#L496) remain editable and [the journal queue](../src/training/useJournal.ts#L124) accepts edits while a conflict prevents draining. [Reload](../src/training/useJournal.ts#L248) discards that queue after confirmation.

**Acceptance.** Freeze conflicting mutations at both UI and command boundaries. Preserve already typed values for recovery. Distinguish conflicts from transient write failures and normal pending writes. Repeat the two-tab test with delayed notifications and verify the winning draft, recovery export and focus after reload.

**R1 follow-up.** In an isolated two-tab Chrome retest with missed notifications, the conflict dialog blocked further input. Cancelling the reload kept the dialog open. The emergency export retained 40 kg before and after a simulated read failure. Retrying loaded 35 kg, restored focus to the active navigation button and allowed a fresh 37 kg edit to persist across a reload. Emergency import remains separate under R2.

### R2 · High · Recovery fails when local state is unavailable

- With IndexedDB opening forced to fail in an isolated tab, “Continue without saving” → “Download copy” produced a journal-only JSON file. Import into a healthy workspace rejected it. This is intentional in the [storage contract](journal-storage.md#import-and-recovery), but the download action does not explain the limitation. [Emergency download](../src/App.vue#L108), [full backup validation](../src/platform/storage/backup.ts#L84).
- Simulating an invalid stored draft revision on read produced the journal error and a disabled “From file” button. [Settings](../src/App.vue#L298) require a healthy workspace. [Preview](../src/BackupSettings.vue#L66) and [restore](../src/platform/storage/backup.ts#L184) also read the existing snapshot. A valid backup alone cannot recover this state through the app.

**Acceptance.** Identify exactly what each export contains. Support a validated recovery path for the in-memory journal without silently replacing the profile. When storage is writable but the old state is invalid, stage a validated full backup separately, preserve the original for recovery and require explicit confirmation. Test interrupted writes, malformed imports and rollback. When storage itself is unavailable, explain how to retain a portable copy.

**R2 follow-up.** An isolated Chrome test imported the actual conflict download offline and recovered 40 kg from the losing tab. A subsequent edit persisted and removed the undo action. Journal-only restore preserved the destination profile, locale and theme. Separate tests covered invalid journal and profile revisions, explicit cancellation, full recovery, rollback, a competing favorite change and an interrupted transaction. Repeat installation and Files selection on a physical phone.

### R3 · High · Startup failure leaves no usable recovery screen

Aborting the initial App JavaScript chunk in Chrome left an empty #app and an unhandled dynamic import error. [Startup](../src/main.ts#L19) has no error UI. Separately, the architecture review exercised the built [worker](../build/worker.js#L45) with mocked cache and network APIs in a Node VM. Rejected cache open or match prevented any network request. A missing old shell during deployment can also fail the old integrity check against new HTML. The latter cases were simulated.

**Acceptance.** Provide a small static failure state and explicit retry independent of Vue. Allow network recovery from cache read failure while retaining asset integrity checks. Handle incompatible releases without mixing chunks, clearing journal data or forcing a reload during a workout. Test a missing chunk, blocked cache, offline miss and interrupted upgrade.

**R3 follow-up.** The shell now includes a self-contained startup screen with a manual retry. The worker can serve the same screen without the shell. An isolated Chrome retest covered blocked entry and App modules, a slow import, an offline shell miss, incompatible release HTML and a failed worker installation. Recovery preserved the paused workout and completed set. See the [startup checks](offline-validation.md#startup-recovery). Physical standalone testing is still pending.

### R4 · High for large histories · Set entry slows down with journal size

In desktop Chrome, entering weight while History was hidden produced the following results. Synthetic histories contained five entries of four sets per session. Each row used eight alternating input events, 4 and 42, in the upcoming set. Times are medians from dispatch to the next animation frame. This small sample does not measure full input-to-display latency.

| Sessions |  Sets | Next frame | JS heap after GC | Chrome DOM node counter |
| -------: | ----: | ---------: | ---------------: | ----------------------: |
|        1 |    20 |      15 ms |            7 MiB |                   3,121 |
|      150 | 3,000 |      38 ms |           19 MiB |                  59,890 |
|      450 | 9,000 |      93 ms |           41 MiB |                 174,190 |

[App](../src/App.vue#L421) keeps history mounted with v-show. [HistoryLog](../src/training/HistoryLog.vue#L69) depends on the whole journal and renders every session. Root replacement during typing can invalidate this work. Separately, [repository reads](../src/platform/storage/indexedJournal.ts#L24) load and validate the entire history on focus and cross-tab updates. [Generation checks](../src/training/useJournal.ts#L58) discard late results after reading. The single-tab benchmark does not isolate the cost of cross-tab reads.

**Acceptance.** Separate draft and history dependencies, defer hidden history rendering, bound the mounted history list and reuse locale formatters. Preserve scroll, deep links to recorded sets and keyboard focus. Avoid redundant full reads on focus and coalesce overlapping requests. Repeat the same benchmark and test two tabs with a large journal.

**R4 follow-up.** The History screen mounts on first visit and keeps its last view while hidden. The main list and exercise history show ten sessions per page. Trends and records still use the entire history. The repository reuses unchanged data as described in [journal storage](journal-storage.md).

Paired local runs used the same synthetic input sequence described above on the previous build and the optimized build. The history tab had not yet been opened.

| Sessions | Median to next frame | JS heap after GC | Chrome DOM node counter |
| -------: | -------------------: | ---------------: | ----------------------: |
| 1 | 15 → 16 ms | 7 → 7 MiB | 3,129 → 2,633 |
| 150 | 36 → 15.5 ms | 19 → 7 MiB | 59,898 → 2,633 |
| 450 | 97 → 16 ms | 41 → 8 MiB | 174,198 → 2,633 |

In a separate 450-session run, the second tab read the session index once on startup. Eight focus events and a weight change from the first tab triggered no additional full reads. Editing a completed workout note triggered one additional read and the second tab showed the note. Following a personal record focused the exact set on page 45. Switching tabs inside the app preserved the page and scroll offset. These checks cover desktop Chrome with mobile emulation. Cold startup and validation of changed snapshots still scale with history size.

### R5 · Medium · Production verification covers only two published files

The [workflow](../.github/workflows/pages.yml#L66) compares deployed HTML and worker hashes. The local build checks all 79 assets, but a missing published lazy chunk would still prevent the worker from completing installation. This is a coverage gap. No live deployment failure was observed or tested.

**Acceptance.** Verify published resources against the built manifest and run an isolated browser smoke test through installation, offline navigation and backup restore. Fail the test on a missing lazy chunk. Keep the current release active if installation fails.

**R5 follow-up.** CI now gates upload on an [offline Chrome test](offline-validation.md#automated-pages-checks). After deployment the verifier checks the published worker against its build hash before reading the resource list. It verifies the site root and every listed file. Local tests covered a missing chunk, an HTML response with HTTP 200 in place of JavaScript and an unexpected worker version. The first hosted workflow run and physical device checks remain pending.

## Evidence and limits

Local Pages production builds under /kchlk/, Node 26.15.0, pnpm 11.25.0, isolated headless desktop Chrome 159.0.8154.113, 360 × 650 CSS pixels, touch emulation, synthetic data. No production data, live deployment or physical device was used.

- **Build passed.** pnpm run check passed 1,872 tests in 137 files, type checking, Pages build, worker syntax and offline verification. The 79 precached resources total 878,597 bytes, about 308,997 bytes compressed individually with local gzip. The worker adds 9,770 bytes uncompressed. These figures do not measure network transfer.
- **Offline and backup passed.** Recorded 20 kg × 8, paused during rest, reloaded offline, exported the full backup, resumed and partially finished. Restoring offline and exporting again yielded equal journals and profiles. A fresh offline tab received the shell from the worker and retained the pause. The restored tab opened on History. Switching to Workout exposed the paused session.
- **Upgrade passed.** Switched the same local origin from 76458ac to 9106e0f with a paused draft. Both worker caches held 79 entries while the new worker waited. After closing the old client, an offline tab received the exact new HTML, only the new cache remained and 20 kg × 8 was still present.
- **Animation risk.** Offline playback in the catalog, about 2.45 seconds per sample, confirmed SVG changes. Squat and bench press averaged 60 and 51 animation frame callbacks per second. With Chrome CPU throttled 4× they fell to 18 and 12, with p95 frame intervals of 67 and 100 ms. These are callback measurements, not GPU presentation rates or iPhone predictions. Profile both movements on target phones before changing renderers.
- **Short memory check.** After warm-up and ten bench press open/close cycles, the post-GC JS heap moved from 11,249 to 11,667 KiB. DOM nodes and listener counts stayed at 3,702 and 359. This cannot exclude long-session leaks.

## Before wider rollout

Automate the browser regressions above. Repeat the [device checklist](offline-validation.md#physical-device-checklist) in installed iPhone and Android PWAs, including app termination, screen lock, Files import, update and cold offline start. Verify VoiceOver and system text sizing. Specialist validation of training programs and technique remains a separate workstream in the [roadmap](roadmap.md).
