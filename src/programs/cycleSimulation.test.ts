import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { trainingFor } from "../profile/gyms";
import { emptyProfile, goals, levels, type Profile } from "../profile/profile";
import {
  emptyJournal,
  finish,
  repsOnly,
  validJournal,
  type Entry,
} from "../training/log";
import { needsStation } from "../training/results";
import {
  applyProgram,
  type ProgramCommand,
  type ProgramInput,
  type SlotInput,
} from "./domain/program";
import { estimateDay } from "./firstWeek";
import { localDate } from "./domain/calendar";
import {
  cycleVariation,
  nextCycle,
  cycleInput,
  matchesDeload,
} from "./nextCycle";
import { starters, type StarterEdition } from "./starterCatalog";
import { catalogIds, manifests } from "../exercises/library";
import { starterPreview, starterOptions } from "./starterPrograms";

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

// Use local noon so that DST changes never shift the scripted calendar day.
function clock(week: number, day = 0) {
  vi.setSystemTime(new Date(2025, 0, 6 + 7 * (week - 1) + day * 2, 12));
}
function perform(entry: Entry, base: SlotInput, week: number) {
  if (needsStation(entry.id)) entry.station = week >= 20 ? "B" : "A";
  const hard = week === 9 || week === 10;
  for (const [i, set] of entry.sets.entries()) {
    set.done = true;
    if (week !== 19) set.pain = false;
    if (set.seconds !== undefined) {
      set.seconds = String(base.min);
      continue;
    }
    // Fixed responses relative to the original plan, independent of accepted changes.
    const decline = (week === 7 || week === 8) && i > 0;
    const extra = week >= 5 && week <= 11 ? 1 : 0;
    set.reps = String(
      week >= 23 ? base.max : base.min! + (decline ? -1 : extra),
    );
    set.weight = repsOnly(entry.id) ? "" : "10";
    set.rir = hard || decline ? 0 : base.targetRir;
  }
}
type Review = NonNullable<ReturnType<typeof nextCycle>>;
function decision(r: Review, accept: boolean): ProgramCommand {
  const repeat: ProgramCommand = {
    kind: "repeat",
    revisionId: r.active.revisionId,
  };
  if (!accept) return repeat;
  const ids = r.deload.length
    ? r.deload
    : r.days.flatMap((d) =>
        d.rows
          .filter((row) => ["raise", "rest", "reduce"].includes(row.reason))
          .map((row) => row.slot.slotId),
      );
  if (!ids.length && !r.baseline) return repeat;
  const input = r.baseline
    ? { name: r.baseline.name, days: r.baseline.days }
    : cycleInput(r, ids);
  const deload = matchesDeload(r, input);
  expect(deload).toBe(!!r.deload.length);
  return {
    kind: "advance",
    cycle: r.cycle,
    baseId: r.active.revisionId,
    input,
    ...(deload ? { deload: true as const } : {}),
  };
}

