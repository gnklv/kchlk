# KCHLK methodology

Working draft. The first review covers healthy adults who train with weights in a gym. The choice of this audience for initial testing is a hypothesis. Applying these findings to rehabilitation, medical conditions, pregnancy or adolescents requires a separate review.

## How research informs product decisions

Each exercise variation has an ID that links the animation, the plan and the logged set. Changes to the illustration preserve training history. A change of equipment or a substantial change in range of motion may warrant a separate variation with its own history.

For each decision, record the question, population, intervention, comparison, outcome, study design, primary source, limitations, conflicting evidence, review date and reviewer. Record the authors’ recommendations separately from the team’s decision. Decision statuses are hypothesis, full texts reviewed, specialist reviewed, adopted in the product and revised. All current proposals are hypotheses.

Each adopted rule needs an example, a counterexample and a test. It must be possible to disable the rule or decline the recommendation. Revisit decisions when new reviews appear, an exercise variation changes or someone finds an error. Agent findings still require external review.

## Reading plan

This preliminary list draws on available excerpts, abstracts and reviews. We have yet to review some papers in full. Use the links below as starting points.

| Question | Evidence and sources | Implications for KCHLK |
|---|---|---|
| How should we choose a goal? | The [2026 ACSM position stand](https://pubmed.ncbi.nlm.nih.gov/41843416/) and [ACSM summary](https://acsm.org/resistance-training-guidelines-update-2026/) distinguish strength, hypertrophy and power. A [network meta-analysis by Currier et al.](https://pubmed.ncbi.nlm.nih.gov/37414459/) compares combinations of load, set count and frequency. | Choose a separate outcome measure for each goal. Increased volume load alone cannot establish muscle growth. |
| How should we count volume? | [Pelland et al.](https://pubmed.ncbi.nlm.nih.gov/41343037/) compare methods for counting direct and indirect sets in a meta-regression. | Store muscle roles separately from set counts. Avoid assigning the same weight to indirect sets for everyone. |
| Should the load always increase? | [Plotkin et al.](https://pubmed.ncbi.nlm.nih.gov/36199287/) compared adding weight and adding reps in lower-body exercises over eight weeks in trained participants. Both strategies produced adaptations. | Report changes in reps and load separately. The experiment establishes neither a universal increment nor the validity of our algorithm. |
| How reliable are estimates of reps in reserve? | A [review of the accuracy of predictions of reps to failure](https://pubmed.ncbi.nlm.nih.gov/34542869/) reports variability in estimates. A [meta-analysis of autoregulation](https://pubmed.ncbi.nlm.nih.gov/35038063/) found no overall advantage over fixed loads for strength gains. | Reps in reserve (RIR) is an optional, subjective estimate of how many more reps someone could perform. A missing value stays unknown. Compare adaptive rules with a simple plan. |
| What does range of motion mean? | A [review of full and partial ranges of motion](https://pubmed.ncbi.nlm.nih.gov/34170576/) examines training outcomes. It does not determine individual endpoints for each joint. | Distinguish playback progress, joint angles in the demonstration and the user’s own range of motion. Review more recent work on partial reps at long muscle lengths. |
| What does highlighting mean? | [Vigotsky et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5758546/) discuss limitations of surface electromyography (EMG) interpretation. | Highlighting indicates muscle involvement. Brightness, illustrated area or a single EMG signal cannot quantify a muscle’s share of the load, predict its growth or estimate the user’s recovery time. |

## Checking muscle roles before drawing

First specify the exercise variation, grip, points of support and phases. Before coding, check muscle roles against research on that specific exercise. Consult an anatomy reference for the positions of muscle heads and fibre directions. Record sources, sample limitations and assumptions. Then assign roles in the variant's `manifest.ts` and choose camera angles. Check visibility on both models at the endpoints and intermediate positions, including the return phase and deeper layers.

Roles are teaching aids specific to each variation. They cannot be converted into percentages of effort or weights for counting sets. The illustration highlights a subset of the muscles involved.

- **Flat bench press.** An [EMG review](https://pubmed.ncbi.nlm.nih.gov/28170449/) supports highlighting the pectoralis major and triceps. The anterior deltoid assists the movement. The [rotator cuff](https://pubmed.ncbi.nlm.nih.gov/21978788/) stabilizes the joint. [Triceps anatomy](https://www.ncbi.nlm.nih.gov/books/NBK536996/) and the position of the [deep medial head](https://pmc.ncbi.nlm.nih.gov/articles/PMC4986646/) inform the layer boundaries. Chest colour follows upper-arm position, triceps colour follows elbow angle and anterior deltoid colour follows the depth of the bar’s descent. These visual cues have no EMG calibration.
- **High-bar back squat.** Highlight the quadriceps and gluteus maximus. The adductor magnus assists hip extension. The abdominal muscles and spinal erectors stabilize the trunk. See research on [bar position](https://pubmed.ncbi.nlm.nih.gov/28570490/), [hip extensors](https://pubmed.ncbi.nlm.nih.gov/25895990/) and [trunk muscles](https://www.mdpi.com/1648-9144/62/7/1339).
- **Dumbbell curl.** Account for the [three elbow flexors](https://pubmed.ncbi.nlm.nih.gov/29409427/) and [dumbbell variations](https://pubmed.ncbi.nlm.nih.gov/24150552/). The assumption that the anterior deltoid stabilizes the stationary upper arm comes from a [cable exercise study](https://www.mdpi.com/2075-4663/11/3/64). Its applicability to dumbbells and the effect of hand position still need verification.

## Exercise validation

For each exercise, describe equipment, grip, points of support, body position, phases, interaction with the equipment, prime movers and assisting muscles. Document deliberate simplifications in each illustration. Compare the start, midpoint and end in two views on both characters, including the return phase. Each variation needs a matching reference demonstration and an in-person review by a strength training specialist. The following checks remain open and do not certify the current technique.

| Variation | Evidence | Prototype checks |
|---|---|---|
| Standing dumbbell curl | [EMG comparison of upper-arm positions during curls](https://pubmed.ncbi.nlm.nih.gov/24150552/) | Specify palm orientation and upper-arm position. Keep the hand on the handle. Treat the incline bench curl as a separate variation. |
| Barbell squat | [Biomechanical review and clinical commentary](https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311/) | Specify bar position, stance and depth. Compare trunk and shin angles. Avoid prescribing a single angle for everyone. |
| Bench press | [Modelling shoulder loads across bench press variations](https://pmc.ncbi.nlm.nih.gov/articles/PMC11224528/) | Check grip, support on the bench and floor, and alignment of the elbow, wrist and bar from above and from the side. Modelled forces cannot establish injury rates. |
| Conventional deadlift | [Comparison of conventional and sumo deadlifts](https://www.frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2025.1597209/full) | Check bar clearance at the shins and knees in both directions from the side. From the front, check grip width, foot contact and simultaneous plate lift-off. |
| Lat pulldown to the chest | [Grip width comparison](https://pubmed.ncbi.nlm.nih.gov/24662157/) | Specify the handle and grip. Check the cable, thigh pad contact and the handle’s passage in front of the face. Avoid ranking grips by expected muscle growth. |
| Dumbbell lateral raise | [EMG of arm raise variations in bodybuilders](https://pubmed.ncbi.nlm.nih.gov/32824894/) | Choose the movement plane, humeral rotation and elbow flexion. Check scapular position. Two flat views can obscure depth. |

### Standing dumbbell lateral raise

Both dumbbells rise together from the thighs to shoulder height. The wrists remain straight, the trunk stable and the elbows slightly bent. The movement draws on [ACE technique guidance](https://www.acefitness.org/resources/everyone/exercise-library/26/lateral-raise/). The illustration uses 12° of elbow flexion. At the top, the upper arms point 20° forward of the frontal plane. These angles are illustrative. The hands rotate with the forearms without deliberately turning the thumbs down.

Highlight the [middle, or acromial, portion of the deltoid](https://www.ncbi.nlm.nih.gov/books/NBK537056/). Short bundles run obliquely to the tendinous partitions. A [review of muscle moment arms](https://pmc.ncbi.nlm.nih.gov/articles/PMC6284439/) helps distinguish the roles of the deltoid and supraspinatus. The [serratus anterior and trapezius](https://pubmed.ncbi.nlm.nih.gov/20411160/) contribute to upward scapular rotation. The position of the lateral end of the clavicle and the scapular outline represent this motion schematically.

[Coratella et al.](https://www.mdpi.com/1660-4601/17/17/6015) studied seated raise variations in ten bodybuilders. EMG findings inform the area to highlight but cannot establish an optimal angle for the standing variation. Highlight saturation and shape follow arm elevation and cannot measure activation or predict muscle growth.

The demonstration remains preliminary pending specialist review. Compare hand and elbow heights from the front, forward arm travel from the side and shoulder girdle motion from behind. Check plate clearance at the thighs on both models at the start and end of the repetition.

### Lat pulldown to the chest

The seated model uses an overhand grip wider than shoulder width. The thighs stay under the pads, the feet on the floor and the torso slightly inclined backwards. The elbows descend as the handle travels in front of the face towards the upper chest. The arms extend smoothly on the return. The animation adds 2.5° of gradual thoracic extension with the pelvis and lower back stationary. This angle serves only as a visual cue. The movement draws on [NASM’s technique analysis](https://www.nasm.org/resource-center/blog/training/the-biomechanics-of-the-lat-pulldown-muscles-grip-and-form). [Andersen et al.](https://pubmed.ncbi.nlm.nih.gov/24662157/) compared three overhand grip widths. We chose a medium grip for demonstration without claiming superiority.

The [latissimus dorsi](https://www.ncbi.nlm.nih.gov/books/NBK448120/) adducts and extends the upper arm. The upper fibres run closer to horizontal, while the lower fibres rise towards the posterior axillary fold. The teres major and posterior deltoid assist shoulder extension. The biceps, brachialis and brachioradialis flex the elbow. The middle trapezius contributes to scapular retraction. A [comparison of front and behind-the-neck pulldowns](https://pubmed.ncbi.nlm.nih.gov/38689585/) shows how EMG findings vary by phase and variation. Highlight shape and colour roughly follow the upper-arm angle and cannot quantify force or load distribution.

The demonstration is preliminary. A specialist still needs to check shoulder girdle motion and the bottom position on both models. In the lab, use 165° and 180° for symmetry and 90° for face clearance and trunk stability. The schematic machine uses a 1:1 pulley ratio.

### Conventional deadlift from the floor

Use a narrow stance with a double overhand grip outside the knees. Compare plate lift-off, the bar passing the knees and the upright position. Both knees and hips extend from the start of the lift. Once the bar clears the knees, the emphasis shifts to hip extension. The elbows remain straight. A [kinematics and EMG study](https://www.frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2025.1597209/full) included 30 experienced male lifters working at 85% of their one-repetition maximum. The descent, tempo and applicability to both models require separate checks.

- The quadriceps extend the knee. The gluteus maximus and biarticular hamstrings extend the hip, assisted by the adductor magnus. The spinal erectors and abdominal muscles stabilize the trunk. A [systematic EMG review](https://pubmed.ncbi.nlm.nih.gov/32107499/) reports high activity in the spinal erectors and quadriceps, along with methodological differences. Colour illustrates movement phases without quantifying relative effort.
- On the [posterior thigh](https://www.ncbi.nlm.nih.gov/books/NBK539862/), show the long head of the biceps femoris laterally, the semitendinosus medially and the semimembranosus beneath it. The [short head of the biceps femoris](https://pmc.ncbi.nlm.nih.gov/articles/PMC8688976/) does not cross the hip joint or extend the hip.

### Barbell bench press

**Preliminary demonstration.** The model presses with both arms simultaneously on a flat bench. The animation omits unracking. Grip width follows model proportions so the forearms are vertical at the bottom. The bar centre travels from shoulder level to the chest and back. Scapular position stays fixed. Colour reflects the animation phase. The model does not calculate joint forces or muscle activation. A [study of bench press variations](https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1393235/full) examines grip width, shoulder abduction and scapular position. Before publication, a specialist must check these parameters, the chest contact point and the bar path on both models.

### Barbell squat

The first illustration uses a high-bar position on the upper trapezius. Technique references include a [comparison of bar positions](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739732/) and a [study of stance width and bar position](https://pmc.ncbi.nlm.nih.gov/articles/PMC8440835/). The schematic highlight covers the front of the thigh and the portion of the gluteal region visible from the side.

Stance, depth, tempo and the vertical path of the bar end are illustrative. Ask a specialist to check grip, elbow and head position, foot contact and coordination of joint angles at the bottom. The main app raises the front camera by 12°. The lab allows comparison with zero elevation.

### Biceps in the camera lab

The visible biceps tapers at both ends on the front of the upper arm. Both heads share an outline. A light stroke near the elbow suggests the transition to the tendon. The illustration omits the tendon’s full path across the elbow to the radius. Placement follows [Tiwana et al. on biceps anatomy](https://www.ncbi.nlm.nih.gov/books/NBK519538/).

Elbow flexion changes the length and width of the highlight, the location of the muscle belly’s peak and the arm silhouette. A [dynamic MRI study](https://pubmed.ncbi.nlm.nih.gov/12015351/) describes nonuniform shortening of the biceps during flexion. We chose the lab’s curve parameters visually, without reproducing participant measurements. The same pose looks identical during the return. Colour and shape cannot establish effort. Other elbow flexors do not yet have separate contours.

Compare the profile and 70° views on both characters at the start, midway through each phase and at the top. Turn off highlighting to check the silhouette. The hand may obscure part of the biceps from the front. Specialist review is required before publication.

## Sex and individual load selection

The planner must account for the populations in which each rule has been tested. Profile setup requires an explicit selection of sex. Users can browse exercises and record a free workout without creating a profile. Character preference is stored separately. Character selection leaves profile data and workout history unchanged.

### Research findings

- [Roberts et al., 2020](https://pubmed.ncbi.nlm.nih.gov/32218059/). Lower-body strength gains were similar under comparable programmes. Women showed greater relative upper-body strength gains on average. Group comparisons cannot determine an individual’s starting load or progression rate.
- [Refalo et al., 2025](https://pubmed.ncbi.nlm.nih.gov/40028215/). Distinguish absolute changes in muscle size from gains relative to baseline when evaluating hypertrophy. Relative gains were similar in men and women.
- [Review of fatigue in trained participants, 2025](https://pubmed.ncbi.nlm.nih.gov/40112869/). Most studies found small or no differences. Results depended on the conditions. The review provides no basis for a universal sex-specific multiplier for rest or weekly frequency.

### Proposed behaviour

1. For each rule, document participants’ sex, experience, goal, exercises and follow-up duration. Note whether the study directly compared groups. A study involving only men or only women cannot by itself establish a need for different programmes.
2. Ask about goals, priority movements or muscle groups, experience, schedule and equipment. Make all training priorities available to everyone. Prefer comparable logged sets over group averages. With no history, leave the working load blank and invite the user to log a first result.
3. Assess progress for each exercise, completed sets and subjective RIR separately. Consider recovery data when revising the plan if available. Missing ratings remain unknown.
4. Introduce sex-specific parameters only for a particular task after reviewing direct evidence and obtaining specialist agreement. Record the rationale, limits of applicability and fallback when sex is unknown. KCHLK currently has no such rules.

### Validation scenarios

| Change | Expected result |
|---|---|
| The user switches characters during a set | Working load, plan and history stay unchanged. |
| Only profile sex changes and no specific rule has been validated | No automatic load reduction, exercise substitution or change to rest periods. |
| Two users of the same sex differ in goals and experience | Training priorities and the rationale for load selection reflect these differences. |
| Sex is unspecified and the user has a bench press history but no squat history | Use the bench press history for the bench press. Leave squat load unspecified. |

## Plan, training log and next workout

The first experiment proposes a planner that takes goals, experience, available days and time, equipment, preferences and history. It checks schedule feasibility first and identifies any conflicting constraints. A plan specifies exercise variation, rep range, working sets, load, rest and an optional RIR target. Store the actual workout separately from the plan.

For each set, record date, variation, equipment, side, set type, load accounting method, unit, actual load, reps, completion status, optional RIR and a note. Distinguish the weight of one dumbbell, total barbell weight, assistance and the stack setting on a specific machine. Use distinct statuses for skipped sets, incomplete sets and entries with no data. Plan edits preserve history.

| History | Expected behaviour of the first rules prototype |
|---|---|
| Reps for the same exercise at the same load go from 10, 9, 8 to 10, 10, 9 | Show two additional reps across three working sets. This observation cannot establish hypertrophy. |
| The user reaches the top of the range under comparable conditions at the agreed RIR | Suggest checking the next available load increment. Leave the decision to the user until the acceptable increment and required number of confirmations have been validated. |
| Equipment, load accounting method or exercise variation changes | Withhold automatic recognition of a personal record. Explain why the results cannot be compared. |
| RIR is missing or history is short | Show available facts. Avoid inferring failure or readiness for a higher load. |
| The user misses a week or interrupts a workout | Ask for context before carrying missed sets into later sessions. Never add them automatically. |
| The user reports pain | Suspend automatic progression. Do not diagnose the cause or select treatment. |

Each suggestion includes the facts, proposed action, rationale, uncertainty, rule version and user response. For initial validation, compare recommendations with simply repeating the previous plan using the same history. Count constraint violations, false records and unclear explanations, and measure the proportion of manual corrections. These metrics assess product behaviour without establishing training effectiveness.

## Next reviews

1. Formalize variations of five movements with a coach. Compare functional anatomy and technique textbooks with kinematic studies. Document individual differences separately.
2. Review frequency, volume, rest and proximity to failure separately for strength and hypertrophy. Account for experience and study duration. Avoid double-counting studies included in multiple reviews.
3. Test the log across breaks, substitutions and equipment changes. Review the accuracy of one-repetition maximum estimates and the limits of prediction formulas separately.
4. For updates, maintain a search log covering PubMed, SPORTDiscus and systematic reviews. Record dates, search strings, exclusion criteria and full-text links. Keep numerical hypotheses out of automatic progression until validated.
5. Check whether sex modifies the effects of specific volume, intensity and rest protocols at comparable experience levels and relative loads. Separate results by exercise, strength and hypertrophy. Look for studies directly comparing different protocols in both groups.

## Subjective workout ratings

Collect readiness before the first checked set and perceived effort for the whole session in the summary. [Day et al.](https://pubmed.ncbi.nlm.nih.gov/15142026/) studied whole-session perceived effort in resistance exercise. [Strava's activity rating](https://support.strava.com/en-us/articles/15401767-perceived-exertion) is a product reference for an editable 1–10 scale. KCHLK allows immediate or retrospective entry and makes no claim of protocol equivalence.

The 1–5 readiness question is a product choice. A [review of single-item self-reports](https://pmc.ncbi.nlm.nih.gov/articles/PMC7534939/) describes limitations in team-sport settings. Neither answer measures muscle recovery or replaces set-level reserve and pain. Do not infer a missing rating, multiply it by workout time or use it to modify the schedule or weights.

The [resistance training monitoring review](https://pubmed.ncbi.nlm.nih.gov/33312273/) provides context for tracking reserve and perceived effort. [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) is a product reference for combining history and feedback. The [preview rules](program-engine.md#history-and-feedback) are experimental. Neither source validates our lookback, cutoffs or one-set change. Whole-session ratings cannot identify which exercise caused difficulty. Before expanding this feature, compare accepted and declined suggestions, subsequent reserve, perceived effort, readiness and actual session length. Account for self-selection and missing responses.

## Training blocks and repeated results

A [meta-analysis of periodized resistance training](https://pubmed.ncbi.nlm.nih.gov/35044672/) found a small strength advantage and no clear hypertrophy advantage when volume was equated. The selectable durations are planning conveniences. A [Delphi study](https://link.springer.com/article/10.1186/s40798-023-00633-0) describes individualized deloading and reduced volume. A [trial of a week off](https://pubmed.ncbi.nlm.nih.gov/38274324/) tested cessation, which differs from reducing working sets. These sources do not establish the thresholds in KCHLK.

The [monitoring review](https://pubmed.ncbi.nlm.nih.gov/33312273/) informs the use of recorded performance alongside reserve. Matching logs can reflect intentional maintenance, rounding or an unrecorded change in technique. [StrongLifts progression](https://support.stronglifts.com/article/71-progression) and [MacroFactor deload timing](https://help.macrofactorapp.com/en/articles/297-deload-first-cycle-or-last-cycle) provide product comparisons. KCHLK requires explicit confirmation and leaves load selection to the user.

During field review, ask whether identical results were intentional. Compare confirmed reductions with unchanged repeats, subsequent reserve, pain flags, readiness, effort and completion. Record selection bias and missing ratings. Check whether users can distinguish calendar progress from adherence and review their original plan without unintentionally increasing volume.

## Warm-up sets and plate loading

A [specific warm-up study](https://pmc.ncbi.nlm.nih.gov/articles/PMC7558980/) tested two sets of six at 40% and 80% of the training load for bench press and squat. This informed the short preset. The gradual 40/60/80% preset with 8/5/3 reps, rounding and extension to other lifts are product choices. Neither preset is an individualized prescription. [Hevy's calculator](https://www.hevyapp.com/features/warm-up-set-calculator/) informed the workout entry flow.

The [calculator](../src/training/warmup.ts) uses the selected working load. Barbell totals include the bar and any collar mass entered with it. Each pair puts one equal plate on each side. From the configured inventory, find a minimum-count combination using integer grams. Plate dimensions, sleeve length and equipment ratings are unknown. Check the physical setup. Other loads are multiples of the selected step starting from zero. Bodyweight, holds and assistance have no automatic ramp.

An unavailable working load requires a new choice. Warm-up targets round down, using the empty bar as the lower bound for a barbell. Omit zero, repeated and working loads. Add left and right rows for unilateral work. New rows have independent IDs, no planned attempts and no completion flags. They use free rest, remain editable and are excluded from working-set volume and progression. Extra warm-up time is not added to the program estimate.

## Supersets and drop sets

The [superset review](https://pubmed.ncbi.nlm.nih.gov/41118588/) and [drop-set meta-analysis](https://pubmed.ncbi.nlm.nih.gov/41920484/) provide research context. [Hevy's superset flow](https://www.hevyapp.com/features/what-are-supersets/) informed automatic switching. KCHLK offers manual grouping, with no prescribed pairing, percentage drop or automatic recommendation to train to failure.

[Set groups](../src/training/setGroups.ts) apply to free or planned drafts. Each superset round uses reciprocal set IDs across two distinct exercises. No timer starts between partners. The second completed set supplies the rest duration. Drop stages follow a weighted set in the same entry and require progressively lower positive loads. The last stage uses the anchor's rest. A recorded pain flag prevents automatic immediate switching from that set. Warm-ups and exercises logged separately by side cannot be grouped. Drop stages also exclude timed, bodyweight and assisted movements.

Every checked working row contributes recorded work, including each drop stage. This counting convention does not establish equivalent training stimulus. Additional stages cannot satisfy a planned attempt. A completed pair counts as one round. An unmatched result is retained as ordinary work. Grouped measurements remain in history but are excluded from ordinary progression comparisons. A template's duration estimate does not account for session-only edits.
