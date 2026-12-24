import { it, expect } from "vitest";
import { applyProgram } from "./program";
import {
  earlyStartImpact,
  recoveryNotice,
  suggestDates,
  type ScheduleOptions,
} from "./autoSchedule";
import { emptyJournal, finish, type Session } from "../../training/log";
import type { ExerciseId } from "../../exercises/library";

const monday = "2026-12-07";
const now = new Date(2026, 11, 7, 12).getTime();
const all: ScheduleOptions = {
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  nextWeek: false,
  replaceDates: false,
};
const squat = "barbellSquat";
const press = "barbellBenchPress";
let seq = 0;
const id = () => String(++seq);
function plan(...ids: ExerciseId[]) {
  const journal = applyProgram(
    emptyJournal(),
    {
      kind: "save",
      input: {
        name: "A",
        days: ids.map((exerciseId) => ({
          slots: [{ exerciseId, sets: 1, restSeconds: 60 }],
        })),
      },
    },
    id,
    now,
  )!;
  const state = journal.programs!;
  const preview = (options = all) =>
    suggestDates(state, journal.sessions, monday, options);
  return { journal, state, preview };
}
const dates = (items: ReturnType<typeof suggestDates>) =>
  items.map((d) => d.date);

it("spaces the same targets across different lifts and allows unrelated sessions back to back", () => {
  const { preview } = plan(press, "dumbbellBenchPress", squat);
  const items = preview();
  expect(dates(items)).toEqual([monday, "2026-12-09", "2026-12-10"]);
  expect(items[1]!.rest).toEqual(["pectoralisMajor", "tricepsBrachii"]);
  expect(items[2]!.rest).toEqual([]);
});
it("includes manually targeted secondary muscles without turning every helper into a constraint", () => {
  const { state, preview } = plan("latPulldown", "dumbbellBicepsCurl");
  expect(preview()[1]!.date).toBe("2026-12-08");
  state.versions[0]!.days[0]!.slots[0]!.credits = { bicepsBrachii: "direct" };
  expect(preview()[1]).toMatchObject({
    date: "2026-12-09",
    rest: ["bicepsBrachii"],
  });
});
it("uses only available weekdays across weeks, years and leap days", () => {
  const { state, preview } = plan(squat, squat, squat);
  expect(dates(preview({ ...all, weekdays: [0], nextWeek: true }))).toEqual([
    "2026-12-14",
    "2026-12-21",
    "2026-12-28",
  ]);
  expect(
    dates(suggestDates(state, [], "2026-12-31", { ...all, weekdays: [0, 6] })),
  ).toEqual(["2027-01-03", "2027-01-10", "2027-01-17"]);
  expect(dates(suggestDates(state, [], "2024-02-27", all))).toEqual([
    "2024-02-27",
    "2024-02-29",
    "2024-03-02",
  ]);
  for (const weekdays of [[], [-1], [7], [1.2]])
    expect(preview({ ...all, weekdays })).toEqual([]);
});
it("keeps fixed dates, checks recovery on both sides and honors explicit replanning", () => {
  const { state, preview } = plan(squat, squat, squat);
  const pinned = state.occurrences[1]!;
  pinned.plannedDate = { date: "2026-12-09", zone: "UTC" };
  expect(dates(preview())).toEqual([monday, "2026-12-11"]);
  pinned.plannedDate.date = "2026-12-08";
  expect(preview()).toEqual([]);
  expect(dates(preview({ ...all, replaceDates: true }))).toEqual([
    monday,
    "2026-12-09",
    "2026-12-11",
  ]);
  expect(pinned.plannedDate.date).toBe("2026-12-08");
});
it("respects actual work from the journal, excluding warm-ups", () => {
  const { journal, preview } = plan(squat);
  const session: Session = {
    finishedAt: now - 86400000,
    entries: [
      {
        entryId: "entry",
        id: squat,
        sets: [{ setId: "set", weight: 45, reps: 8 }],
      },
    ],
  };
  journal.sessions.push(session);
  expect(preview()[0]!.date).toBe("2026-12-08");
  session.finishedAt = now;
  expect(preview()[0]!.date).toBe("2026-12-09");
  session.entries[0]!.sets[0]!.warmup = true;
  expect(preview()[0]!.date).toBe(monday);
});
it("never rewrites skipped, running or completed days and uses saved direct work", () => {
  const { journal, state } = plan("latPulldown", press, "dumbbellBicepsCurl");
  state.versions[0]!.days[0]!.slots[0]!.credits = { bicepsBrachii: "direct" };
  const skipped = applyProgram(
    journal,
    { kind: "skip", occurrenceId: state.occurrences[1]!.id },
    id,
    now,
  )!;
  const running = applyProgram(
    skipped,
    { kind: "start", occurrenceId: state.occurrences[0]!.id },
    id,
    now,
  )!;
  expect(suggestDates(running.programs!, [], monday, all)).toEqual([]);
  Object.assign(running.draft[0]!.sets[0]!, {
    weight: "30",
    reps: "8",
    done: true,
  });
  expect(finish(running, now)).toBe(true);
  expect(
    dates(suggestDates(running.programs!, running.sessions, monday, all)),
  ).toEqual(["2026-12-09"]);
});
it("rechecks the entire preview before applying and rejects stale or invalid dates atomically", () => {
  const { journal, state, preview } = plan(press, squat);
  const command = {
    kind: "autoSchedule" as const,
    preview: preview(),
    zone: "Europe/Moscow",
    options: all,
  };
  const saved = applyProgram(journal, command, id, now)!;
  expect(saved.programs!.occurrences.map((o) => o.plannedDate)).toEqual(
    [monday, "2026-12-08"].map((date) => ({
      date,
      zone: command.zone,
      weekdays: all.weekdays,
    })),
  );
  expect(applyProgram(journal, command, id, now + 86400000)).toBeUndefined();
  expect(
    applyProgram(journal, { ...command, zone: "" }, id, now),
  ).toBeUndefined();
  command.preview[1]!.date = "2026-12-10";
  expect(applyProgram(journal, command, id, now)).toBeUndefined();
  expect(state.occurrences.every((o) => !o.plannedDate)).toBe(true);
});

