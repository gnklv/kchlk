import { restoreBackup } from "./recovery";
import { it, expect } from "vitest";
import { newGym } from "../../profile/gyms";
import { emptyProfile } from "../../profile/profile";
import { emptyJournal, finish } from "../../training/log";
import { applyProgram } from "../../programs/domain/program";
import { parseBackup, InvalidBackup, parseImport, type Backup } from "./backup";

function fixture(): Backup {
  let next = 0;
  const id = () => String(++next);
  const saved = applyProgram(
    emptyJournal(),
    {
      kind: "save",
      input: {
        name: "A",
        days: [1, 2].map(() => ({
          slots: [{ exerciseId: "forearmSidePlank", sets: 1, restSeconds: 30 }],
        })),
      },
    },
    id,
    1,
  )!;
  const [a, b] = saved.programs!.occurrences;
  const started = applyProgram(
    saved,
    { kind: "start", occurrenceId: a!.id },
    id,
    2,
  )!;
  Object.assign(started.draft[0]!.sets[0]!, { seconds: "30", done: true });
  expect(finish(started, 3)).toBe(true);
  const journal = applyProgram(
    started,
    { kind: "start", occurrenceId: b!.id },
    id,
    4,
  )!;
  journal.draft[0]!.sets[0]!.seconds = "12";
  return {
    format: "kchlk",
    version: 1,
    createdAt: 5,
    theme: "dark",
    locale: "en",
    revision: 4,
    profileRevision: 1,
    profile: { ...emptyProfile(), weights: [{ at: 5, kg: 80 }] },
    journal,
  };
}
it("round trips an active day, a partial session and personal settings", () => {
  const copy = fixture();
  expect(parseBackup(JSON.stringify(copy))).toEqual(copy);
});
it("preserves unknown and excluded abilities separately and rejects invalid backups", () => {
  const b = fixture();
  b.profile.training.capacity = { pronatedPullUp: 0, forearmPlank: 10 };
  expect(parseBackup(JSON.stringify(b)).profile.training.capacity).toEqual(
    b.profile.training.capacity,
  );
  for (const invalid of [
    { pushUp: -1 },
    { forearmPlank: 3601 },
    { pushUp: 1.5 },
    { barbellSquat: 10 },
    { pushUp: "3" },
    null,
    [],
  ]) {
    Object.assign(b.profile.training, { capacity: invalid });
    expect(() => parseBackup(JSON.stringify(b))).toThrow(InvalidBackup);
  }
});
it("allows removing planned sets from the draft", () => {
  const copy = fixture();
  copy.journal.draft = [];
  expect(parseBackup(JSON.stringify(copy))).toEqual(copy);
});
it("rejects legacy journal downloads, malformed JSON and unsupported versions", () => {
  for (const raw of [
    "{",
    "null",
    JSON.stringify(emptyJournal()),
    JSON.stringify({ ...fixture(), version: 2 }),
  ]) {
    expect(() => parseBackup(raw)).toThrow(InvalidBackup);
  }
});
it("rejects malformed profiles, identities, revisions and links before accessing storage", async () => {
  const corruptions: ((b: Backup) => void)[] = [
    (b) => (b.profile.weights[0]!.kg = -1),
    (b) => (b.profileRevision = 1.5),
    (b) => (b.revision = -1),
    (b) => (b.journal.sessions = []),
    (b) => (b.journal.sessions[0]!.program!.partial = false),
    (b) =>
      Object.assign(b.journal.sessions[0]!.entries[0]!.sets[0]!, {
        setId: "missing",
      }),
    (b) => b.journal.sessions.push(b.journal.sessions[0]!),
    (b) => (b.journal.programs!.occurrences[1]!.attempts![0]!.side = "right"),
    (b) => delete b.journal.programs,
  ];
  for (const corrupt of corruptions) {
    const broken = fixture();
    corrupt(broken);
    await expect(
      restoreBackup({
        file: { kind: "full", backup: broken },
        current: fixture(),
        expected: "",
      }),
    ).rejects.toBeInstanceOf(InvalidBackup);
  }
});

it("round trips paused rest and rejects dangling timer references", () => {
  const copy = fixture();
  const entry = copy.journal.draft[0]!;
  const set = entry.sets[0]!;
  set.done = true;
  copy.journal.live = {
    entryId: entry.entryId,
    startedAt: 4,
    pausedAt: 5,
    pausedMs: 0,
    freeRest: 90,
    rest: { endsAt: 30005, setId: set.setId },
  };
  expect(parseBackup(JSON.stringify(copy))).toEqual(copy);
  set.done = false;
  expect(() => parseBackup(JSON.stringify(copy))).toThrow(InvalidBackup);
});

it("round trips manual set credits and rejects invalid entries", () => {
  const backup = fixture();
  const slot = backup.journal.programs!.versions[0]!.days[0]!.slots[0]!;
  slot.credits = { obliques: "direct" };
  expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  slot.credits = { tricepsBrachii: "direct" };
  expect(() => parseBackup(JSON.stringify(backup))).toThrow(InvalidBackup);
});

