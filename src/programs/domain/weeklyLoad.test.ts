import { expect, it } from "vitest";
import { emptyProfile } from "../../profile/profile";
import { starterOptions, starterPreview } from "../starterPrograms";
import { weeklyLoad, recentLoad } from "./weeklyLoad";
import { automaticMatch, matchesObjective } from "./selectionPolicy";
import { replacementPool } from "./replacements";
import { rankWeek } from "./rankWeek";
import type { SlotInput } from "./programState";
import type { Session } from "../../training/log";

const bench = (sets: number, targetRir = 3): SlotInput => ({
  exerciseId: "barbellBenchPress",
  sets,
  targetRir,
  restSeconds: 120,
});
const day = (...slots: SlotInput[]) => ({ slots });
const profile = {
  ...emptyProfile().training,
  edition: "auto" as const,
  minutes: 60 as const,
  days: 4,
  goal: "strength" as const,
  level: "regular" as const,
  priority: "chest" as const,
};

it("estimates primary and assisting work separately and honors explicit overrides", () => {
  const row = weeklyLoad([
    day({
      exerciseId: "latPulldown",
      sets: 3,
      restSeconds: 90,
      credits: { brachialis: "direct" },
    }),
    day({ exerciseId: "dumbbellReverseLunge", sets: 2, restSeconds: 90 }),
  ]).rows;
  expect(row.get("latissimusDorsi")?.direct).toBe(3);
  expect(row.get("bicepsBrachii")).toMatchObject({ direct: 0, indirect: 3 });
  expect(row.get("brachialis")).toMatchObject({ direct: 3, indirect: 0 });
  expect(row.get("quadriceps")?.byDay).toEqual([0, 2]);
});
it("checks both neighbors, including the next cycle and the extended interval", () => {
  const load = weeklyLoad([day(bench(6)), day(bench(2)), day()]);
  expect(load.conflicts).toEqual([]);
  expect(load.impact(0, bench(2)).overlap).toBe(true);
  expect(load.impact(0, bench(1)).overlap).toBe(false);
  expect(
    weeklyLoad([day(bench(3, 1)), day(bench(2)), day()]).conflicts,
  ).toContain("pectoralisMajor");
  expect(
    weeklyLoad([day(bench(1)), day(), day(), day(), day(bench(8))]).conflicts,
  ).toContain("pectoralisMajor");
});
it("uses real RIR across local dates and drops expired recovery restrictions", () => {
  const session: Session = {
    finishedAt: new Date(2025, 0, 1, 12).getTime(),
    entries: [
      {
        entryId: "e",
        id: "barbellBenchPress",
        sets: [1, 2, 3].map((n) => ({
          setId: String(n),
          weight: 30,
          reps: 8,
          rir: 1,
        })),
      },
    ],
  };
  const recent = recentLoad("2025-01-03", [session]);
  expect(recent.get("pectoralisMajor")).toBe(1);
  const load = weeklyLoad([day(), day()], recent);
  expect(load.impact(0, bench(1)).overlap).toBe(true);
  expect(load.impact(1, bench(1)).overlap).toBe(false);
  expect(recentLoad("2025-01-04", [session]).size).toBe(0);
});
it("keeps a wider manual pool while preserving flat presses and Romanian hinges in Auto", () => {
  expect(replacementPool("barbellBenchPress").map((r) => r.id)).toContain(
    "inclineDumbbellBenchPress",
  );
  expect(automaticMatch("barbellBenchPress", "inclineDumbbellBenchPress")).toBe(
    false,
  );
  expect(matchesObjective("inclineDumbbellBenchPress", "flatPress")).toBe(
    false,
  );
  expect(automaticMatch("romanianBarbellDeadlift", "sumoBarbellDeadlift")).toBe(
    false,
  );
  expect(automaticMatch("barbellBenchPress", "smithBenchPress")).toBe(true);
});
it("keeps optional chest work on upper days and re-ranks from explicit picks", () => {
  const plan = starterOptions(profile, []).find((p) => p.id === "bench")!;
  const picks = plan.days.map(
    (d) => d.extras.find((r) => r.suggested)!.slot.exerciseId,
  );
  expect(new Set(picks).size).toBe(4);
  expect(picks).not.toContain("barbellBenchPress");
  const slots = starterPreview(plan, [], Object.fromEntries(picks.entries()));
  const load = weeklyLoad(slots);
  expect(load.rows.get("pectoralisMajor")?.byDay).toEqual([5, 0, 5, 0]);
  const selection = { 2: picks[0]! };
  const preview = starterPreview(plan, [], selection);
  const reranked = rankWeek(
    preview,
    plan.days.map((d) => d.extras),
    plan.history,
    selection,
  );
  expect(
    reranked[0]!.find((e) => e.slot.exerciseId === picks[0])!.suggested,
  ).toBe(false);
  expect(plan.days[0]!.extras[0]!.suggested).toBe(true);
});
it("keeps unfamiliar unsupported lifts and off-kit exercises searchable without recommending them", () => {
  const plans = starterOptions(
    { ...profile, level: "beginner", priority: "arms" },
    [],
  );
  const arms = plans.find((p) => p.id === "bench")!.days[0]!.extras;
  expect(
    arms.find((r) => r.slot.exerciseId === "parallelBarDip"),
  ).toMatchObject({ advanced: true, suggested: false });
  const pair = plans.find((p) => p.id === "pair")!.days[0]!.extras;
  expect(pair.find((r) => r.slot.exerciseId === "latPulldown")).toMatchObject({
    outsideKit: true,
    suggested: false,
  });
  expect(pair.filter((r) => r.suggested).length).toBeGreaterThan(0);
});

it("reorders additions for favorites without overriding recent load or pain", () => {
  const options = { ...profile, priority: "balanced" as const };
  const favorite = "flatDumbbellFly";
  const plan = (sessions: Session[]) =>
    starterOptions(
      options,
      sessions,
      [],
      undefined,
      "2025-01-03",
      [],
      new Set([favorite]),
    ).find((p) => p.id === "bench")!.days[0]!.extras;
  expect(plan([])[0]?.slot.exerciseId).toBe(favorite);
  const session: Session = {
    finishedAt: new Date(2025, 0, 2, 12).getTime(),
    entries: [
      {
        entryId: "e",
        id: favorite,
        sets: [{ weight: 10, reps: 8, setId: "s" }],
      },
    ],
  };
  expect(
    plan([session]).find((r) => r.slot.exerciseId === favorite),
  ).toMatchObject({ overlap: true, suggested: false });
  session.entries[0]!.sets[0]!.pain = true;
  expect(plan([session]).some((r) => r.slot.exerciseId === favorite)).toBe(
    false,
  );
});
