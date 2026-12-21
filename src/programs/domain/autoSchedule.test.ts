import { it, expect } from "vitest";
import { applyProgram } from "./program";
import { suggestDates, type ScheduleOptions } from "./autoSchedule";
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
    [monday, "2026-12-08"].map((date) => ({ date, zone: command.zone })),
  );
  expect(applyProgram(journal, command, id, now + 86400000)).toBeUndefined();
  expect(
    applyProgram(journal, { ...command, zone: "" }, id, now),
  ).toBeUndefined();
  command.preview[1]!.date = "2026-12-10";
  expect(applyProgram(journal, command, id, now)).toBeUndefined();
  expect(state.occurrences.every((o) => !o.plannedDate)).toBe(true);
});