it("round trips planned dates and rejects impossible calendar days", () => {
  const copy = fixture();
  const occurrence = copy.journal.programs!.occurrences[0]!;
  occurrence.plannedDate = { date: "2024-02-29", zone: "Europe/Moscow" };
  expect(parseBackup(JSON.stringify(copy))).toEqual(copy);
  occurrence.plannedDate.date = "2025-02-29";
  expect(() => parseBackup(JSON.stringify(copy))).toThrow(InvalidBackup);
});

it("preserves weekday constraints and rejects invalid availability", () => {
  const copy = fixture();
  const occurrence = copy.journal.programs!.occurrences[0]!;
  occurrence.plannedDate = {
    date: "2026-12-07",
    zone: "UTC",
    weekdays: [0, 2, 4],
  };
  expect(parseBackup(JSON.stringify(copy))).toEqual(copy);
  for (const days of [[], [0, 0], [7], [-1], [2.5]]) {
    occurrence.plannedDate.weekdays = days;
    expect(() => parseBackup(JSON.stringify(copy))).toThrow(InvalidBackup);
  }
});

it("round trips optional ratings independently of set feedback", () => {
  const data = fixture();
  data.journal.readiness = 1;
  Object.assign(data.journal.sessions[0]!, { readiness: 5, exertion: 10 });
  expect(parseBackup(JSON.stringify(data))).toEqual(data);
});
it.each([0, -1, 11, 2.5, null, "3"])(
  "rejects invalid workout ratings (%s)",
  (value) => {
    const data = fixture();
    Object.assign(data.journal.sessions[0]!, { exertion: value });
    expect(() => parseBackup(JSON.stringify(data))).toThrow(InvalidBackup);
    delete data.journal.sessions[0]!.exertion;
    Object.assign(data.journal, { readiness: value });
    expect(() => parseBackup(JSON.stringify(data))).toThrow(InvalidBackup);
  },
);

it("round trips gym inventory and preserved workout gym references", () => {
  const b = fixture();
  const gym = newGym("club", ["machine"]);
  gym.name = "Club";
  gym.loads.stack = "1,25";
  b.profile.gyms = [gym];
  b.profile.activeGymId = gym.id;
  b.journal.sessions[0]!.entries[0]!.gym = { id: "old", name: "Archived" };
  expect(parseBackup(JSON.stringify(b))).toEqual(b);
  gym.pairs[0] = -1;
  expect(() => parseBackup(JSON.stringify(b))).toThrow(InvalidBackup);
});

it("preserves draft, session and exercise notes and rejects corrupt settings", () => {
  const copy = fixture();
  copy.journal.note = "today";
  copy.journal.sessions[0]!.note = "last week";
  copy.profile.exerciseNotes = [{ id: "latPulldown", text: "pause" }];
  copy.profile.machineSetups = [
    {
      id: "latPulldown",
      station: "A",
      seat: "6",
      back: "B2",
      details: "short handle",
    },
  ];
  expect(parseBackup(JSON.stringify(copy))).toEqual(copy);
  for (const field of [copy.journal, copy.journal.sessions[0]!]) {
    const note = field.note!;
    field.note = "x".repeat(501);
    expect(() => parseBackup(JSON.stringify(copy))).toThrow(InvalidBackup);
    field.note = note;
  }
  copy.profile.machineSetups[0]!.station = "";
  expect(() => parseBackup(JSON.stringify(copy))).toThrow(InvalidBackup);
});

it("round-trips cycle creation dates and accepts legacy backups without them", () => {
  const copy = fixture();
  const state = copy.journal.programs!;
  state.currentCycleCreatedOn = "2026-01-02";
  expect(
    parseBackup(JSON.stringify(copy)).journal.programs?.currentCycleCreatedOn,
  ).toBe("2026-01-02");
  state.currentCycleCreatedOn = "2026-02-30";
  expect(() => parseBackup(JSON.stringify(copy))).toThrow(InvalidBackup);
  delete state.currentCycleCreatedOn;
  expect(
    parseBackup(JSON.stringify(copy)).journal.programs?.currentCycleCreatedOn,
  ).toBeUndefined();
});

it("recognizes journal-only and full files without downgrading malformed envelopes", () => {
  const b = fixture();
  expect(parseImport(JSON.stringify(b))).toEqual({ kind: "full", backup: b });
  expect(parseImport(JSON.stringify(b.journal))).toEqual({
    kind: "journal",
    journal: b.journal,
  });
  for (const invalid of [
    { ...b.journal, format: "kchlk" },
    { ...b.journal, version: 2 },
    { ...b.journal, profile: {} },
    { ...b.journal, sessions: [] },
    { ...b.journal, live: {} },
    { ...b.journal, programs: undefined },
  ])
    expect(() => parseImport(JSON.stringify(invalid))).toThrow(InvalidBackup);
});
