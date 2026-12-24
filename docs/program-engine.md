# Training program engine

Workouts and versioned programs share [IndexedDB v4](journal-storage.md). The journal now compares completed work and offers optional load guidance. The [coverage audit](program-audit.md) supplies paper scenarios and the [methodology](methodology.md) describes the evidence needed for a rule. Automatic exercise selection remains subject to catalog review.

## Next cycle review

After all scheduled days are closed, the [cycle review](../src/programs/nextCycle.ts) compares the same program, day and slot across two consecutive cycles. The two recorded completions must fall on distinct local calendar dates. Two entries on one date remain visible but cannot trigger a rep increase, load check, rest change or volume reduction. The comparison does not search further back for a favorable result. Identical timestamps retain the invalid ordering warning. This product rule guards against split or duplicate logs. Crossing midnight alone does not demonstrate recovery. Skipped days, partial sessions, replacements, missing results, changed targets, inconsistent loads, unknown measurement conventions and missing or mismatched machine labels prevent suggestions. Each work set requires explicit pain-free feedback. Repetition work also requires a target reserve and recorded RIR. For external loads, compare a single positive weight across all sets. Bodyweight uses repetitions alone. Assisted work compares the same nonnegative counterweight on the same labeled station in the same gym. Holds use seconds without RIR. Both sides must qualify independently for a shared increase. Pain since the earlier session suspends suggestions for that exercise.

[Shared feedback rules](../src/training/feedback.ts) defer a higher minimum or a ceiling check when two comparable exposures both report readiness at or below 2/5, or both report exertion at or above 8/10. Missing answers and isolated low scores do not establish a repeated signal. A hold preserves the target and prevents an additional set or optional rotation in that review. It still allows supported rest changes and reductions on other slots. Pain, stale evidence and invalid comparisons retain precedence.

During an active planned exercise, a low current readiness score or a pending [muscle recovery window](../src/programs/domain/recovery.ts) also defers a progression hint and its load shortcut, including reuse after an accepted minimum increase. The recovery check uses the same logged daily work and muscle overlap as the scheduler, scoped to the current slot. It uses today's local date because the workout is in progress. Future cycle review has no fixed execution date. The saved program and schedule stay intact. These are conservative product heuristics pending field validation.

[Cycle selection](../src/programs/nextCycle.ts) estimates each complete day after combining the requested changes. It uses the same preparation, transitions, per-side attempts, timed holds, rest and final minute rounding as the editor. Spare time on another day cannot offset an overrun. An existing long custom day may stay the same length or become shorter. With no profile limit all selections remain available.

The preview preserves the requested changes. Applying a conflicting selection requires deselecting changes or explicitly choosing the fitting subset. This subset retains reductions and new minima, then tries complete rest increases in exercise order, additional sets and the optional variation. Each candidate is checked against the updated day. No partial rest increase or automatic reduction is introduced. The manual editor remains available for deliberate custom plans.

The [shared progression policy](../src/training/progression.ts) suspends load reuse and cycle changes after 28 local calendar days since the last exposure or between exposures. Future dates and non-increasing cycle timestamps also require reassessment. The cutoff is a provisional product heuristic pending field validation. History remains visible. Two new comparable sessions restore eligibility. Imported unilateral sets without a side remain in history and count toward neither side in recovery, scheduling, records or trends.

