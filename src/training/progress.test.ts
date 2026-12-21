import { vi, beforeEach, afterEach, expect, it } from "vitest";
import { applyProgram, type ProgramCommand } from "../programs/domain/program";
import { emptyJournal, finish, validJournal } from "./log";
import { progress, respond } from "./progress";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(1000);
});
afterEach(() => {
  vi.useRealTimers();
});

const bench = "barbellBenchPress";
function free() {
  const j = emptyJournal();
  j.sessions = [
    [10, 9, 8],
    [10, 10, 9],
  ].map((reps, i) => ({
    id: "session" + i,
    finishedAt: i,
    entries: [
      {
        entryId: "entry" + i,
        id: bench,
        sets: reps.map((r, k) => ({ setId: i + "-" + k, reps: r, weight: 60 })),
      },
    ],
  }));
  return j;
}
function plan() {
  let n = 0;
  const allocate = () => "id" + ++n;
  let j = emptyJournal();
  function run(command: ProgramCommand) {
    j = applyProgram(j, command, allocate, n)!;
    expect(validJournal(j)).toBe(true);
  }
  run({
    kind: "save",
    input: {
      name: "A",
      days: [
        {
          slots: [
            {
              exerciseId: bench,
              sets: 2,
              restSeconds: 60,
              min: 6,
              max: 8,
              targetRir: 2,
            },
          ],
        },
      ],
    },
  });
  const revisionId = j.programs!.versions[0]!.revisionId;
  for (let i = 0; i < 3; i++) {
    run({ kind: "start", occurrenceId: j.programs!.occurrences.at(-1)!.id });
    if (i === 2) break;
    for (const s of j.draft[0]!.sets)
      Object.assign(s, {
        done: true,
        weight: "60",
        reps: "8",
        rir: 2,
        pain: false,
      });
    expect(finish(j, Date.now() - (6 - i * 3) * 86400000)).toBe(true);
    run({ kind: "repeat", revisionId });
  }
  return j;
}
it("counts two extra reps regardless of import order, excluding warmups", () => {
  const j = free();
  j.sessions[1]!.entries[0]!.sets.unshift({
    setId: "warm",
    weight: 20,
    reps: 20,
    warmup: true,
  });
  const snapshot = structuredClone(j);
  expect(progress(j, bench)?.series[0]?.values).toEqual([27, 29]);
  expect(progress(j, bench)?.action).toBe("repeat");
  expect(j).toEqual(snapshot);
});
const machine = "latPulldown";
const home = { id: "a", name: "Home" },
  club = { id: "b", name: "Club" };