it("extends the interval only after a high effort dose for the same muscle", () => {
  const { state, preview } = plan(press, squat, "dumbbellBenchPress");
  const slot = state.versions[0]!.days[0]!.slots[0]!;
  slot.sets = 3;
  for (const rir of [undefined, 2, 3]) {
    slot.targetRir = rir;
    expect(dates(preview())).toEqual([monday, "2026-12-08", "2026-12-09"]);
  }
  slot.targetRir = 1;
  expect(dates(preview())).toEqual([monday, "2026-12-08", "2026-12-10"]);
  expect(preview()[2]!.extended[0]).toMatchObject({
    muscle: "pectoralisMajor",
    sets: 3,
    hard: 3,
    date: monday,
  });
  slot.targetRir = 0;
  slot.sets = 2;
  expect(preview()[2]!.date).toBe("2026-12-09");
});

it("sums daily volume across exercises but only delays overlapping targets", () => {
  const { state, preview } = plan(squat, "seatedMachineLegExtension");
  const day = state.versions[0]!.days[0]!;
  day.slots[0]!.sets = 4;
  day.slots.push({
    ...day.slots[0]!,
    slotId: "extra",
    exerciseId: "seatedMachineLegExtension",
    sets: 3,
  });
  expect(preview()[1]!.date).toBe("2026-12-09");
  day.slots[1]!.sets = 4;
  expect(preview()[1]!.extended).toEqual([
    { date: monday, muscle: "quadriceps", sets: 8, rated: 0, hard: 0 },
  ]);
  expect(preview()[1]!.date).toBe("2026-12-10");
});

it("checks the workload of the earlier day on either side of a fixed date", () => {
  const { state, preview } = plan(press, press);
  state.occurrences[1]!.plannedDate = { date: "2026-12-09", zone: "UTC" };
  const days = state.versions[0]!.days;
  days[1]!.slots[0]!.sets = 8;
  expect(dates(preview())).toEqual([monday]);
  days[0]!.slots[0]!.sets = 8;
  expect(preview()).toEqual([]);
  delete state.occurrences[1]!.plannedDate;
  state.occurrences[0]!.plannedDate = { date: monday, zone: "UTC" };
  expect(dates(preview())).toEqual(["2026-12-10"]);
  state.occurrences[0]!.plannedDate.date = "2026-12-06";
  expect(dates(preview())).toEqual([monday]);
});

it("combines logged work across sessions two days back and excludes warm-ups", () => {
  const { journal, preview } = plan(press);
  for (let i = 0; i < 2; i++) {
    journal.sessions.push({
      finishedAt: new Date(2026, 11, 5, 10 + i).getTime(),
      entries: [
        {
          entryId: id(),
          id: press,
          sets: [0, 1].map((rir) => ({
            rir,
            weight: 40,
            reps: 10,
            setId: id(),
          })),
        },
      ],
    });
  }
  expect(preview()[0]!.date).toBe("2026-12-08");
  const sets = journal.sessions[0]!.entries[0]!.sets;
  sets[0]!.warmup = true;
  expect(preview()[0]!.extended[0]).toMatchObject({ sets: 3, hard: 3 });
  delete sets[1]!.rir;
  expect(preview()[0]!.date).toBe(monday);
});

it("uses logged effort instead of target effort for completed workouts", () => {
  const { journal, state } = plan(press, press);
  Object.assign(state.versions[0]!.days[0]!.slots[0]!, {
    sets: 3,
    targetRir: 0,
  });
  const running = applyProgram(
    journal,
    { kind: "start", occurrenceId: state.occurrences[0]!.id },
    id,
    now,
  )!;
  for (const set of running.draft[0]!.sets)
    Object.assign(set, { done: true, weight: "60", reps: "6" });
  expect(finish(running, now)).toBe(true);
  const preview = () =>
    suggestDates(running.programs!, running.sessions, monday, all);
  expect(dates(preview())).toEqual(["2026-12-09"]);
  for (const set of running.sessions[0]!.entries[0]!.sets) set.rir = 1;
  expect(dates(preview())).toEqual(["2026-12-10"]);
});

