# Release UX review · 0738f1f

The [original audit](journey-audit.md) remains the baseline. All four high-priority paths worked in the uninterrupted Chrome run. An interrupted renewal can still lose the user's choices and offer an unchanged repeat. Address R1 before release.

## Scope

Local Pages build, isolated Chrome, generated profiles and workouts. Russian dark mode at 360 × 650 for setup, 320 × 568 for the editor, live session and renewal, 390 × 844 for the repeated cycle. English light mode at 320 × 568 for partial block results and eight-week renewal. Checked touch emulation, keyboard input, accessible names, focus, contrast samples and an offline reload. The block fixture used four cycles of two days each. A separate designer reviewed the implementation and captures.

No physical iPhone, system keyboard, VoiceOver, locked-screen behavior, real training outcomes or full accessibility certification. A synthetic window focus event and an actual cross-tab journal update are distinct tests. Headless tab activation alone did not emit blur or focus.

## Baseline retest

| Original items | Result |
| --- | --- |
| 01, 05 · Setup | Entered 9999 for pull-ups, collapsed the optional section and used Review answer. Focus reached the erroneous input. Corrected to 5. Clearing all gear disabled save, while Back and Next still worked. |
| 06–08 · Program discovery | Home opened the picker directly. Three days, 60 minutes and bodyweight led to a dumbbell alternative. Escape restored bodyweight and focus on the preview trigger. The editor opened with heading focus. See R1 and R2 for remaining gaps. |
| 09 · Editor | Four-week selection and save were visible together at 320 px. A three-day plan opened scheduling. Applied Monday, Wednesday and Friday starting the following week. |
| 03 · Early start | The dialog showed both dates and the consequence for Day 1. Escape cancelled the start. Explicit confirmation opened the workout. |
| 10 · Live workout | Weight, reps and check fit above mobile navigation. Enter moved through the fields. Pausing with rest in progress and reloading offline restored 00:09 elapsed and 01:52 rest. Resume stayed visible. |
| 02 · Partial finish | Completed one of six sets, entered feedback and copied the next set without checking it. The dialog identified one unmarked entry, explained closure and focused Continue. The saved summary showed 1/6, partial status and ten reps. |
| 04, 11–12 · Renewal | Day 2 goblet squat was correctly distinguished from Day 1. Jump and Space selected 2 → 3. After uninterrupted save, offline reload showed week 1/4. English results separated 6 complete, 1 partial and 1 skipped with 38 work sets. The eight-week choice opened scheduling. Plateau evidence was grouped. See R1 and R3. |
| Catalog | Toggling the final favorite twice preserved its position in both views. Muscle highlights and the Muscles tab had distinct names. Escape from bench press returned focus to its card. |

## Findings and follow-up checks

### R1 · High · Review choices reset during a journal refresh

1. Finish a block with a proposed set increase. Choose four weeks, jump to the recommendation and press Space.
2. In a second tab on the same origin favorite bench press. No program or workout edits are necessary.
3. The first tab loses the four-week selection and the checkbox. Create block disappears and Repeat unchanged becomes available. The same reset occurred on a synthetic window focus event. No saved journal loss was observed.
4. Separately, in the starter preview confirm all equipment. Dispatching a window focus event clears confirmation and disables Open in editor.

[Journal refresh](../src/training/useJournal.ts) replaces the snapshot. The [cycle review](../src/programs/presentation/NextCycle.vue) and [starter preview](../src/programs/presentation/StarterPrograms.vue) reset local state when computed objects change identity. Preserve still-valid choices across equivalent reads. Revalidate changed recommendations by stable day, slot and proposed dose. If a real change invalidates a choice, explain it and require review. Keep stale-revision protection. Test a changed favorite that actually changes a swap separately.

**R1 follow-up — passed in isolated Chrome.** After the fix, a synthetic focus event and a real favorite update in a second tab preserved the starter equipment confirmation and search text, the four-week choice and the Day 2 set increase. Saving and reloading offline showed week 1/4. In a separate run, changing the latest workout effort to 10/10 in the second tab invalidated the increase. The review retained four weeks, removed the increase and blocked saving until acknowledgement. Repeat with real app switching on iPhone.

### R2 · Medium · Focus disappears on nested transitions