- At the top of a repetition range, require every set in both sessions to meet the planned reserve with positive RIR. Offer a manual review of the smallest external or added weight increase, a reduction in assistance, or a harder bodyweight variant. Zero assistance never triggers a further decrease. A change of exercise starts a separate history.
- Otherwise, if every set exceeded the minimum with at least the planned reserve and positive RIR, offer one more rep within the existing range. Preserve the previous load reference only for the exact suggested minimum or the unchanged prescription.
- For holds, suggest the smallest of the current minimum plus five seconds, the upper bound and the shortest hold across both sessions and sides. Only offer a higher minimum. If every hold already reaches the ceiling, review technique and keep the duration. The five-second cap is a provisional design choice. See [evidence and limitations](progression-evidence.md).
- For bilateral work, if the first set met the minimum and reserve but the last fell below the minimum at or below the target reserve in both cycles, offer 30 additional seconds of rest up to 180 seconds. Disabled rest stays disabled.
- Only when the existing decision is to keep the target and the latest comparable result for this scheduled slot is current, check the [optional set reduction](#history-and-feedback).

These are optional product heuristics. [Plotkin et al.](https://pubmed.ncbi.nlm.nih.gov/36199287/) studied repetition progression and [Willardson](https://pubmed.ncbi.nlm.nih.gov/17194236/) reviewed rest intervals. Neither establishes these exact thresholds. Compare suggestions with unchanged repeats in future usability and outcome reviews.

The user selects individual changes or opens the manual editor. Saving checks the active revision and cycle again and appends a child revision and its undated schedule in one journal transaction. Repeat unchanged reuses the existing revision. Existing results and dates stay linked to their source revisions. No loads are entered automatically.

## Auto starter alternatives

An exact match meets the selected frequency, equipment and time constraints and passes the existing pain, setup and capacity checks. When none exists, the picker looks first for a different frequency within budget using the current kit, then a single added equipment category at the requested frequency, then a longer plan. If none works, it can show a longer session paired with a frequency or equipment change, preferring existing equipment. A different frequency or equipment choice reruns the Auto menu with the same history, equipment exclusions, draft and favorites. The preview lists the required supports and flags excess minutes. Opening a preview changes only the current picker settings. The user must still confirm the routine. There is no guarantee of a match if other constraints remain.

## Optional exercise variation

[Variation selection](../src/programs/domain/variation.ts) proposes at most one change. The user must opt in. A new Auto starter needs two comparable results on distinct dates in the last 28 local days with matching loads, reps or duration and reserve, and explicit pain-free feedback. This is familiarity, not a diagnosis of stalled progress. Original and alternate menus stay fixed.

Next cycle review requires a keep decision and either four unchanged results for the slot or a finished block with comparable work inside it. Active blocks, deloads, missing or partial sessions, skips, stale results, pain and proposed volume reductions suppress rotation. A changed result preserves the movement for comparison.

- In **Next cycle**, follow the active program's parent revisions and exclude the two distinct preceding movements at this position. Track the day and slot IDs through reordering. When replacement creates a fresh ID, infer continuity only if the other slots on that day still align. Stop at ambiguous edits or a new program. Dose edits, deloads and renewals do not count as replacements.
- Keep a position changed in the current block through the next boundary. A renewed block can consider it again at its end. Without renewal, this protection expires one block length after the original end. With no block, only the previous-movement exclusion applies alongside the usual eligibility rules. When alternatives run out, keep the current movement. The manual editor can still restore an earlier exercise.
- Protect the first exercise each day, selected second compound movements, key barbell lifts, prescriptions capped at six reps, favorites and user pins. A protected ID stays protected throughout the week. Skip slots with manual muscle credits. A pin is optional revision data and clears on manual replacement.
- Keep the movement family, objective, primary muscle set, side convention and compatible load mode. Check equipment, supports, priority and pain flags. Exclude exercises already programmed or logged less than seven days ago.
- Prioritize unchanged runs, then favorite and familiar alternatives. Prefer an older last exposure within the lookback window. Ties follow the existing deterministic candidate order.
- Keep the set and rep prescription, reserve and rest. Give the accepted replacement its own slot and preserve prior results. Never translate weight or machine settings from the outgoing exercise.

[Kassiano et al.](https://pubmed.ncbi.nlm.nih.gov/35438660/) reviewed systematic exercise variation. The windows, ranking and one-change limit are provisional product rules. Use `pnpm programs:audit` for synthetic Auto histories and `pnpm programs:replay` for the paired 24-week simulations. The fourth-week fork checks acceptance separately so both original trajectories remain comparable.

## Training blocks

A [block](../src/programs/domain/trainingBlock.ts) spans 4, 6 or 8 consecutive seven-day periods beginning on the local save date. The last day counts. A cycle ends when all its scheduled days close. Block length never forces a deload, creates future occurrences or makes a recommendation more permissive. The home strip shows calendar time elapsed. The review counts completed and partial sessions separately, matching occurrence, revision, program and block, using the local completion day. Future sessions, free workouts and other programs do not count.

The current cycle stores its local creation date separately from workout dates. A repeat or advance starts a new cycle. Editing a revision preserves the cycle date. Once a cycle created after expiry closes, Home shows that cycle’s counts and keeps the previous block under a disclosure. For older journals without this field, a fully skipped, undated cycle numbered above one takes priority when the block has expired. This presentation fallback cannot establish when the skips happened.

The block summary includes skipped workouts only when their scheduled date falls within the period. Undated skips cannot be assigned to a week. The cycle report is separate and can span calendar weeks. When a block expires with workouts still scheduled, the home screen keeps the next workout available. Renewal is optional after the cycle closes. Its preview lists the selected dates, changes by day and exercise, total work sets and estimated time per cycle. The next cycle starts without assigned dates. Use automatic or manual scheduling after saving.

Starting a block creates a revision. Edits and advances preserve the original start and duration. Once a block ends, the user can choose another in the next review. Older revisions without a block remain valid. Repeating unchanged keeps the current version and ignores preview selections.

### Adaptive volume review

[Block adaptation](../src/programs/blockAdaptation.ts) runs at cycle review. Each seven-day row shows actual sessions, counted working sets and the mean of available pre-session readiness and post-session effort ratings. Partial sessions contribute to the descriptive totals. Each recorded side counts separately. Missing ratings have no numeric value. No new stored summary is needed.

An optional block change requires the same planned slot in three consecutive cycles completed in three consecutive weeks of this block. The latest session must be at most seven local days old. Match the exercise, measurement basis, gym, station, prescription and constant positive external weight. Require bilateral work, at least two sets, a positive target reserve, in-range repetitions, set-level RIR and explicit pain-free feedback, plus both workout ratings. Missing, unlinked, partial and deload exposures cannot supply this evidence. Free entries for the exercise interrupt the series. A different active block cannot inherit it.

- **Reduce by one set.** Final-set RIR must fall below the target in all three weeks. In at least two of those sessions, including the latest, require effort of 8/10 or higher or readiness of 2/5 or lower. The signal may alternate. This change can use the existing one-cycle deload and restoration path. The separate two-cycle rules still govern grouped reductions.
- **Add a third set.** Only consider regular trainees with a muscle-growth goal. Require readiness of at least 4/5 and effort at most 6/10 in all three exposures, every set above target reserve and no drop in total repetitions. Each week must cover all program days with completed sessions and both ratings, without high effort or low readiness. Skip manually credited movements. Check estimated session time and recovery spacing against the repeating weekly pattern. Prefer the user's focus. A missed target in the latest pair, a rest recommendation or a reduction prevents an increase.
- **Limit cumulative volume.** Count attempts across one planned cycle, including both sides separately. Follow parent revisions within the same program while the day IDs and exercise counts per day match. The earliest such revision supplies the baseline. Rotation, dose changes and renewal preserve it. Suggest at most one increase per block and stop additions at two net extra attempts above baseline. A deload restoration does not consume the block allowance. Manual edits remain possible.
- **Make room for rest.** Two comparable late declines still support a longer rest. After three consecutive comparable results within 28 days, check whether the increment alone would exceed the profile limit. If so, offer one explicit combined change per day, starting with later exercises. Remove one set from that exercise, keep at least two, and add up to 30 seconds of rest within the existing 180-second ceiling. Require the combined edit to fit. Check the full selection again before saving. This is a persistent plan change, separate from a one-cycle deload. A day below its original attempt count cannot lose another set this way. If no trade fits, direct the user to manual review. Pain, incomplete evidence and concurrent reductions take precedence.
- **Keep the plan.** Never force a change at a block boundary. At most one block adjustment is offered. It takes precedence over exercise rotation. Other eligible cycle recommendations remain separate. Accepting an adjustment creates a new revision with the same slot identity. Kilograms and past records remain unchanged. A different prescription needs new comparable results.

The [IUSCA position stand](https://journal.iusca.org/index.php/Journal/article/view/81) discusses gradual changes in volume. [Rest interval research](https://pubmed.ncbi.nlm.nih.gov/24149526/) motivates examining declines across sets. The two-attempt ceiling and the trade rule are conservative product choices. Neither is a validated individual training threshold.

[A review of resistance training regulation and monitoring](https://pubmed.ncbi.nlm.nih.gov/33312273/) and [Pelland et al. on volume dose response](https://pubmed.ncbi.nlm.nih.gov/41343037/) inform the review of performance, effort and weekly volume. [RP Hypertrophy](https://rpstrength.com/pages/hypertrophy-app) provides a product example of weekly adjustments from user feedback. The specific windows, rating thresholds and set changes are experimental choices. [Simulations](../src/programs/blockAdaptation.test.ts) cover all nine starters and 4-, 6- and 8-week blocks. Validate actual workload, recovery and comprehension in the gym.

**Possible plateau.** A hold decision may show a descriptive flag if the four most recent exposures belong to the same planned bilateral weighted slot across consecutive cycles. Require four distinct days within the latest 28 local days, matching dose, equipment setup and measurement basis, constant positive load and identical reps and RIR in each corresponding set. Each set must be in range and explicitly pain-free. Completed observations from other slots of the same program have independent histories. Unplanned entries, invalid observations, a changed reserve or another actionable suggestion suppress the flag. Pain is checked across the exercise history. It does not diagnose stalled adaptation or change targets.

**Deload.** Offer a group only if at least two distinct exercises qualify for the [set reduction](#history-and-feedback) on at least two dates in each of the two cycles. Comparable timed holds and bodyweight work with explicit pain-free feedback can remain unchanged. Bodyweight work also requires recorded reserve. Missing data, stale results, pain, incomplete days and incompatible equipment still block grouping. A deload version cannot trigger another grouped reduction. Selecting the group replaces other selections and removes one set only from qualifying slots. The user confirms the preview. The user can also select individual reductions. One cycle is the default for reductions alone. Update plan makes the changes persistent and allows other edits. The preview compares estimated minutes over the entire cycle. Only a matching one-set reduction with unchanged targets and exercises can receive a temporary marker. Its parent is the pre-deload plan. The next review can open that plan in the editor. Saving creates a new revision. Repeating unchanged keeps the lighter prescription. No weights are copied or automatically restored.

[Research context and field checks](methodology.md#training-blocks-and-repeated-results) describe the limits of these choices.

## Exercise replacements

The [replacement picker](../src/programs/domain/replacements.ts) offers manual choices for a single program slot or the remaining planned sets in a running workout. The exercise must share a movement family, side convention, timing mode and at least one primary muscle. Muscle roles are provisional catalog annotations. A match does not establish equivalent training effects or validated volume credits.

Exclude exercises already in the day or draft, exercises with active pain flags, unavailable gear and excluded stations. Start with profile gear. Equipment changes expire when the picker closes. Users must check actual station availability. If nothing qualifies, keep the original exercise. The editor also retains its unrestricted manual catalog.

The editor checks recovery after removing the original slot and previews any shorter spacing. The picker labels broader manual alternatives and prefers matches that preserve the automatic intent. Within those tiers, sort by shared primary muscle count, exact primary group match, profile focus, favorites, familiarity under the [history rules](#history-and-feedback), then matching load convention and stable catalog order. Show lost primary targets. Never infer a conversion between loads. The editor keeps set, rep, reserve and rest targets for review and clears the slot identity and manual muscle credits. A live replacement keeps the original prescription and links fresh attempts to the same slot. The original and replacement results remain separate.

The confirmation and the write use the same [replacement plan](../src/programs/domain/program.ts). Keep checked sets, including warm-ups and completed drop stages, and independently added work. Discard unchecked warm-ups and pending drop stages attached to planned work. Unlink only pairs whose counterpart was removed. The replacement receives fresh set IDs without copying machine labels or loads. A running timer stays linked to its completed set. The new entry gets focus, and navigation skips the original entry when it contains only completed sets.

For supported loads the athlete can open **Recalculate warm-up**, enter a working weight for the replacement and review the ramp with the current gym's equipment. No conversion between exercises is assumed. The new warm-ups are optional and do not consume planned attempts.

[Fitbod's workout editing flow](https://help.fitbod.me/hc/en-us/articles/360006335593-Editing-Workouts-in-Fitbod) informed the in-workout picker. A [systematic review of exercise variation](https://pubmed.ncbi.nlm.nih.gov/35438660/) provides context for deliberate variation. The ranking and pain lookback are product heuristics pending field review.

## History and feedback

The [preview policy](../src/programs/domain/personalization.ts) uses local history. Familiarity breaks ties after the existing profile and availability rules. Count distinct exercises with eligible work on at least two separate local dates in the last 28 days including today. Divide by the number of distinct exercises in the template. Warmups, pain, incomplete planned sessions, ambiguous results and unknown measurement conventions cannot establish familiarity. No rating is required for this count.

For starters, compare the two latest exercise results. For a cycle review, compare the same slot across consecutive cycles. Require two distinct days inside that same window, matching measurement conventions and a constant positive external weight throughout. Only bilateral exercises with at least two working sets qualify. Planned history must match the proposed sets, range, reserve and rest. Each workout must have the proposed set count, all reps in range, explicit absence of pain, recorded RIR on every set and final RIR below target.

Both workouts must also have effort of at least 8/10 or both must have readiness of at most 2/5. A single rating of each kind cannot qualify. Show the relevant ratings and dates. Offer one fewer set per qualifying slot, initially unchecked. Recalculate time after each choice. Store only the confirmed prescription through the existing editor or cycle version flow. Recomputing a preview never edits a saved plan.

## Physical capacity

**Profile → My abilities** stores optional comfortable repetitions per working set for pronated, neutral and supinated pull-ups, parallel-bar dips, floor push-ups and hanging knee raises. Forearm planks and side planks use seconds. Enter the shorter side for a shared hold. Each value is an integer from 0 to 3600, matching the editor bounds. Older profiles omit the field. Zero opts out of automatic selection. Clearing a field restores history-based selection. Equipment and pain filters still apply. Changes do not rewrite saved plans.

[Capacity checks](../src/programs/domain/capacity.ts) compare the proposed minimum with the exact movement. A positive profile answer takes priority for that movement. It cannot qualify a weighted version. Added weight requires its own evidence, and a lower declared unweighted capacity still blocks the harder variant. Neither sex, body mass, experience nor favorites establish capacity.

- Auto can use the latest two comparable logs on separate dates within 28 local days. Both must cover the prescribed number of sets, both sides where applicable, explicit absence of pain and the necessary rep reserve. Use the lowest recorded result across all attempts. A recent weak or incomplete log cannot be skipped to find a better one.
- Without evidence, demanding repetitions remain searchable for manual use. Planks retain the standard target unless excluded. A shorter comfortable or demonstrated hold lowers the starting minimum while preserving the upper bound.
- If compatible equipment is missing in a new mixed-equipment routine, try eligible pull-ups or a supported assisted station for vertical pulls and floor push-ups for flat presses. Preserve pinned lifts and equipment-specific menus. The weekly template selector consumes explicit answers only. A history ID alone supplies no performance data.
- The variation engine checks the retained prescription before offering a change. The manual editor warns when capacity is unknown or insufficient. The original and alternate menus remain available for manual editing.

See the [evidence review](progression-evidence.md) for limitations of self-reported reserve. [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) provides an example of using equipment, logged performance and user preferences in workout selection. The thresholds here are product heuristics pending gym trials.

## Manual starter programs

The preview counts days containing at least one movement in each of four groups. Presses and pulls include horizontal and vertical variants. Knee-dominant days include squats, lunges and leg presses. The last group counts hinges, supported hip extensions and leg curls. Counts are descriptive and independent of muscle volume, set counts and individual readiness. The [starter audit](program-audit.md#starter-template-checks) lists the nine profiles. A press-free template offers a separate preview only when a compatible template with a press fits the selected frequency, time budget, equipment and pain restrictions. No saved program changes on navigation.

The [nine starter routines](../src/programs/starterCatalog.ts) have two fixed editions each. Auto ranks both and keeps one result per routine. It can replace unavailable or unfamiliar movements with an available exact primary muscle match, requiring a familiar or favorite alternative when the original is available. It preserves the main barbell squat and bench in the strength templates. A pain flag blocks the affected version.

The [selection policy](../src/programs/domain/selectionPolicy.ts) shares objective and logging checks between the registry search, generated-week acceptance and automatic replacements. Preserve the requested bench angle, Romanian hinge and working side. The typed weekly templates retain their exact set constraints. Starter menus retain their named equipment and pinned lifts. Manual replacements may broaden intent within the structural compatibility rules.

[Weekly ranking](../src/programs/domain/rankWeek.ts) reserves the first suggestion on successive days and recomputes the forecast after an explicit choice or a set reduction. Eligible suggestions stay within the original time budget, avoid existing exercises, respect the routine's equipment and check recovery on both sides of the proposed day. Demanding bodyweight lifts and added-weight variants without sufficient [capacity evidence](#physical-capacity) require a manual pick. Search and Show all retain compatible choices outside these suggestions. An exercise is never added without selection.

The original foundation, glute and bench routines reproduce the three [audit weeks](program-audit.md) under their respective settings. Other routines cover shorter sessions, dumbbells, a barbell or a combination of machines and cables. A user confirms the exact setup before opening the regular editor. Saving uses the same versioned manual path as a custom routine. No automatic selection approvals or reviewed volume credits are created. Specialist review remains pending.

The [ranking and target rules](../src/programs/starterPrograms.ts) use the selected frequency, equipment categories, explicit equipment exclusions, session budget, focus and goal. Profile changes made in the picker last only while it is open. The supported range is two to four days. A profile outside this range opens the nearest supported tab with a notice. Unresolved missing gear and active pain flags exclude entire routines. This lookback is a product precaution and cannot establish readiness. A time overrun stays visible. The editor uses the same setup, transition, rest and side timing assumptions as the preview.

| Setting | Editable defaults |
| --- | --- |
| Returning | One working set, four reps in reserve for repetition targets. |
| Beginner | Two working sets, three reps in reserve. |
| Regular | Two sets with a third on selected lead lifts for muscle or strength goals. Main movements use two reps in reserve, accessories use three. |
| Strength | Regular lifters get 4–6 reps on barbell bench press and squat. Other compound lifts use 6–10. Rest is 180 seconds. Returning lifters keep the introductory 8–12 range and 120 seconds. |
| Muscle | Compound lifts use 8–12 reps and 120 seconds of rest. |
| Maintenance | Up to two sets, 90 seconds of rest and at least three reps in reserve. |

Selected accessories use 10–15 reps. Holds use 15–25 or 20–30 seconds without a reserve target. Starting weights remain blank. Sex and body measurements do not scale the targets. These defaults are editable design choices. The [ACSM review](https://acsm.org/resistance-training-guidelines-update-2026/) and [Currier et al.](https://pubmed.ncbi.nlm.nih.gov/37414459/) inform the distinction between strength practice and multiple-set training for muscle growth. Neither validates these exact routines or individual targets.

## Estimated weekly workload

The [workload estimator](../src/programs/domain/weeklyLoad.ts) counts paired sets once per side. Primary and assisting roles default to direct and indirect exposure respectively. Explicit editor credits take precedence. Stabilizers are excluded. The editor retains a separate record of manual credits. An estimated contribution never becomes a saved credit. Ranking breaks ties using the highest exposure among the target muscles, counting indirect work at half weight as a heuristic inspired by [Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/). The interface shows the two raw counts separately.

Before calendar dates exist, the preview assumes a repeating week starting today with days 1/4, 1/3/5 or 1/2/4/5 for two, three or four sessions. Other frequencies use evenly spaced offsets rounded down. It checks the preceding two local dates and today, both neighboring workouts and the wrap into the next cycle. The [calendar recovery policy](../src/programs/domain/recovery.ts) uses primary muscles and any assistants explicitly marked direct. It allows one intervening day, or two after eight sets or three sets at RIR 0–1. This is a scheduling assumption. The calendar evaluates actual dates separately. No dates are assigned by the preview.

## Running the weekly preview

The [application entry point](../src/programs/previewTrainingProgram.ts) accepts training preferences, an explicit inventory and optional exclusions, unplayable IDs and previously validated comparable exercise IDs. It always projects the live registry. A selected profile category leaves availability unknown until confirmed. A deselected category excludes its equipment. No history is queried, no animation is loaded and no state is written.

The [templates](../src/programs/domain/templates.ts) support three explicit preference combinations. The times below use the audit assumptions and test inventories. The domain accepts a positive whole-minute budget. Other profiles return `unsupported-schedule`. Starting loads remain unset.

| Template | Preferences | Estimated minutes by day | Direct working sets per side |
| --- | --- | --- | --- |
| A | Beginner, muscle, balanced, 2 days | 42 / 36 | No hard muscle target |
| B | Regular, muscle, glutes, 3 days | 39 / 42 / 45 | Gluteus maximus 5 / 0 / 5 |
| C | Regular, strength, chest, 4 days | 45 / 37 / 45 / 45 | Pectoralis major 3 / 0 / 3 / 0 |

These are versioned scenario targets. C pins both barbell bench and squat sessions. Other preferences, such as a barbell Romanian deadlift, allow substitution. The templates order sessions without assigning calendar dates.

The weekly-v6 selector projects all registered IDs. Pending revision-one entries may fill matching draft objectives subject to side, measurement and equipment checks. Formal approval requires specialist review and explicit approval of the exact objective at its current positive planning revision. Bump the revision on material changes. The live catalog has no such approvals. The [tests](../src/programs/previewTrainingProgram.test.ts) supply synthetic candidates directly to the [pure selector](../src/programs/domain/preview.ts). Run `pnpm exec vitest run src/programs` to exercise the ready, needs-input and blocked paths.

The [weekly search](../src/programs/domain/search.ts) tries confirmed equipment first, then considers unknown capabilities. Both passes share a budget of 10,000 candidate attempts. The most constrained slots are assigned first. Ranking prefers fewer unknowns, no recovery overlap in the partial week, comparable history, the template preference, fewer setup changes and lower prior exposure. Callers can pass recent recovery offsets. This is a bounded search, so the first feasible week may still contain conflicts. Stable IDs break ties. The first feasible solution wins. Results retain the template order.

Each branch reserves the minimum remaining time and checks the maximum possible direct credit for each day. The search backtracks when an assignment prevents completing the week. Only a feasible week can trigger a question, once per capability. Exhaustion returns `search-limit`. A proven conflict with the required daily distribution returns `weekly-volume`. See [localized reasons](../src/programs/presentation/reasons.ts) and [weekly tests](../src/programs/weeklyPrograms.test.ts).

[Volume accounting](../src/programs/domain/volume.ts) uses explicit `planning.approval.volume` mappings for approved revisions. Draft estimates count flat presses toward the chest target and squats, lunges, Romanian hinges and supported hip extensions toward the glute target. These product assumptions are provisional and do not grant reviewed credits in the editor. Direct and indirect counts stay separate at both day and week level. Two sets on each leg take four attempts but contribute two sets per leg. Missing, empty or overlapping mappings appear in `unmeasuredSlots` and receive no credit. Reported totals cover measured slots only. No credit is inferred from illustrated roles.

## Weekly results

The [cycle calendar](../src/programs/domain/calendar.ts) stores an optional civil date and device time zone on each occurrence. Multiple workouts may share a date. Moving or clearing a date is allowed only while scheduled. Revisions retain dates for unstarted days with the same day ID in the same cycle. Repeating creates undated occurrences. Reports compare the plan with the saved session’s finish date in the planned zone, falling back to device time when unavailable. Dates never change cycle membership or trigger an automatic skip.

The [weekly report](../src/programs/weekReport.ts) groups occurrences by program ID and cycle number. A cycle can cross calendar weeks and revisions. Each occurrence resolves its original version and day. Superseded schedules are excluded. Skipped days remain in the plan. An unfinished workout contributes only its targets until saved.

The [session comparison](../src/programs/sessionReport.ts) counts checked planned work, including substitutions. Extra sets, warm-ups and unrelated sessions cannot fill a missing planned set. Range accuracy uses completed attempts with a repetition or duration target. The time estimate sums the displayed daily estimates. Recorded time excludes pauses and flags missing durations. Muscle totals keep sides and credit types separate and use the marks on the original exercise only.

### Automatic scheduling

The [scheduler](../src/programs/domain/autoSchedule.ts) walks unstarted workouts in program order, choosing the earliest selected weekday that fits. It uses device-local calendar days starting today or next Monday. A date can host at most one automatic assignment. Earlier manual assignments stay fixed by default, even outside the selected weekdays. If a fixed date leaves too little room, the user can change availability or explicitly replan all pending dates. Existing conflicts between fixed dates are left alone. There is no automatic rollover into a new cycle.

The [recovery policy](../src/programs/domain/recovery.ts) combines primary muscles from exercise manifests and muscles marked as direct. The planner normally leaves one intervening calendar day. It leaves two after **at least 8 working sets for the same muscle in one day or at least 3 sets at 0–1 reps in reserve (RIR)**. These are experimental scheduling thresholds. Meeting both criteria adds only one extra day. The earlier workout determines the gap, including when checking an upcoming fixed workout.

Volume is the daily working set count per muscle and side. Effort is proximity to failure. Kilograms alone cannot establish relative intensity across exercises and machines. The planner uses target RIR for upcoming slots and only recorded RIR for completed work. Unrated sets and timed holds contribute to volume only. The calculation combines local same-day sessions, excludes warm-ups, counts replacements by their actual exercise and applies manual direct credits only to matching original sets. It uses the side requiring the longer gap, breaking ties by volume and then near-failure sets. Overdue plans do not count as completed work.

The summary shows the earliest date allowed by logged load alone. Available weekdays and other workouts can push a proposal later. Applying a schedule is always explicit. [A review of microcycle design](https://pubmed.ncbi.nlm.nih.gov/38689583/) and [a study of proximity to failure](https://pubmed.ncbi.nlm.nih.gov/36752989/) support considering volume and effort. Neither establishes these cutoffs or predicts individual readiness.

This conservative spacing preference follows [Mayo Clinic guidance](https://www.mayoclinic.org/healthy-lifestyle/fitness/basics/strength-training/hlv-20049447). Individual responses vary. A [small trial in recreationally active men](https://pubmed.ncbi.nlm.nih.gov/29967584/) found similar improvements with consecutive and spaced training days. One intervening calendar day cannot guarantee recovery.

Workout home and the cycle calendar compare scheduled dates against actual work today and over the previous two local days. Undated and overdue workouts are evaluated for today. Only overlapping targets trigger a notice. A single move runs the same spacing and ordering checks with all other dates fixed. It ignores undated siblings. The earliest date based on logged work can precede the first open date. No notice blocks starting or automatically writes a date.

New automatic dates carry a sorted list of selected weekdays (Monday is zero). The list travels with the occurrence through backups, revisions and suggested moves. A manual date assignment replaces it. Older or manual dates with no selection allow all weekdays. The calendar offers full replanning when a single move cannot fit.

The command recomputes the proposed dates, checks occurrence IDs and previous dates against the preview, then submits all assignments in a single journal transaction. A running program workout blocks automatic scheduling. Manual calendar editing remains available.

### Muscle map

The [map](../src/programs/domain/recoveryMap.ts) uses the same daily work, effort thresholds and local calendar arithmetic as the scheduler. It shows recorded work and the remaining estimated interval on each side independently. Equal sides share a list row. The next date in each row is an estimate for that muscle and side. The scheduler considers both sides and all targets when proposing a workout. The view excludes future workouts, even on a forecast date. It does not interpolate recovery percentages.

[Surface regions](../src/exercises/illustration/loadRegions.ts) use the neutral front and rear poses. Small and deep muscles can share an approximate surface projection. The list identifies the exact logged targets. See [OpenStax, muscular system](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-chapter-review) for anatomical context.

## Manual muscle tracking

The [weekly breakdown](../src/programs/muscleWeek.ts) lists catalog roles by day and slot. Each optional `credits` entry on a program slot records the user's classification for a primary or secondary muscle. Stabilizers remain visible for context only. Direct and indirect totals use planned sets per side. A missing mark conveys no information about effort. Counts across muscles can overlap. The [Pelland et al. meta-regression](https://pubmed.ncbi.nlm.nih.gov/41343037/) compares ways of counting indirect work. This view keeps the columns separate and assigns no fractional weights.

These annotations belong to the saved version and its backup. Moving a slot retains its marks, replacing the exercise in the editor clears them, and restoring a version copies them. They have no effect on approved volume mappings, workout history or progression decisions.

## Decision and boundaries

Build a deterministic TypeScript planner on the device. Start with reviewed weekly templates containing ordered training objectives. Fill these objectives from the existing exercise registry. Let people preview, change and explicitly accept the result. A free workout must remain available independently.

A weekly template makes it possible to audit the intended workload before ranking candidates. A fixed exercise list would fail when equipment changes. Unrestricted generation would make it harder to explain why a particular combination was chosen. Extend coverage by adding versioned templates and policies. Introduce a more general solver only if measured failures justify it.

```mermaid
flowchart LR
  UI[Vue and localized explanations] --> App[Program use cases]
  App --> Core[Pure planning and comparison rules]
  App --> Ports[Snapshot and commit ports]
  Registry[Exercise manifests] --> Map[Planning catalog adapter]
  Map --> App
  Storage[IndexedDB adapter] -. implements .-> Ports
  Storage --> DB[(Programs, drafts and history)]
```

| Planned location | Responsibility | Dependency rule |
| --- | --- | --- |
| `src/programs/domain` | Weekly objectives, constraints, ranking, budgets, comparison and reasons | Plain values and functions. No Vue, animation modules, storage, clock, random IDs or translated labels. |
| `src/programs/application` | Preview, accept, start, replace, finish, skip and suggest. Own the use-case ports. | Depend on the domain. Inject snapshot reads, atomic writes, time and ID allocation. |
| `src/programs/adapters` | Project manifests, profile and completed measurements to domain inputs | Reuse existing vocabularies and stable IDs. No second editable catalog. |
| `src/platform/storage` | Implement reads, compare-and-write transactions, migrations and notifications | Share the workspace and transaction helper with the journal. |
| `src/programs/presentation` | Preview, resolve missing facts, compare changes, translate reason codes | Invoke application commands. Keep the current exercise viewer and training journal. |

Use direct imports and functions. Add a port for an actual I/O boundary only. No runtime dependency, network service or generic rules language is required.

## Data and identity

| Record | Identity | Meaning and lifetime |
| --- | --- | --- |
| Template | template ID + version | Ordered days and slots, required or optional, target objective, allowed patterns, constraints and dose ranges. Shared read-only content. |
| Exercise variant | existing `ExerciseId` + referenced definition revision | One technique and load convention. Resolve the current demo by ID. Preserve the historical definition for comparison. |
| Proposal | input revisions + policy, catalog and template versions | Recomputable preview with reasons. No generated IDs or edits to the active program. |
| Program revision | program ID + immutable revision ID + parent revision ID | Accepted week, template version, selected variants, target snapshots and rationale. A separate workspace pointer chooses the active revision. |
| Slot | revision ID + slot ID | The intent of one position in a day. A stable template slot key supports diffs across revisions. Two slots can use the same exercise. |
| Occurrence | occurrence ID | One scheduled performance of one day pinned to one revision. Repeat a day with a new ID. Capture planned local date and time zone when scheduled. |
| Draft entry and set | entry ID and set ID | One actual exercise and one attempt. Optional occurrence and slot references. Free additions have no slot. A replacement gets a fresh entry ID. |
| Session | session ID | Immutable completed observations linked to the occurrence when present. Preserve original targets and actual variants separately. |
| Recommendation | decision ID + policy version | Evidence references, proposed change, uncertainty and response. Acceptance, editing and rejection are explicit actions. |

Use workspace-scoped stable IDs across devices. Keep numeric local revisions for optimistic writes separate from immutable revision IDs. A calendar date, route, translated name, array index or exercise ID cannot identify an attempt.

### Planning input

- Read [training preferences](../src/profile/profile.ts) for goal, level, chosen priority, days and minutes. A day count gives an ordered schedule without dates. Ask for available weekdays before assigning dates or claiming spacing. Unsupported combinations produce a reason. Character, language and theme have no effect on the plan. Use sex only for documented evidence applicability. Never infer a focus or a starting weight from it.
- Keep a confirmed inventory per gym separate from broad profile filters. Store capability state as available, absent or unknown. A busy station is a temporary occurrence override. Preserve a stable equipment instance ID and available increments where load comparisons require them. Existing default gear selections leave supports unconfirmed.
- Project each [manifest](../src/exercises/library/manifest.ts) to a planning candidate. Start with one complete requirement set containing gear and all supports. Normalize the duplicate pull-up bar. Eventually allow alternative complete sets. Never combine parts from two incomplete setups.
- Extend the registry with explicit planning approval tied to the variant revision, supported objectives, comparison semantics and reviewed workload contributions. Keep family, ranking priority, muscle roles and contribution to weekly volume separate. A synthetic approved catalog belongs exclusively in tests.
- Read a bounded history projection with stable source IDs and an explicit cutoff. Pin input versions for retries. A snapshot contains the facts needed to explain the decision, without copying the entire profile into every workout.

## Preview contract

The following sketch names result shapes, independent of persistence. Each reason includes a machine-readable code, affected slot or day, relevant facts and rule version. The UI owns Russian and English copy.

```ts
type Blocker =
  | { code: "confirm-capability"; capability: string; exerciseId: string }
  | { code: "missing-setup"; missing: readonly string[]; exerciseId: string }
  | { code: "unreviewed" }
  | { code: "capacity" | "excluded" | "unplayable" | "unsupported-log"; exerciseId: string }
  | { code: "time-limit"; requiredSeconds: number; availableSeconds: number }
  | { code: "unsupported-schedule" | "no-compatible-variant" }
  | { code: "search-limit"; nodes: number }
  | { code: "weekly-volume"; muscle: string; directByDay: readonly number[] }

type Issue = { location: string; cause: Blocker; ruleVersion: string }
type Issues = readonly [Issue, ...Issue[]]
type Preview<Week> =
  | { kind: "ready"; week: Week; warnings: readonly Issue[] }
  | { kind: "needs-input"; issues: Issues }
  | { kind: "blocked"; issues: Issues }
```

Only a ready week can be accepted. Return a question when an answer could make a valid week possible. If a known constraint already prevents success, show that first. Never prompt for equipment to rescue an unapproved exercise. Display reversible options with the affected days. Recompute after every answer.

### Selection order

1. Validate the profile and narrow to compatible template versions. Keep an explicit mapping of supported goals, experience levels and schedule sizes. Preserve pinned choices when revising a week.
2. Enumerate candidates for each slot. Require matching intent, any specified variant, draft eligibility or approval, compatible logging, a supported demonstration and one complete setup. Collect rejection reasons. Separate unknown equipment from confirmed matches. An offline cache miss at execution needs a playback warning without blocking journal access.
3. Resolve the prescription before scoring. Validate weekly targets, user exclusions, scheduling constraints and time. Reserve time for the remaining required work. Never relax a hard constraint through ranking.
4. Try the most constrained required slot first. Prefer the user's selected focus, comparable history and fewer setup changes, in that order for the prototype. Break ties by stable ID using a fixed ordering. Backtrack when a local choice prevents a valid week. Bound the search by nodes, independent of device speed. Return `search-limit` if exhausted without a solution. Do not claim impossibility in that case.
5. Try optional work within remaining capacity. Record omissions. Validate the complete week again in display order, including transitions and planned rest. Recheck global constraints after edits and substitutions. Return reasons for the chosen variants and relevant rejected alternatives.

The seven [audit slots](../src/exercises/library/programCoverage.test.ts) are scenario expectations. Each template declares its own requirements. Avoid generalizing one test week to every goal.

### Dose, time and volume

Each slot has ordered target sets with a role, optional side, optional effort target and rest after the set. Require positive integer range endpoints with the minimum no greater than the maximum. Store time in seconds. A missing load is an explicit choice to let the user establish it.

| Target | Valid measurements | Comparison |
| --- | --- | --- |
| Loaded repetitions | Rep range plus optional load in kg, with total bar, per dumbbell, stack or added plates basis | Same basis and compatible setup. Require a known machine identity where applicable. |
| Assisted repetitions | Rep range plus optional assistance in kg | Less assistance increases the task demand. Never store it as negative external load. |
| Bodyweight repetitions | Rep range only | Preserve the legacy zero-weight encoding at the journal boundary. |
| Hold | Seconds range only | Compare each required support side independently. |

Expand a unilateral prescription into explicit left and right attempts before computing duration. Count each attempt once for time. Attribute sets per side for volume. Track direct and indirect contributions separately, with no automatic credit for stabilizers. Missing contribution data cannot satisfy a hard volume target.

Use the [audit time assumptions](program-audit.md) only as a versioned test policy. The [weekly-v3 timing policy](../src/programs/domain/timing.ts) budgets 480 seconds for preparation and at least 60 seconds per attempt, or the upper hold target if longer. Each side is a separate attempt with the prescribed rest. At each exercise change, reserve the longer of 120 seconds and the outgoing exercise's rest. Start only the prescribed timer, including no timer when rest is disabled. The last attempt of the workout has no rest or transition. Round up once per day. Skipping or adjusting rest affects actual elapsed time without rewriting the plan. Equipment changes that cannot overlap rest and waiting for a station can extend the workout. Legacy weekly-v2 previews stored zero rest at the end of every slot. Report estimates and remaining minutes. Real session timing must be evaluated before adopting defaults.

## Program navigation

[ProgramPanel](../src/programs/presentation/ProgramPanel.vue) renders program data and provides dialog, focus and scroll operations. [useProgramNavigation](../src/programs/presentation/useProgramNavigation.ts) owns screen transitions, discard confirmations, calendar selection and version restoration. It captures the active revision when the editor opens and rejects saves from a stale editor. Restoring a revision retains day and slot IDs only within the same program.

The controller dispatches commands through the [journal transaction boundary](journal-storage.md#command-and-transaction-boundaries). The active revision comes from the journal. Opening a preview or navigating back never creates a revision.

## Execution and change

- **Accept.** Show the diff and validate the exact preview against current inputs. If relevant profile, inventory, policy, catalog or history changed, return a fresh preview for confirmation. Saving a character preference alone must leave the week unchanged. Activate a revision atomically. Replace only unstarted future occurrences and preserve superseded records.
- **Start.** Move scheduled to in progress. Pin revision, targets, exercise definitions and a completion ID in the single workspace draft. Resume the same occurrence after reload. If another draft exists, offer resume or explicit resolution. Never overwrite it. A profile edit cannot rewrite active work.
- **Replace today.** Reuse the same candidate filters and time check. Preserve the original slot and completed sets. Close the old entry and create a linked replacement for the remaining work. Show changed measurement and clear incompatible load suggestions. A busy rack allows dumbbells for a general horizontal press if a bench is free. It cannot fulfill a barbell-specific practice objective.
- **Change future days.** Replan from the accepted revision with user locks. Show changes and create a child revision on acceptance. An in-progress occurrence finishes against its pinned revision even when another revision is active.
- **Finish.** Save valid completed sets as observations. Keep skipped, incomplete and unrecorded targets distinct in the occurrence outcome. Record a partial workout if some work was completed. A wholly skipped day produces an outcome without a fake session. Explicit abandonment requires confirmation for recorded work. Never silently redistribute missed sets.
- **Repeat.** Create another occurrence with fresh attempts. Schedule the next week only after an explicit decision in the first version. No background rewrite when a calendar boundary passes.

### Progression as a separate decision

Compare performed work by exercise, definition compatibility, setup, basis, side, set role and comparable target context. Sort by performance time and stable ID. Import order is unreliable. Ignore warm-ups, missing measurements and unperformed targets. A replacement contributes to its actual exercise only. Unknown machine or side identity prevents claims requiring that identity.

Return observations even when the proposed action is to hold, request more information or suspend. Each decision references the sessions, matched sets, differences, missing facts, policy version and a repeat-previous baseline. For example, 10/9/8 followed by 10/10/9 at the same load is two additional reps. Missing effort leaves readiness for a heavier load unknown. Reported pain suspends automatic progression. No numerical threshold from the audit is enabled by this design.

A suggestion never mutates history or the active plan. Apply an accepted adjustment to the next unstarted occurrence or explicitly revise future weeks. Reject stale suggestions when the source results or target changed.

## Interpreting logged results

[Result rules](../src/training/results.ts) classify saved entries without editing them. The workout summary counts recorded work even if the current catalog can no longer interpret it. [Exercise history](../src/training/exerciseHistory.ts) checks the complete exposure against the original program before [guidance](../src/training/progression.ts) evaluates pain, time and effort.

| Evidence | Trends and recovery | Records and progression |
| --- | --- | --- |
| Warm-up | Exclude from work | No record. Reported pain still blocks progression. |
| Pain during work | Include performed work | No record for that set. Suspend progression for the exercise. |
| Missing side on unilateral work | Count only sets with a known side | Keep eligible records on known sides. Block progression for the incomplete exposure. |
| Missing machine or cable label | Count sets and reps without comparing machine loads | No record or load recommendation. Trim labels before comparison. |
| Missing legacy measurement basis | Count otherwise usable results | Allow historical records. Require a known basis to increase targets. |
| Changed measurement basis or retired exercise | Exclude from current analytics | Keep history and raw session totals. Exclude from records and progression. |

[Cross-module tests](../src/training/results.test.ts) apply the same saved entries to these consumers. Both program builders require balanced side counts for unilateral prescriptions.

## Pain flags

[Exercise-level flags](../src/training/painFlags.ts) apply across gyms, machine labels, program slots and changes to weekly frequency. Any pain report, including on a warm-up, in the draft or the four most recently finished workouts pauses suggestions. An older report remains active unless a strictly later saved workout with that exercise has at least one work set, explicit negative pain answers on every work set across all its entries, no pain report and no partial program status. A skipped question, a warm-up alone or workouts for other exercises cannot clear it. Draft edits take effect immediately. These are product rules for withholding suggestions. They cannot establish recovery or readiness.

Flagged exercises are excluded from suggested replacements, week generation and draft imports. A fixed starter containing one is unavailable. Manual selection remains possible with a warning. A new gym can show a warning without any load history. Even after a flag clears, individual comparisons still reject evidence spanning a pain report. This does not change historical results, saved prescriptions or earlier decisions.

## Progress and next-session guidance

The [repeat-v6 policy](../src/training/progress.ts) reads finished entries by time and session ID. The chart shows up to eight consecutive comparable sessions, oldest first. Each side has its own series. Reps and seconds are separate. Matching reps at different uniform weights show the change in load or assistance without ranking it. Bodyweight results show reps only. A missing side, ambiguous repeated entry, mismatched station or partial session blocks inference. Marked warm-ups never contribute to totals.

For planned work, match the stable slot, target range, reserve, rest and set count across adjacent cycles. Exclude extras, substitutions and missing attempts from progression. A live session uses its pinned revision. For free workouts the user may copy a uniform load to fewer blank bilateral sets. The journal cannot verify technique, actual rest or the identity of a machine beyond the supplied label.

**Decision rules**

- Keep a first result as a reference. With a comparable load, repeat the prior weight or work within the current range. Below the minimum or requested reserve, invite review. An active pain flag or pain in the comparison period suspends the suggestion.
- Only invite a check of the smallest available increase for a positive external load when two consecutive comparable planned exposures reached the upper target on every work set. Both require a known measurement basis, explicit absence of pain and recorded RIR above zero and at least the user-selected target. For other measurement modes use the [mode-specific guidance](#next-cycle-review). Never change kilograms or switch exercises automatically.
- This two-exposure check is an experimental product heuristic. It is not a validated training prescription. The [ACSM position stand](https://pubmed.ncbi.nlm.nih.gov/19204579/) discusses increasing load after exceeding a repetition target. The [review of RIR estimates](https://pubmed.ncbi.nlm.nih.gov/34542869/) describes uncertainty in predicting remaining repetitions. Neither establishes this exact rule.
- The user can copy the previous weight, supply a different one or dismiss the prompt. Only empty work sets receive a weight. Actual performance remains editable. [Regression tests](../src/training/progress.test.ts) cover the observation and feedback paths.

## Saving and running a program

The [editor](../src/programs/presentation/ProgramEditor.vue) accepts 1–7 ordered days, 1–20 exercises per day and 1–20 work sets per exercise per side. A range, an exact target or an empty target is allowed. Rest is a reference in seconds. Actual reps, duration and weights start blank. Manual selection is independent of automatic programming eligibility.

The [journal command handler](../src/training/journalCommands.ts) can accept a generated week only after rerunning the live preview against supplied inputs and matching the ready result. The initial revision retains that week, including the rule version and rationale. The UI currently exposes manual creation only.

The [program commands](../src/programs/domain/program.ts) keep one active program per workspace. The latest revision is active. Editing appends a child and reschedules only unstarted days. Restoring an earlier revision of the same program creates a new child. Restoring a different program creates a new program from its contents. A running session remains pinned to its original revision. Days have no calendar dates. Users can start any scheduled day with an empty draft, skip a day or repeat the cycle once all days are closed.

A replacement applies only to remaining planned sets, within one movement family and with compatible side and timing requirements. It starts with fresh IDs and blank measurements. Checked sets retain their original exercise. Deleted, unfinished or untouched planned attempts make a finished session partial. Extra sets count in history but cannot fill a missing planned attempt. Cancelling a running day discards its draft and marks it skipped.

## Local persistence and later sync

The [current journal contract](journal-storage.md) keeps revisions and occurrences together under one workspace key. Draft and schedule writes share a revision. The following storage split, separate history token and cross-device conflict handling describe future sync work.

| Proposed storage | Responsibility |
| --- | --- |
| Inventory | Workspace and gym ID, capability states, instances and revision |
| Program revisions | Immutable accepted snapshots with parent IDs and rule versions |
| Program state | Workspace pointer, schedule revision and history change token |
| Occurrences | Pinned day, state, overrides, outcomes, expected revision and session link |
| Existing drafts and sessions | Versioned entries, stable set IDs and measurement snapshots. Preserve manual records. |
| Decisions | Versioned proposals and responses when progression ships |
| Future outbox | Stable operation ID, entity and base revision, payload version and pending state |

Read planner inputs in a consistent local snapshot. Perform search and comparison outside IndexedDB transactions. Recheck revisions inside the write transaction. Use application commands such as `acceptProgram`, `startOccurrence` and `finishOccurrence` for operations spanning stores. Chaining independent repository commits could leave partial state.

**Finish transaction.** Flush queued draft edits first. Use the completion ID allocated at start. An identical committed retry returns the original result, a reused ID with different contents conflicts. Compare draft and occurrence revisions, verify their link, insert the session under the existing unique workspace/session index, persist the outcome, advance the history token and clear the draft together. Once sync exists, enqueue the operation in this same transaction. Only publish after transaction completion. Failure rolls back all writes. Free sessions also advance the history token. Temporary mode cannot advance a stored program.

**Concurrency.** Two tabs accepting the same base revision cannot both win. Keep losing edits available for inspection. Use notifications to refresh views, never for correctness. On another device retain both conflicting child revisions for resolution. Deduplicate identical operations by ID. Preserve distinct completed sessions and flag conflicting claims on a single occurrence. Never use wall-clock last-write-wins for recorded sets.

**Compatibility.** Append migrations to [database.ts](../src/platform/storage/database.ts). Preserve existing session IDs, legacy import markers and checked drafts. Decode historical measurements by stored schema and original basis. Missing source information stays unknown. Preserve retired exercise names and IDs even when playback is unavailable. Never infer the working side of the original single-arm curl. Full backups include programs and their journal links. The service worker caches the shell and movement assets independently.

## Delivery order and acceptance tests

| Increment | Observable result | Failure case to test |
| --- | --- | --- |
| 1. Read-only preview | Project catalog and confirmed inventory. Fill the seven distinct variants in audit A with synthetic approvals. Same input and reordered catalog produce identical results. | Registry drafts check equipment before acceptance. An absent bench and a 30-minute cap yield actionable conflicts. |
| 2. Weekly constraints | Add B and C, side expansion, time accounting and bounded backtracking. Expose reason codes in both locales. | A preferred option breaks the time limit but a lower-ranked one fits. Search exhaustion stays distinct from infeasibility. |
| 3. Manual journal identity | Replace exercise-ID and array-index targeting in [useJournal](../src/training/useJournal.ts) and [Workout](../src/training/Workout.vue). Migrate old drafts and readers. | Edit the second of two identical lifts, remove a preceding set and reload. The first entry and its history stay intact. |
| 4. Accept and train | Store revisions and occurrences, resume the draft, replace today, finish or skip. | Simulate a write failure, interrupted retry, two tabs and a new program revision mid-workout. Exactly one completed session survives. |
| 5. Explain progress | Replay comparable histories against the repeat baseline. Record responses before enabling individual rules. | Changed stack, missing RIR, reversed assistance, partial sides and missed days never create false records or automatic increases. |

Implementation starts with a pure preview test. Keep approval fixtures outside production imports. Keep provisional draft selection separate from specialist review under the [library policy](exercise-library.md).