function machines() {
  const j = emptyJournal();
  j.sessions = [home, club, home, undefined].map((gym, i) => ({
    finishedAt: 900 - i,
    entries: [
      {
        id: machine,
        entryId: "e" + i,
        gym,
        station: i === 2 ? "4" : "3",
        sets: [{ setId: "s" + i, reps: 10, weight: 65 - i * 10 }],
      },
    ],
  }));
  return j;
}
it("limits history to the selected gym by ID and keeps unassigned results separate", () => {
  const j = machines();
  expect(progress(j, machine, undefined, undefined, club)?.baseline).toBe(55);
  expect(
    progress(j, machine, undefined, undefined, { ...club, name: "Renamed" })
      ?.baseline,
  ).toBe(55);
  expect(
    progress(j, machine, undefined, undefined, { ...club, id: "new" }),
  ).toBeUndefined();
  expect(progress(j, machine)?.baseline).toBe(35);
  expect(progress(free(), bench, undefined, undefined, club)?.baseline).toBe(
    60,
  );
});
it("uses the draft gym and actual machine before picking a prior load", () => {
  const j = machines();
  const entry = {
    id: machine,
    gym: home,
    station: " 4 ",
    entryId: "d",
    sets: [{ setId: "s", weight: "", reps: "", done: false }],
  } as const;
  j.draft.push({ ...entry, sets: [...entry.sets] });
  const e = j.draft[0]!;
  expect(progress(j, machine, undefined, undefined, club)?.baseline).toBe(45);
  expect(progress(j, machine, e)?.baseline).toBe(45);
  e.station = "Other";
  expect(progress(j, machine, e)).toBeUndefined();
  delete e.station;
  expect(respond(j, e, { response: "repeat" })).toBe(false);
  e.station = "3";
  expect(respond(j, e, { response: "repeat" })).toBe(true);
  expect(e.sets[0]!.weight).toBe("65");
});
it("reports load at identical reps without treating more assistance as a gain", () => {
  const j = emptyJournal();
  const id = "assistedNeutralPullUp";
  j.sessions = [20, 25].map((assistanceKg, i) => ({
    finishedAt: i,
    entries: [
      {
        id,
        entryId: "e" + i,
        station: "A",
        sets: [{ setId: "s" + i, reps: 8, assistanceKg }],
      },
    ],
  }));
  expect(progress(j, id)).toMatchObject({
    loadChange: { before: 20, after: 25 },
    action: "different",
  });
  j.sessions[1]!.entries[0]!.station = "B";
  expect(progress(j, id)?.loadChange).toBeUndefined();
  expect(progress(j, id)?.action).toBe("station");
  delete j.sessions[1]!.entries[0]!.station;
  expect(progress(j, id)?.baseline).toBeUndefined();
});
it("tracks hold duration on each side separately without filling an absent side", () => {
  const j = emptyJournal();
  const id = "forearmSidePlank";
  j.sessions = [0, 1].map((i) => ({
    finishedAt: i,
    entries: [
      {
        id,
        entryId: "e" + i,
        sets: [
          { setId: "L" + i, seconds: 15 + i, side: "left" },
          { setId: "R" + i, seconds: 20 - i, side: "right" },
        ],
      },
    ],
  }));
  expect(progress(j, id)?.series.map((s) => s.values)).toEqual([
    [15, 16],
    [20, 19],
  ]);
  j.sessions[1]!.entries[0]!.sets.pop();
  expect(progress(j, id)?.series).toEqual([{ side: "left", values: [16] }]);
  expect(progress(j, id)?.baseline).toBeUndefined();
});
it("blocks ambiguous, unknown and changed measurements", () => {
  const j = free();
  const entries = j.sessions[1]!.entries;
  entries.push({ ...entries[0]!, entryId: "duplicate" });
  expect(progress(j, bench)?.action).toBe("ambiguous");
  entries.pop();
  entries[0]!.basis = "totalBarbell/both/2";
  expect(progress(j, bench)?.action).toBe("changed");
  delete entries[0]!.basis;
  entries[0]!.id = "singleArmDumbbellRow";
  expect(progress(j, "singleArmDumbbellRow")?.action).toBe("side");
});
it("only offers a step check after comparable complete exposures with explicit feedback", () => {
  const j = plan();
  const entry = j.draft[0]!;
  const result = () => progress(j, bench, entry);
  expect(result()?.action).toBe("check");
  const set = j.sessions[0]!.entries[0]!.sets[0]!;
  set.rir = undefined;
  expect(result()?.action).toBe("effort");
  set.rir = 0;
  expect(result()?.action).toBe("review");
  set.rir = 2;
  set.pain = undefined;
  expect(result()?.action).toBe("confirm");
  set.pain = true;
  expect(result()?.action).toBe("pain");
  expect(respond(j, entry, { response: "repeat" })).toBe(false);
  set.pain = false;
  set.reps = 7;
  expect(result()?.action).toBe("raise");
  set.reps = 5;
  expect(result()?.action).toBe("review");
});
it("does not apply a suggested weight from two planned logs on one date", () => {
  const j = plan(),
    e = j.draft[0]!;
  const now = new Date(2026, 11, 22, 16);
  vi.setSystemTime(now);
  j.sessions[0]!.finishedAt = now.getTime();
  j.sessions[1]!.finishedAt = new Date(2026, 11, 22, 9).getTime();
  expect(progress(j, bench, e)?.action).toBe("sameDay");
  expect(respond(j, e, { response: "repeat" })).toBe(false);
  expect(e.sets[0]!.weight).toBe("");
  j.sessions[1]!.finishedAt = new Date(2026, 11, 21, 20).getTime();
  expect(progress(j, bench, e)?.action).toBe("recovery");
  vi.setSystemTime(new Date(2026, 11, 24, 12));
  expect(progress(j, bench, e)?.action).toBe("check");
});
it("never reuses a partial workout or bridges a skipped cycle", () => {
  const j = plan();
  const session = j.sessions[0]!;
  session.program!.partial = true;
  expect(progress(j, bench)?.action).toBe("partial");
  session.program!.partial = false;
  j.programs!.occurrences.at(-1)!.cycle++;
  expect(progress(j, bench, j.draft[0])?.action).toBe("gap");
});
it("keeps the source, decision and actuals distinct, even after a manual correction", () => {
  const j = plan();
  const e = j.draft[0]!;
  expect(respond(j, e, { response: "custom", weight: "-2" })).toBe(false);
  expect(respond(j, e, { response: "custom", weight: "62,5" })).toBe(true);
  expect(e.sets.map((s) => s.weight)).toEqual(["62,5", "62,5"]);
  expect(e.sets.every((s) => !s.done && s.reps === "")).toBe(true);
  Object.assign(e.sets[0]!, { weight: "61", reps: "7", done: true });
  expect(finish(j, 10)).toBe(true);
  const saved = j.sessions[0]!.entries[0]!;
  expect(saved.decision).toMatchObject({
    policy: "repeat-v6",
    baseline: 60,
    chosen: 62.5,
    response: "custom",
    reason: "check",
  });
  expect(saved.decision?.sourceSets).toHaveLength(4);
  expect(saved.decision?.sourceSessions).toHaveLength(2);
  expect(saved.sets[0]!.weight).toBe(61);
  expect(validJournal(JSON.parse(JSON.stringify(j)))).toBe(true);
});
it("does not overwrite user input or reapply dismissed suggestions", () => {
  const j = plan();
  const entry = j.draft[0]!;
  entry.sets[0]!.weight = "72";
  expect(respond(j, entry, { response: "repeat" })).toBe(false);
  expect(entry.sets[1]!.weight).toBe("");
  expect(entry.sets[0]!.weight).toBe("72");
  expect(progress(j, bench, entry)?.action).toBe("different");
  expect(respond(j, entry, { response: "dismiss" })).toBe(false);
  entry.sets[0]!.weight = "";
  expect(respond(j, entry, { response: "dismiss" })).toBe(true);
  expect(respond(j, entry, { response: "custom", weight: "22" })).toBe(false);
  expect(entry.sets[0]!.weight).toBe("");
});

