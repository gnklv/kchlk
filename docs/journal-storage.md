# Local workout journal

The journal is local to one browser origin. There is no cloud sync. IndexedDB stores application data only. The production service worker caches application files separately.

## Storage contract

The application writes through JournalRepository. The Vue composable publishes optimistic draft input and queues immutable snapshots in order. It waits for earlier writes before finishing. A session appears in history only after the database transaction completes. An interrupted or failed finish leaves the last committed draft intact.

### Command and transaction boundaries

- [Draft actions](../src/training/draftActions.ts) validate edits, copy the active draft and reconcile the live clock. Each accepted edit publishes one optimistic snapshot. The previous snapshot stays valid while its write is pending.
- [Journal commands](../src/training/journalCommands.ts) prepare program changes, history repeats and completion. Each accepted command returns the proposed journal and one matching draft write. The handler receives a timestamp and an ID generator. It never opens storage or updates Vue state.
- [useJournal](../src/training/useJournal.ts) owns the queue, revision, refresh subscription and error recovery. It waits for pending edits before preparing a command. In persistent mode it publishes the proposed journal only after the repository accepts the expected revision. A rejected command produces no write. A failed commit leaves the previous journal visible.

### Database `kchlk`, schema version 4

| Store | Key | Data |
| --- | --- | --- |
| meta | legacyImport | Local workspace ID, source fingerprint if available and imported session count |
| meta | Workspace ID | Favorites and catalog layout |
| profiles | Workspace ID | Profile, training preferences, model override, dated body weights and independent revision (added in v2) |
| programs | Workspace ID | Program revisions, scheduled days, pinned attempts and outcomes (added in v4) |
| drafts | Workspace ID | One active draft, optional live workout and monotonic revision |
| sessions | Auto-incremented sequence | Completed workout with stable random ID, workspace, original finish time and entries |

The sequence preserves insertion order even when timestamps collide. Indexes support lookup by workspace and enforce unique session IDs within a workspace. The repository reads all history on open. A draft-only write records its revision and the revision since which sessions and programs have stayed unchanged. The marker is optional and local to IndexedDB. History edits, completions and program writes clear it. An undo or older writer can leave a marker for a different revision, which the reader ignores.

Refreshes read preferences and the active draft in one transaction. The repository reuses validated sessions and programs only for the same connection, workspace and history revision. Unchanged preferences and revision preserve the snapshot identity. Changed snapshots still undergo full validation, including identity collisions across the draft and completed sets. Overlapping refresh requests share one trailing read. Editing a set writes only the active draft. Theme and language remain in localStorage.

Version 2 adds only the profiles store. Existing session IDs, draft revisions and import markers remain untouched. Profile saves compare the expected profile revision and use a separate transaction and notification channel. Journal recovery downloads do not include profile data.

Live state shares the draft revision and backup. It records the focused entry ID, start time, accumulated pauses, optional pause time, free rest preference and optional deadline linked to a checked set. The UI recomputes the countdown from wall time after backgrounding or reload. Clock ticks never write to storage. Finishing clears live state atomically and snapshots elapsed seconds excluding pauses. Older sessions have no inferred duration. Summaries count work reps and timed holds separately and exclude warm-ups from both.

Session ratings are optional within v4 and backup format 1. The draft owns readiness (1–5) until completion moves it into the saved session. Emptying the draft clears readiness. A repeat starts without inherited ratings. The workout effort rating (1–10) is an editable annotation. The repository locates the session by workspace and stable ID, updates only this field and increments the shared draft revision in one transaction. This preserves the session sequence key, active workout and pinned program results. Missing answers stay absent. Invalid scores fail backup validation.

Progress fields are optional within v4. Existing records require no store migration. Set feedback distinguishes a missing rating from zero reserve or an explicit absence of pain. A completed entry snapshots its load basis, side convention and planning revision. Unversioned historical records can supply descriptive observations but cannot authorize a step check. Machine labels and decisions travel with draft entries. A response records its policy, reason, source session and set IDs, prior load and optional custom choice. It survives reload and is archived with the entry only if at least one set is saved. Discarded drafts have no separate decision log.

