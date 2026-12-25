# Offline release checks

## Automated Pages checks

Run `pnpm check` and then `pnpm test:offline` with Google Chrome installed. The test serves the production artifact from a temporary loopback port under `/kchlk/`. Playwright uses a fresh browser context. No production data or existing browser profile is involved.

1. Verify the worker, root and all resources. Confirm that a missing movement chunk, a mismatched response body and an unexpected worker fail verification.
2. Wait for offline readiness, then offer a new worker while a movement module returns 404. The candidate must become redundant. The original worker must retain control.
3. Disable networking, close the tab and stop the server. Open the bench press directly in a new tab and require the worker to serve the navigation.
4. Start a workout, enter 42 kg, pause and reload. Export a backup, resume and confirm a second export contains 37 kg after editing the weight. Restore the first export through Settings and compare the journal, profile, language and theme.

This tests service worker installation and a fresh offline tab. Installation on a home screen, OS process eviction and mobile storage pressure require device testing.

## Local results

Both runs used Pages production builds under the same `/kchlk/` path per browser, upgrading from `c91c9ae` to `8e96d2b`. The fixture was a free workout with one completed dumbbell curl, 10 kg × 8, no pain, recorded before arm tracking existed.

| Check | iPhone 17 Pro simulator, iOS 26.5 Safari | Desktop Chrome, isolated profile |
| --- | --- | --- |
| Upgrade with a draft | New worker waited. After Safari restarted, the set retained its values and no side was inferred. | New worker waited. Reopening offline showed the legacy set. |
| Offline launch | Restarted Safari with the local server stopped. The repeated workout retained its previous result hint and zero completed sets. | Opened a fresh tab with browser networking disabled. The worker served the navigation. |
| Backup | Captured the exported JSON in memory, finished the workout, cancelled the import preview, then restored the draft. | Downloaded the old build's JSON and imported it offline on the new build after finishing the workout. |
| Cache cleanup | Before the fix, both release caches still contained 68 entries each after activation. | Only the current release cache remained. |

Safari actions used a same-origin test page outside the worker scope. With the application path unavailable, the squat animation rendered, repeat from history kept the previous result as a hint, and a second repeat could not overwrite the draft. The final cold launch used the application URL directly. Safari's Files picker and standalone installation remain untested.

## Cache cleanup retest

On the same simulator, the original upgrade left two caches again on a fresh origin. After installing the patched worker and restarting Safari, only the patched release remained. With another update waiting, an explicit offline status check returned ready and preserved both sets of 68 resources. Desktop Chrome retained one cache after activation and restored the previous release's backup offline.

The worker retries cleanup after a successful offline check. Only the active worker can remove previous release hashes for its own scope. During installation or while a worker waits, keep both releases. A cleanup failure must not change the readiness result.

## Startup recovery

The initial HTML carries a dependency-free Russian and English startup screen. An entry module load error or a failed mount reveals the retry action. A 12-second timer also reveals it on a slow start. A late successful mount removes the screen. Retry reloads only the current page on request. It does not clear storage or activate a waiting worker.

A controlling worker tries the network on cache misses and cache access errors, retaining the integrity requirement for the active release. If navigation fails or stalls for 12 seconds before the page arrives, the worker serves its embedded recovery HTML with status 503 and no-store. Asset requests never get this HTML as a substitute. A first visit with neither a reachable HTML document nor a controlling worker remains a browser-level network error.

Chrome checks used isolated local Pages builds and synthetic data.

1. Block the entry module and the App chunk separately on first load. Verify the retry action at 320 CSS px in both languages. Unblock the request, retry and confirm the profile screen opens.
2. Hold the App request for over 12 seconds, then release it. The app mounted without a second navigation.
3. Delete only the test worker's cached index, disable networking and reload. Retry online, verify the draft weight (37 kg) and reload offline again.
4. Stage a second release while a paused workout is open. Remove the old cached HTML after the new worker installs. The original worker rejected the newer HTML and served recovery. After closing the old client, a fresh offline tab loaded the new release with the 20 kg × 8 set and pause intact.
5. Change the staged release HTML after generating its integrity list. Installation failed and the original worker served the paused draft offline.

The worker unit tests simulate cache open, match and write failures, a stalled navigation and missing resources. Repeat the device checks below before relying on these results for installed mobile apps.

## Physical device checklist

Use a dedicated test profile with synthetic data. Restore replaces local data. Keep the origin and path stable across releases. Record OS, browser, build IDs, installation mode and failures separately for iPhone and Android.

1. Install the [production build](../README.md#install-and-test-offline). Launch from the home screen and wait for **Ready offline** inside the installed app.
2. Complete a planned workout with at least two exercises. Record its week totals. Download a backup and confirm the file is accessible.
3. Enable airplane mode and disable Wi-Fi. Open a previously unseen exercise and play the animation. Repeat the older workout. Check the hints, enter a set and start rest. Lock the screen, reopen after the deadline and check elapsed time.
4. Force-close and reopen offline. Confirm the draft, side, values and hints. Try repeating again. The existing draft must be protected.
5. Reconnect and serve the next build. Keep a client open while the update downloads. Close all app windows and tabs after the update is ready. Relaunch offline. Check the draft and exercise animation again.
6. Finish only the first exercise. Check that history contains only completed sets and the original planned week is unchanged. Export again. Preview the first backup and cancel. Verify nothing changed. Restore each file in turn and compare history, draft and week totals after a cold launch.
7. Inspect Cache Storage after activation and a second launch. Record the active worker, waiting worker and cache sizes. Do not clear site data during the test.
