# Offline release checks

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

## Physical device checklist

Use a dedicated test profile with synthetic data. Restore replaces local data. Keep the origin and path stable across releases. Record OS, browser, build IDs, installation mode and failures separately for iPhone and Android.

1. Install the [production build](../README.md#install-and-test-offline). Launch from the home screen and wait for **Ready offline** inside the installed app.
2. Complete a planned workout with at least two exercises. Record its week totals. Download a backup and confirm the file is accessible.
3. Enable airplane mode and disable Wi-Fi. Open a previously unseen exercise and play the animation. Repeat the older workout. Check the hints, enter a set and start rest. Lock the screen, reopen after the deadline and check elapsed time.
4. Force-close and reopen offline. Confirm the draft, side, values and hints. Try repeating again. The existing draft must be protected.
5. Reconnect and serve the next build. Keep a client open while the update downloads. Close all app windows and tabs after the update is ready. Relaunch offline. Check the draft and exercise animation again.
6. Finish only the first exercise. Check that history contains only completed sets and the original planned week is unchanged. Export again. Preview the first backup and cancel. Verify nothing changed. Restore each file in turn and compare history, draft and week totals after a cold launch.
7. Inspect Cache Storage after activation and a second launch. Record the active worker, waiting worker and cache sizes. Do not clear site data during the test.