function simulate(input: ProgramInput, accept: boolean) {
  let journal = emptyJournal(),
    seq = 0;
  function run(command: ProgramCommand) {
    const next = applyProgram(
      journal,
      command,
      () => String(++seq),
      Date.now(),
    );
    if (!next)
      throw Error(
        "Rejected " +
          command.kind +
          " for " +
          input.name +
          " at " +
          new Date().toISOString(),
      );
    journal = next;
  }
  clock(1);
  run({ kind: "save", input });
  const trace = [];
  for (let week = 1; week <= 24; week++) {
    if (week >= 13 && week <= 16) continue;
    const state = journal.programs!;
    const active = state.versions.at(-1)!;
    const days = state.occurrences.filter((o) => o.status === "scheduled");
    expect(days).toHaveLength(input.days.length);
    for (const [i, day] of days.entries()) {
      clock(week, i);
      if (week === 21 && i === 0) {
        run({ kind: "skip", occurrenceId: day.id });
        continue;
      }
      run({ kind: "start", occurrenceId: day.id });
      journal.readiness = week === 9 || week === 10 ? 1 : 4;
      journal.draft.forEach((e, j) =>
        perform(e, input.days[i]!.slots[j]!, week),
      );
      if (week === 12 && i === days.length - 1)
        journal.draft[0]!.sets[0]!.pain = true;
      if (week === 22 && i === 0)
        journal.draft.at(-1)!.sets.at(-1)!.done = false;
      if (!finish(journal, Date.now())) throw Error("Rejected session");
      journal.sessions[0]!.exertion =
        journal.sessions[0]!.readiness === 1 ? 9 : 6;
    }
    const review = nextCycle(journal.programs!, journal.sessions)!;
    // Fork the stable fourth week without changing either paired replay.
    if (import.meta.env.VITE_CATALOG_REPLAY && week === 4 && accept) {
      const offer = cycleVariation(
        review,
        emptyProfile().training,
        journal.programs!,
        journal.sessions,
        localDate(new Date()),
        new Set(),
      );
      if (offer) {
        let n = 0;
        const fork = applyProgram(
          journal,
          {
            kind: "advance",
            baseId: active.revisionId,
            cycle: review.cycle,
            input: cycleInput(review, [], offer),
          },
          () => "var-" + ++n,
          Date.now(),
        )!;
        expect(validJournal(fork)).toBe(true);
        const changed = fork.programs!.versions.at(-1)!.days;
        active.days.forEach((day, i) =>
          day.slots.forEach((slot, j) => {
            const next = changed[i]!.slots[j]!;
            if (i === offer.day && j === offer.index) {
              expect(next.exerciseId).toBe(offer.to);
              expect(next.slotId).not.toBe(slot.slotId);
            } else expect(next).toEqual(slot);
          }),
        );
        console.log("VARIATION", input.name, offer.from, offer.to);
      }
    }
    const rows = review.days.flatMap((d) => d.rows);
    const reasons = rows.map((row) => row.reason);
    const actions = reasons.filter((reason) =>
      ["rest", "raise", "reduce"].includes(reason),
    );
    if ([1, 12, 17, 19, 20, 21, 22].includes(week)) expect(actions).toEqual([]);
    if (week === 19)
      expect(
        reasons.every((x) => x === "feedback" || x === "unsupported"),
      ).toBe(true);
    if (week === 12) {
      const flagged = review.days.at(-1)!.rows[0]!.slot.exerciseId;
      for (const row of rows)
        expect(row.reason === "pain").toBe(row.slot.exerciseId === flagged);
    }
    if (week === 17) expect(reasons).toContain("stale");
    if (week === 17)
      expect(
        reasons.every(
          (x) => x === "stale" || x === "unsupported" || x === "pain",
        ),
      ).toBe(true);
    if (week === 21 || week === 22)
      expect(
        review.days[0]!.rows.every(
          (r) => r.reason === (week === 21 ? "skipped" : "partial"),
        ),
      ).toBe(true);
    if (week === 20)
      for (const row of rows)
        if (needsStation(row.slot.exerciseId))
          expect(row.reason).toBe(
            row.slot.load === "assistance" ? "unsupported" : "station",
          );
    if (week === 24) expect(reasons).toContain("check");
    const estimates = active.days.map((d) => estimateDay(d.slots)!);
    trace.push({
      week,
      reasons,
      deload: review.deload.length,
      light: !!active.deload,
      plan: active.days,
      plateaus: rows.filter((r) => r.plateau).map((r) => r.slot.exerciseId),
      minutes: estimates.reduce((n, d) => n + d.minutes, 0),
      attempts: estimates.reduce((n, d) => n + d.attempts, 0),
    });
    if (week < 24) run(decision(review, accept));
  }
  expect(validJournal(journal)).toBe(true);
  expect(journal.sessions).toHaveLength(20 * input.days.length - 1);
  expect(journal.programs!.versions[0]!.days).toMatchObject(input.days);
  return trace;
}
function planFor(id: string, profile: Profile, edition: StarterEdition) {
  const plan = starterOptions({ ...trainingFor(profile), edition }, []).find(
    (p) => p.id === id,
  )!;
  expect(plan.blocked).toBe(false);
  return { name: id, days: plan.days.map(({ slots }) => ({ slots })) };
}
for (const { starter, edition } of starters.flatMap((starter) =>
  (["original", "alternate"] as const).map((edition) => ({ starter, edition })),
)) {
  it.each(levels.flatMap((level) => goals.map((goal) => ({ level, goal }))))(
    "replays 24 weeks of " + edition + " " + starter.id + " for $level / $goal",
    ({ level, goal }) => {
      const profile = emptyProfile();
      profile.sex = "female";

      Object.assign(profile.training, {
        goal,
        level,
        days: starter.days.length,
      });
      if (["pair", "express", "split"].includes(starter.id))
        profile.training.gear = ["dumbbell"];
      if (starter.id === "stations")
        profile.training.gear =
          edition === "alternate" ? ["machine"] : ["machine", "cable"];
      if (starter.id === "barbell") profile.training.gear = ["bar"];
      const input = planFor(starter.id, profile, edition);
      expect(planFor(starter.id, { ...profile, sex: "male" }, edition)).toEqual(
        input,
      );
      const baseline = simulate(input, false);
      const accepted = simulate(input, true);
      const at = (week: number) => accepted.find((r) => r.week === week)!;
      const normal = baseline[0]!;
      expect(
        baseline.every(
          (row) =>
            row.attempts === normal.attempts &&
            row.minutes === normal.minutes &&
            !row.light,
        ),
      ).toBe(true);
      expect(at(6).reasons).toContain("raise");
      expect(at(7).plan).not.toEqual(normal.plan);
      expect(at(7).attempts).toBe(normal.attempts);
      expect(at(10).minutes > normal.minutes).toBe(
        level !== "returning" && goal !== "strength",
      );
      if (level === "returning")
        expect(
          accepted.every(
            (row) =>
              !row.reasons.includes("reduce") && !row.reasons.includes("rest"),
          ),
        ).toBe(true);
      if (level !== "returning") expect(at(10).reasons).toContain("reduce");
      expect(at(8).reasons.includes("rest")).toBe(
        level !== "returning" && goal !== "strength",
      );
      expect(at(10).deload > 0).toBe(level !== "returning");
      if (at(10).deload) {
        expect(at(11).light).toBe(true);
        expect(at(11).attempts).toBe(at(10).attempts - at(10).deload);
        expect(at(11).minutes).toBeLessThan(at(10).minutes);
        expect(at(11).deload).toBe(0);
        expect(at(12).plan).toEqual(at(10).plan);
        expect(at(12).attempts).toBe(at(10).attempts);
        expect(at(12).minutes).toBe(at(10).minutes);
      }
      if (starter.id === "barbell") {
        expect(at(4).plateaus).toContain("romanianBarbellDeadlift");
        expect(
          at(4).plateaus.filter((id) => id === "barbellBenchPress"),
        ).toHaveLength(edition === "original" ? 3 : 2);
      }
      if (import.meta.env.VITE_SIM_REPORT)
        console.log(
          starter.id,
          level,
          goal,
          at(4).plateaus.length,
          at(8).reasons.filter((x) => x === "rest").length,
          at(10).reasons.filter((x) => x === "reduce").length,
          at(10).deload,
          normal.minutes,
          at(10).minutes,
          at(11).minutes,
          at(12).minutes,
        );
    },
  );
}