Version 4 adds an initially empty programs store. Workspaces with no program need no backfill. Program changes and draft edits share the same revision. Starting a day reserves a session ID and writes the schedule and blank draft in one transaction. Finishing rechecks the expected outcome against the stored draft and pinned attempts, inserts the session, closes the day and clears the draft atomically. An identical retry succeeds while that commit remains current. Any different payload or later revision conflicts. See [write validation](../src/platform/storage/programWrite.ts).

Version 3 adds stable identities to drafts and history in place. The version-change transaction scans both stores, preserves existing IDs and assigns missing ones. Session sequence keys, draft revisions, checked flags, raw inputs, profile data and import markers stay unchanged. A malformed row or identity collision aborts the whole upgrade. See [identity migration](../src/platform/storage/migrateIdentities.ts).

## Exercise, entry and set identity

- `entry.id` is the exercise variant used for the catalog, measurement rules, technique and history filtering. It can repeat within a workout.
- `entry.entryId` addresses one occurrence. Catalog navigation reopens the first matching card. Explicit repeat inserts a fresh card at the top.
- `set.setId` identifies a single attempt. Editing and deleting require a matching entry and set. Stale events are ignored. An array position is only a display number.
- Both IDs are allocated at creation and follow checked sets into history. Each ID type must be unique across the workspace draft and history. Only import and upgrade readers accept missing identities.

## Upgrades

Schema upgrades run in ascending order during versionchange. Add new steps to the migration list, never rewrite a shipped step. Old connections close when a new version is requested. If an upgrade is blocked, close other tabs and retry.

## Import and recovery

At first open, read and validate `kchlk.journal.v1`. Assign missing session, entry and set IDs. Store preferences, raw draft strings, completed flags, history and the import marker in one readwrite transaction. Check the marker inside the transaction to serialize simultaneous first launches. Never update or delete the old key. The legacy copy is a snapshot, not a current backup. A later change to the original is flagged on reopening when SHA-256 is available. It is not imported twice.

An unreadable source prevents automatic migration. Download the original when possible, correct the source and retry. A temporary session is an explicit opt-in and never writes to either journal. The temporary and conflict downloads contain a journal without the profile. Import them through Settings after storage is available. Raw legacy files without stable IDs still require migration.

Each draft write checks its expected revision inside the transaction. A conflict freezes the current in-memory journal, blocks further edits and invalidates any pending pause checkpoint in that tab. Download a journal-only copy for recovery before confirming a reload. The conflicting queue is discarded only after the saved snapshot has been read successfully. A failed read keeps the local copy available. Closing the tab can still lose unsaved input. Other write failures retain pending edits for retry. After a failed finish, retry storage and confirm the finish again. Independent favorite changes use a transactional read-modify-write. BroadcastChannel and focus events trigger refreshes. Notifications are not needed for revision checks.

## Gym profiles

The profile optionally stores gyms and an active gym ID. These fields use the existing profile revision and full backup format. The active ID must refer to a saved gym. Older profiles use general equipment preferences and device-local calculator settings.

The first exercise pins a gym ID and display name to the draft. Later entries inherit that reference through completion. Renaming or removing a gym leaves historical names intact. Equipment settings resolve by ID and fall back to general settings if the gym was removed. Repeating a workout uses the selected gym and drops machine labels when changing gyms.

Draft creation from the catalog, history or a planned day is disabled while the gym selection is being saved. Switching gyms is also disabled during journal writes.

Machine and cable loads require a matching gym ID and station label for comparison. Unassigned entries retain their own history. Free weights remain comparable across gyms, and pain feedback remains relevant across locations.

## Full backups

[Backup format v1](../src/platform/storage/backup.ts) serializes the persisted journal, program versions and occurrences, feedback, profile, measurement history, theme and locale. Export reads all IndexedDB stores in one transaction. Backup files contain personal information in plain JSON. Files are processed locally. The UI disables full backup operations during pending writes and temporary mode. Initial journal and profile read failures expose the recovery path in Settings.

Restore validates the format, IDs, recorded sets, program links and profile before preview. Confirmation replaces the destination workspace. A single read-write transaction reads the current snapshot again and aborts on changes since preview, including favorites and layout. It preserves the destination workspace ID and legacy import marker, rebuilds session order, replaces drafts and programs and advances local draft and profile revisions. Tabs are notified after commit. Theme and locale use the existing best-effort localStorage writes outside that transaction. A browser that blocks localStorage may forget those two settings.

## Emergency import and undo