function afterPress(...exercises: ExerciseId[]) {
  const { state, journal } = plan(...exercises);
  journal.sessions.push({
    finishedAt: now,
    entries: [
      {
        id: press,
        entryId: id(),
        sets: [0, 1, 0].map((rir) => ({
          weight: 50,
          reps: 7,
          rir,
          setId: id(),
        })),
      },
    ],
  });
  const notice = (today = monday) =>
    recoveryNotice(state, journal.sessions, today, state.occurrences[0]!.id);
  return { state, notice, journal };
}
it("offers a later workout based on actual work and drops the notice once the date fits", () => {
  const { notice, state } = afterPress("dumbbellBenchPress", squat);
  const day = state.occurrences[0]!;
  const original = structuredClone(state);
  expect(notice()).toEqual({
    earliest: "2026-12-10",
    suggested: "2026-12-10",
    muscles: ["pectoralisMajor", "tricepsBrachii"],
  });
  expect(state).toEqual(original);
  day.plannedDate = { date: "2026-12-09", zone: "UTC" };
  expect(notice("2026-12-09")?.suggested).toBe("2026-12-10");
  expect(notice("2026-12-10")).toBeUndefined();
  day.plannedDate.date = "2026-12-10";
  expect(notice()).toBeUndefined();
  expect(afterPress(squat).notice()).toBeUndefined();
});
it("respects selected weekdays, program order and recovery before later bookings", () => {
  const { state, notice } = afterPress(press, press);
  state.occurrences[0]!.plannedDate = {
    date: "2026-12-09",
    zone: "UTC",
    weekdays: [0, 2, 4],
  };
  expect(notice()?.suggested).toBe("2026-12-11");
  state.occurrences[1]!.plannedDate = { date: "2026-12-12", zone: "UTC" };
  expect(notice()).toMatchObject({
    earliest: "2026-12-10",
    suggested: undefined,
  });
  state.occurrences[1]!.plannedDate.date = "2026-12-13";
  expect(notice()?.suggested).toBe("2026-12-11");
});
it("ignores completed and in-progress workouts and combines separate training days", () => {
  const { state, notice, journal } = afterPress(press);
  journal.sessions.push({
    ...journal.sessions[0]!,
    finishedAt: new Date(2026, 11, 6, 12).getTime(),
  });
  expect(notice()?.muscles).toEqual(["pectoralisMajor", "tricepsBrachii"]);
  state.occurrences[0]!.status = "running";
  expect(notice()).toBeUndefined();
  state.occurrences[0]!.status = "completed";
  expect(notice()).toBeUndefined();
});

it("checks the actual start against recent hard sets even when the booking allows enough rest", () => {
  const { state, journal, notice } = afterPress(press, squat);
  const day = state.occurrences[0]!;
  day.plannedDate = { date: "2026-12-11", zone: "UTC" };
  const before = structuredClone(journal);
  expect(notice()).toBeUndefined();
  expect(
    earlyStartImpact(state, journal.sessions, monday, day.id),
  ).toMatchObject({
    earliest: "2026-12-10",
    muscles: ["pectoralisMajor", "tricepsBrachii"],
    upcoming: [],
  });
  expect(journal).toEqual(before);
  const started = applyProgram(
    journal,
    { kind: "start", occurrenceId: day.id },
    id,
    now,
  )!;
  expect(started.programs!.occurrences[0]!.plannedDate).toEqual(
    day.plannedDate,
  );
  expect(
    earlyStartImpact(state, journal.sessions, "2026-12-11", day.id),
  ).toBeUndefined();
});
it("distinguishes upcoming bookings from recent work and includes combined daily volume", () => {
  const { state, journal } = afterPress(press, squat, press);
  const [first, legs, last] = state.occurrences;
  first!.plannedDate = { date: "2026-12-11", zone: "UTC" };
  legs!.plannedDate = { date: "2026-12-08", zone: "UTC" };
  last!.plannedDate = { date: "2026-12-09", zone: "UTC" };
  const inspect = () =>
    earlyStartImpact(state, journal.sessions, monday, first!.id)!;
  for (const set of journal.sessions[0]!.entries[0]!.sets) set.rir = 3;
  expect(inspect().upcoming).toEqual([]);
  state.versions[0]!.days[0]!.slots[0]!.sets = 5;
  expect(inspect().upcoming).toMatchObject([
    {
      day: 3,
      date: "2026-12-09",
      muscles: ["pectoralisMajor", "tricepsBrachii"],
    },
  ]);
  expect(earlyStartImpact(state, [], monday, first!.id)).toMatchObject({
    muscles: [],
    upcoming: [],
  });
  last!.plannedDate.date = "2026-12-08";
  expect(earlyStartImpact(state, [], monday, first!.id)?.upcoming).toHaveLength(
    1,
  );
});