// Opt-in paired replay for every catalog ID, including variants without a direct swap.
if (import.meta.env.VITE_CATALOG_REPLAY) {
  const plans = starterOptions(
    { ...emptyProfile().training, edition: "auto", minutes: 90 },
    [],
  ).filter((p) => !p.blocked && p.days.length === 3);
  it.each(catalogIds)("replays Auto with %s", (id) => {
    const plan = plans.find((p) =>
      p.days[1]!.extras.some((e) => e.slot.exerciseId === id),
    )!;
    const days = starterPreview(plan, [], { 1: id }).map(({ slots }) => ({
      slots,
    }));
    const input = { name: id, days };
    expect(days[1]!.slots.at(-1)!.exerciseId).toBe(id);
    const baseline = simulate(input, false),
      accepted = simulate(input, true);
    const index = days[0]!.slots.length + days[1]!.slots.length - 1;
    for (const trace of [baseline, accepted]) {
      expect(trace).toHaveLength(20);
      for (const row of trace)
        expect(row.plan[1]!.slots.at(-1)!.exerciseId).toBe(id);
    }
    const reasons = [...new Set(accepted.map((row) => row.reasons[index]))];
    const { load, sideBasis } = manifests[id];
    if (load === "assistance") expect(reasons).toEqual(["unsupported"]);
    else if (load === "duration" || load === "bodyweight") {
      expect(reasons).toContain("unchanged");
      expect(reasons).not.toContain("raise");
    } else {
      expect(reasons).toContain("raise");
      expect(reasons.includes("reduce")).toBe(!sideBasis);
    }
    console.log(
      "REPLAY",
      id,
      manifests[id].load,
      reasons.join(","),
      Math.max(...accepted.map((r, i) => r.minutes - baseline[i]!.minutes)),
    );
  });
}
