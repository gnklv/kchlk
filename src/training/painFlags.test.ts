import { expect, it } from "vitest";
import { emptyProfile } from "../profile/profile";
import { starterOptions } from "../programs/starterPrograms";
import { replacementContext } from "../programs/domain/replacements";
import { weekDraft } from "../programs/weekDraft";
import { emptyJournal, type Session, type Entry } from "./log";
import { painFlags } from "./painFlags";
import { progressView, respond } from "./progress";
import { basis } from "./results";

const id = "dumbbellBenchPress";
const prefs = { ...emptyProfile().training, days: 2 };
function session(time: number, pain?: boolean, exercise: string = id): Session {
  return {
    finishedAt: time,
    entries: [
      {
        id: exercise,
        entryId: "e" + time,
        basis: basis(id),
        sets: [{ setId: "s" + time, weight: 10, reps: 10, pain }],
      },
    ],
  };
}
const unrelated = [4, 3, 2].map((t) => session(t, false, "barbellBenchPress"));

it("shares unresolved pain across weeks, starters, replacements and advice after unrelated sessions", () => {
  const sessions = [session(5), ...unrelated, session(1, true)];
  const j = { ...emptyJournal(), sessions };
  expect(
    weekDraft(prefs, sessions).days.flatMap((d) =>
      d.slots.map((s) => s.exerciseId),
    ),
  ).not.toContain(id);
  expect(
    starterOptions(prefs, sessions).find((o) => o.id === "express")?.pain,
  ).toContain(id);
  expect(replacementContext(j, prefs, "2025-03-15").pain.has(id)).toBe(true);
  expect(progressView(j, id).warning).toBe("priorPain");
  expect(progressView(j, id).info?.baseline).toBeUndefined();
  expect(painFlags(sessions).has("barbellBenchPress")).toBe(false);
});
it("requires both the four-workout window and explicit later answers, regardless of import order", () => {
  const pain = session(1, true),
    clear = session(5, false);
  expect(painFlags([pain, clear, ...unrelated.slice(0, 2)]).has(id)).toBe(true);
  expect(painFlags([pain, clear, ...unrelated]).has(id)).toBe(false);
  expect(
    painFlags([session(0, false), pain, ...unrelated, session(6)]).has(id),
  ).toBe(true);
});
it("does not treat partial answers, warm-ups or partial programs as clearance", () => {
  const test = (s: Session) =>
    expect(painFlags([s, ...unrelated, session(1, true)]).has(id)).toBe(true);
  const warm = session(5, false);
  warm.entries[0]!.sets[0]!.warmup = true;
  test(warm);
  const split = session(5, false);
  split.entries.push(session(6).entries[0]!);
  test(split);
  test({
    ...session(5, false),
    program: {
      name: "A",
      version: 1,
      dayId: "d",
      dayNumber: 1,
      revisionId: "r",
      occurrenceId: "o",
      partial: true,
    },
  });
});
it("shows warm-up pain in another gym without exposing its machine load", () => {
  const s = session(5, true, "latPulldown");
  const source = s.entries[0]!;
  source.gym = { id: "a", name: "A" };
  source.station = "3";
  source.sets[0]!.warmup = true;
  source.sets.push({ setId: "work", weight: 65, reps: 10, pain: false });
  const e: Entry = {
    id: "latPulldown",
    entryId: "new",
    station: "3",
    gym: { id: "b", name: "B" },
    sets: [{ setId: "blank", weight: "", reps: "", done: false }],
  };
  const j = { ...emptyJournal(), sessions: [s], draft: [e] };
  expect(progressView(j, e.id, e)).toEqual({
    info: undefined,
    warning: "pain",
  });
  expect(respond(j, e, { response: "repeat" })).toBe(false);
  expect(e.sets[0]!.weight).toBe("");
});
it("uses draft flags immediately, including before any saved history", () => {
  const e: Entry = {
    id,
    entryId: "today",
    sets: [{ setId: "now", weight: "20", reps: "8", done: true, pain: true }],
  };
  const j = { ...emptyJournal(), draft: [e] };
  expect(progressView(j, id, e).warning).toBe("pain");
  expect(replacementContext(j, prefs, "2025-03-15").pain.has(id)).toBe(true);
  expect(
    starterOptions(prefs, [], [], undefined, undefined, j.draft).find(
      (o) => o.id === "express",
    )?.pain,
  ).toContain(id);
  expect(weekDraft(prefs, [session(1)], j.draft).omitted).toBe(1);
  delete e.sets[0]!.pain;
  expect(progressView(j, id, e).warning).toBeUndefined();
});