[Recovery transactions](../src/platform/storage/recovery.ts) read the destination directly from the active marker. The preview distinguishes a full v1 file from a current journal-only file. Both pass the same journal, ID and program-link checks. A malformed backup envelope cannot be downgraded to a journal. Journal-only import preserves the destination profile and its revision, theme and locale.

If a raw read succeeds but the existing data fails validation, only a full file is eligible for emergency recovery with a separate confirmation. A failed IndexedDB request blocks the operation. If invalid legacy data prevented first initialization, recovery can create the workspace marker without modifying the legacy source. A blocked database, a damaged workspace marker or a failed schema upgrade must be resolved before importing.

The transaction rechecks the preview against stored data, saves one local recovery point in meta under `lastRestore`, replaces the data and reads it back for validation before commit. A failure rolls the entire transaction back. Undo checks the recovery point ID, workspace, revisions, favorites and layout. It restores previous data and advances valid revisions to prevent stale writes. It can intentionally return the app to an unreadable state after a warning. Each successful journal or profile edit deletes the previous recovery point within the edit transaction. Another import replaces the single point. Keep a separate copy outside the browser.

## Browser checks

Use a disposable origin or browser profile and preserve real user data.

1. Seed the legacy key with a decimal comma, a partially entered weight, checked and unchecked sets, two sessions sharing a timestamp, favorites and list layout. Open two tabs together. Verify order, unique IDs, unchanged source and a single import after refresh.
2. Edit a draft, reload, finish and reload again. Verify a single new session with only checked sets and an empty draft.
3. Submit two writes for the same draft revision. Exactly one should succeed. Force a duplicate session ID on completion. The unique index should abort both the insert and the draft clear.
4. Upgrade an existing v2 database. Repeat an exercise, add a second set, delete its first set, reload and finish. Verify both cards retain their own measurements and IDs in history. Verify a malformed session rolls back the database version and all draft changes.
5. Try malformed legacy JSON and denied storage. Verify an explicit warning, recovery controls and access to temporary mode. Confirm the original stays unchanged.

6. Export a profile with body weights, a completed session and an active program draft. Restore on a fresh origin and compare all fields except local revisions and creation time.
7. Reject a malformed file and a duplicate session ID. Change a draft in another tab after preview. Confirm replacement is refused and the newer draft survives.
8. With a production build, wait for offline readiness, close the tab, stop the server and open an unseen exercise. Log a workout and restore a full backup offline. Test a new release with an active draft and verify the upgrade waits for all old clients to close.

## Set group metadata

Draft and completed sets can carry an optional reciprocal `pair` set ID or a `drop: true` flag. The draft write includes group edits and timer state under the existing journal revision. No new store is required. Removing or replacing a pending partner clears dangling links. Completing part of a round preserves the logged measurement without a broken reference. A repeated session remaps paired IDs to the newly allocated sets and clears links to omitted exercises. Drop stages keep their order with blank measurements. Program versions and planned attempt IDs remain independent of these draft-only grouping choices.

## Personal notes

The optional profile arrays `exerciseNotes` and `machineSetups` use the profile revision. Each exercise has one shared cue. A setup belongs to the exercise, the pinned gym ID (or no gym) and a trimmed, case-sensitive station label. Renaming a gym preserves its setups. Deleting it removes them without changing historical entries. Setups show current preferences and are not historical snapshots.

The draft and session each support an optional `note` of up to 500 UTF-16 code units. Draft edits share the journal revision. Finishing transfers the note to the session atomically. Repeating starts with a blank note. Editing a completed note uses the session ID and the same revision guard as effort edits. Existing backups remain valid. Exported JSON includes personal notes in plain text.

## Single-arm curl compatibility

The standing dumbbell curl keeps its exercise ID. New free sets require a working arm. New plans count sets per arm and alternate left and right. A saved pre-arm slot has the per-dumbbell load basis and no side convention. Starting, repeating, advancing or restoring it preserves the original total. Choose a side on each pending attempt. Finishing binds that choice to the matching attempt. Editing the old prescription asks for confirmation before converting to counts per arm.

Existing checked curls may be finished with an unknown side. Historical supersets and drops remain readable. Unknown sides stay in history and session totals, outside arm-specific records, trends, recovery and load hints. Repeating the historical workout leaves those sets blank for explicit arm selection. The previous per-dumbbell basis is recognized as legacy only for this movement. No data rewrite is required.