Open Edit plan from Next block. Focus moved to BODY on entry and again on confirmed discard. Closing calendar through My program after scheduling and dismissing a saved workout summary also left focus on BODY. Move focus to the new heading and restore the invoking control on return. When it no longer exists, focus a visible destination heading. Test Tab immediately after each transition.

**R2 follow-up — passed in isolated Chrome.** Retested at 320 × 568 and 360 × 650 with a generated journal. Opening the nested editor focused its heading. Tab reached Back and confirmed discard restored Edit plan. Auto scheduling and manual date selection returned to their own triggers. Consecutive Escape presses went from the saved calendar to the cycle calendar button and then to My program. At 360 px, opening Day 2 and going back restored that exact date button. Starting a planned workout focused technique. Closing a new summary focused History and Tab reached the recovery map. Closing a reopened summary restored its entry's Summary button. Repeat with VoiceOver and a hardware keyboard on iPhone.

### R3 · Medium · Old results dominate after a repeat without dates

Repeat unchanged after a completed block, skip both days without assigning dates, then close My program. Home shows the old block with eight completed and zero skipped. Cycle results opens cycle 5 with two skipped and 0/11 sets. The undated-skip note explains the count but the main action sits inside the old results card. [Home](../src/programs/presentation/WorkoutHome.vue) infers a later cycle from dates. Track cycle boundaries independently when dates are missing. Keep the prior block accessible and identify the latest cycle explicitly. Never assign undated skips to an invented week.

**R3 follow-up — passed in isolated Chrome.** Repeated the two-day routine after four completed cycles and left both dates unset. After one skip the remaining workout stayed available. After both skips the home heading received focus and showed cycle 5 with zero complete, zero partial and two skipped. Cycle results agreed at 0/11 sets. The previous block retained eight completed sessions and 44 work sets. Verified an offline reload at 360 × 650 and legacy backup import without the creation date at 320 × 568.

### R4 · Medium · Small disclosure targets and text scaling

Some weekly load, time and additional exercise summaries in the starter preview measured 18 CSS px high. Editor disclosures measured 18–30 px. Increase the clickable row toward 44 px while keeping the label aligned. This is a touch usability target. At 390 px wide, doubling computed font sizes on the live screen produced 397 px body width and clipped the last navigation label. This synthetic stress test needs confirmation with system text sizing. Verify all three destinations remain readable and operable.

**R4 follow-up in Chrome.** At default text size, all six disclosures in the sampled 360 px starter preview measured 44 CSS px high. A tap 40 px below the weekly workload row’s top edge opened it. All visible disclosures in the 390 px editor measured at least 44 px. At 320 px with the root font doubled, the preview, editor, active workout, rest and pause fit the viewport. Both Russian and English navigation allowed switching through all three destinations. Doubling computed font sizes on the paused workout also kept the page at 390 and 320 px respectively. Repeat with system text sizing and VoiceOver on a physical iPhone.

### R5 · Low · Confirmation loses the block context

The save result prioritizes version and cycle. The selected duration and dates disappear just before scheduling. Show the period alongside the unscheduled state. Use one Russian voice across renewal and scheduling. Distinguish a cycle estimate from a calendar week when dates span several weeks.

**R5 follow-up in Chrome.** Created a six-week block spanning New Year. The saved period stayed visible through manual assignment, auto scheduling, calendar confirmation and reload. Assigning one date reduced the unscheduled count from three to two. Applying the remaining dates showed all three scheduled. Renewed a completed block for four weeks and assigned a date before its start. The calendar flagged the date without moving the block. The English no-block path showed no stale period. The cycle estimate and the illustrative seven-day workload now have separate labels.

## Visual hierarchy and contrast

The yellow action is easy to locate in the editor and on pause. The partial finish dialog emphasizes continuing and keeps partial save distinct. On the results card the separate counters make incomplete training visible. Preserve these priorities.

| Text and surface | Contrast |
| --- | ---: |
| Dark primary #fbfbfa on #232725 | 14.61:1 |
| Dark muted #b8bdb9 on #232725 | 7.94:1 |
| Light primary #121512 on #f0f1ef | 16.23:1 |
| Light muted #565b56 on #f0f1ef | 6.12:1 |
| Action #111413 on #f6f429 | 15.79:1 |

All five sampled opaque pairs exceed 4.5:1. Check disabled states, focus outlines and graphics separately. Repeat R1–R4 on an installed iPhone PWA with app switching, VoiceOver and a real keyboard before closing the mobile findings.