it("holds back after a revision changes the target, or when prior effort is unknown", () => {
  const j = plan();
  const e = j.draft[0]!;
  const state = j.programs!;
  const base = state.versions[0]!;
  const days = structuredClone(base.days);
  days[0]!.slots[0]!.max = 10;
  const edited = applyProgram(
    j,
    { kind: "save", baseId: base.revisionId, input: { name: "Updated", days } },
    () => "new-revision",
    20,
  )!;
  expect(progress(edited, bench)?.action).toBe("dose");
  expect(progress(edited, bench, e)?.action).toBe("check");
  delete base.days[0]!.slots[0]!.targetRir;
  expect(progress(j, bench, e)?.action).toBe("reserve");
  base.days[0]!.slots[0]!.targetRir = 2;
  delete j.sessions[1]!.entries[0]!.basis;
  expect(progress(j, bench, e)?.action).toBe("changed");
});

it("copies only the load in a free draft with fewer sets and respects pain in the current draft", () => {
  const j = free();
  const e = {
    entryId: "today",
    id: bench,
    sets: [{ setId: "blank", weight: "", reps: "", done: false }],
  } as const;
  j.draft.push({ ...e, sets: [{ ...e.sets[0] }] });
  const draft = j.draft[0]!;
  draft.sets[0]!.pain = true;
  expect(respond(j, draft, { response: "repeat" })).toBe(false);
  delete draft.sets[0]!.pain;
  expect(respond(j, draft, { response: "repeat" })).toBe(true);
  expect(draft.sets).toEqual([{ ...e.sets[0], weight: "60" }]);
});

it("keeps history but refuses stale or future weights at response time", () => {
  const j = plan(),
    entry = j.draft[0]!;
  expect(progress(j, bench, entry)?.baseline).toBe(60);
  for (const time of [120 * 86400000, j.sessions[0]!.finishedAt - 1]) {
    vi.setSystemTime(time);
    expect(progress(j, bench, entry)).toMatchObject({
      action: "stale",
      baseline: undefined,
      series: [{ values: [16, 16] }],
    });
    expect(respond(j, entry, { response: "repeat" })).toBe(false);
    expect(entry.sets[0]!.weight).toBe("");
  }
});

it("checks current readiness and recent muscle work only for the active prescription", () => {
  const j = plan();
  const entry = j.draft[0]!;
  const hint = () => progress(j, bench, entry);
  j.readiness = 2;
  expect(hint()).toMatchObject({ action: "readiness", baseline: undefined });
  expect(progress(j, bench)?.action).toBe("check");
  expect(respond(j, entry, { response: "repeat" })).toBe(false);
  j.readiness = 3;
  expect(hint()?.action).toBe("check");
  const extra = free().sessions[0]!;
  extra.id = "extra";
  extra.finishedAt = Date.now() - 86400000;
  extra.entries[0]!.id = "barbellSquat";
  j.sessions.unshift(extra);
  expect(hint()?.action).toBe("check");
  extra.entries[0]!.id = "dumbbellBenchPress";
  expect(hint()).toMatchObject({ action: "recovery", baseline: undefined });
  expect(respond(j, entry, { response: "repeat" })).toBe(false);
  extra.finishedAt -= 86400000;
  expect(hint()?.action).toBe("check");
  extra.entries[0]!.sets.forEach((s) => (s.rir = 1));
  expect(hint()?.action).toBe("recovery");
  extra.finishedAt -= 86400000;
  expect(hint()?.action).toBe("check");
});
