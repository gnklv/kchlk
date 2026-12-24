import { retainStarterChoices } from "./presentation/starterChoices";
import { reconcile, remaining } from "../training/live";
import { describe, it, expect } from "vitest";
import {
  emptyProfile,
  goals,
  levels,
  type TrainingPreferences,
} from "../profile/profile";
import { emptyJournal, validJournal } from "../training/log";
import { catalogIds, manifests } from "../exercises/library";
import { expansion } from "../exercises/library/expansion";
import { starters } from "./starterCatalog";
import {
  starterOptions,
  starterPreview,
  starterMatch,
  movementDays,
  pressAlternative,
} from "./starterPrograms";
import { applyProgram, validInput } from "./domain/program";
import { planningCatalog } from "./adapters/catalog";
const defaults = emptyProfile().training;
const options = (patch: Partial<TrainingPreferences> = {}) =>
  starterOptions({ ...defaults, ...patch }, []);
describe("manual starter programs", () => {
  it.each(levels.flatMap((level) => goals.map((goal) => ({ level, goal }))))(
    "checks the alternate menu and live timers for $level / $goal",
    ({ level, goal }) => {
      const plans = starterOptions(
        { ...defaults, level, goal, edition: "alternate" },
        [],
      );
      expect(plans).toHaveLength(9);
      for (const original of starters) {
        const plan = plans.find((o) => o.id === original.id)!;
        expect(plan.note).toBeDefined();
        expect(plan.days).toHaveLength(original.days.length);
        expect(
          plan.days
            .flatMap((d) => d.slots)
            .some((s) => Object.hasOwn(expansion, s.exerciseId)),
        ).toBe(true);
        expect(validInput({ name: plan.title[0], days: plan.days })).toBe(true);
        expect(
          Math.min(...Object.values(plan.coverage)),
        ).toBeGreaterThanOrEqual(2);
        for (const { slots, minutes } of plan.days) {
          expect(new Set(slots.map((s) => s.exerciseId)).size).toBe(
            slots.length,
          );
          expect(simulatedMinutes(slots)).toBe(minutes);
          if (plan.id === "express") expect(minutes).toBeLessThanOrEqual(30);
        }
      }
    },
  );
  it("checks the actual edition for unavailable stations, floor-only dumbbells and pain", () => {
    const p = { ...defaults, edition: "alternate" as const };
    const machines = starterOptions({ ...p, gear: ["machine"] }, []).find(
      (x) => x.id === "stations",
    )!;
    expect(machines.blocked).toBe(false);
    expect(machines.coverage.press).toBe(2);
    for (const station of machines.supports) {
      const blocked = starterOptions(p, [], [station]).find(
        (x) => x.id === "stations",
      )!;
      expect(blocked.blocked).toBe(true);
      expect(blocked.absent).toContain(station);
    }
    const sessions = [
      {
        id: "session",
        finishedAt: Date.now(),
        entries: [
          {
            entryId: "e",
            id: "dumbbellFloorPress" as const,
            sets: [{ setId: "s", reps: 8, weight: 10, pain: true }],
          },
        ],
      },
    ];
    const auto = starterOptions({ ...p, edition: "auto" }, sessions);
    for (const plan of auto)
      for (const day of plan.days)
        expect(day.extras.map((e) => e.slot.exerciseId)).not.toContain(
          "dumbbellFloorPress",
        );
    for (const id of ["pair", "express"]) {
      const only = { ...p, gear: ["dumbbell" as const] };
      const plan = starterOptions(only, [], ["flatBench"]).find(
        (x) => x.id === id,
      )!;
      expect(plan.supports).toEqual([]);
      expect(plan.blocked).toBe(false);
      const blocked = starterOptions(only, sessions).find((x) => x.id === id)!;
      expect(blocked.pain).toContain("dumbbellFloorPress");
      expect(blocked.blocked).toBe(true);
    }
  });
  it("audits movement days across all nine starters", () => {
    expect(
      Object.fromEntries(
        options().map((p) => [
          p.id,
          [
            p.coverage.press,
            p.coverage.pull,
            p.coverage.knee,
            p.coverage.posterior,
          ],
        ]),
      ),
    ).toEqual({
      foundation: [2, 2, 2, 2],
      full: [3, 3, 2, 2],
      glutes: [2, 2, 2, 2],
      bench: [2, 2, 2, 2],
      pair: [2, 2, 2, 2],
      express: [3, 2, 2, 2],
      split: [2, 2, 2, 2],
      barbell: [3, 2, 2, 1],
      stations: [0, 2, 2, 2],
    });
    expect(
      movementDays([
        [
          "seatedMachineChestFly",
          "straightArmCablePulldown",
          "straightBarCablePushdown",
        ],
      ]),
    ).toEqual({ press: 0, pull: 0, knee: 0, posterior: 0 });
  });
  it("offers only compatible press alternatives within the same frequency and budget", () => {
    expect(pressAlternative(options({ days: 2 }), 2, 45)?.id).toBe(
      "foundation",
    );
    expect(pressAlternative(options(), 2, 30)).toBeUndefined();
    expect(
      pressAlternative(options({ gear: ["machine", "cable"] }), 2, 90),
    ).toBeUndefined();
    expect(
      pressAlternative(starterOptions(defaults, [], ["flatBench"]), 2, 90),
    ).toBeUndefined();
    const sessions = [
      {
        finishedAt: 1,
        entries: [
          {
            id: "dumbbellBenchPress",
            entryId: "e",
            sets: [{ setId: "s", weight: 10, reps: 5, pain: true }],
          },
        ],
      },
    ];
    expect(
      pressAlternative(starterOptions(defaults, sessions), 2, 90),
    ).toBeUndefined();
  });
  it.each(goals.flatMap((goal) => levels.map((level) => ({ goal, level }))))(
    "creates valid editable programs for $goal and $level",
    ({ goal, level }) => {
      const all = options({ goal, level });
      expect(new Set(all.map((x) => x.id)).size).toBe(starters.length);
      for (const plan of all) {
        expect(plan.blocked).toBe(false);
        expect(validInput({ name: plan.title[1], days: plan.days })).toBe(true);
        for (const d of plan.days) {
          expect(new Set(d.slots.map((s) => s.exerciseId)).size).toBe(
            d.slots.length,
          );
          expect(d.minutes).toBeGreaterThan(0);
          expect(simulatedMinutes(d.slots)).toBe(d.minutes);
        }
      }
    },
  );
  it("reproduces the three audit schedules and their per-side timing", () => {
    for (const [plan, durations] of [
      [options({ days: 2, minutes: 45 })[0]!, [42, 36]],
      [options({ priority: "glutes", level: "regular" })[0]!, [39, 42, 45]],
      [
        options({
          days: 4,
          goal: "strength",
          level: "regular",
          priority: "chest",
        })[0]!,
        [45, 37, 45, 45],
      ],
    ] as const)
      expect(plan.days.map((d) => d.minutes)).toEqual(durations);
  });
  it("prioritizes strength practice for an experienced lifter and honors a specific muscle focus", () => {
    const profile = { level: "regular", goal: "strength", days: 4 } as const;
    expect(options(profile)[0]!.id).toBe("bench");
    expect(options({ ...profile, days: 3, priority: "glutes" })[0]!.id).toBe(
      "glutes",
    );
  });
  it("keeps all slots visible when a time budget is tight and prioritizes shorter alternatives", () => {
    const all = options({ minutes: 30, level: "regular" });
    expect(all[0]!.id).toBe("express");
    expect(all.find((o) => o.id === "full")!.days[0]!.slots).toHaveLength(4);
  });
  it("filters exact stations independently from gear and never invents an equipment match", () => {
    const all = starterOptions(defaults, [], ["lowRowStation"]);
    expect(all.find((o) => o.id === "full")?.blocked).toBe(true);
    expect(all.find((o) => o.id === "foundation")?.blocked).toBe(false);
    expect(options({ gear: ["bodyweight"] }).every((o) => o.blocked)).toBe(
      true,
    );
    expect(
      options({ gear: ["dumbbell"] })
        .filter((o) => !o.blocked)
        .map((o) => o.id)
        .sort(),
    ).toEqual(["express", "pair", "split"]);
  });
  it("keeps recent pain exclusions independent of selected frequency", () => {
    const history = [
      {
        finishedAt: 1,
        entries: [
          {
            entryId: "a",
            id: "dumbbellBenchPress",
            sets: [{ setId: "b", reps: 5, weight: 10, pain: true }],
          },
        ],
      },
    ];
    const all = starterOptions(defaults, history);
    expect(all.find((o) => o.id === "express")?.blocked).toBe(true);
    expect(all.find((o) => o.id === "barbell")?.blocked).toBe(false);
  });
  it("varies dose by experience and goal without changing exercises", () => {
    const first = (pref: Partial<TrainingPreferences>) =>
      options(pref).find((o) => o.id === "bench")!.days[0]!.slots[0]!;
    expect(first({ level: "regular", goal: "strength" })).toMatchObject({
      min: 4,
      max: 6,
      sets: 3,
      targetRir: 2,
      restSeconds: 180,
    });
    expect(first({ level: "beginner", goal: "strength" })).toMatchObject({
      min: 6,
      max: 10,
      sets: 2,
      targetRir: 3,
    });
    expect(first({ level: "returning" })).toMatchObject({
      sets: 1,
      targetRir: 4,
    });
    expect(first({ level: "regular", goal: "maintenance" })).toMatchObject({
      sets: 2,
      restSeconds: 90,
      targetRir: 3,
    });
  });
  it("starts a manual revision with empty measurements and preserves automatic selection gates", () => {
    let seq = 0;
    const allocate = () => String(++seq);
    const plan = options({ days: 2 })[0]!;
    const input = {
      name: "Test",
      days: plan.days.map(({ slots }) => ({ slots })),
    };
    const saved = applyProgram(
      emptyJournal(),
      { kind: "save", input },
      allocate,
      123,
    )!;
    expect(saved.programs!.versions[0]!.preview).toBeUndefined();
    const run = applyProgram(
      saved,
      { kind: "start", occurrenceId: saved.programs!.occurrences[0]!.id },
      allocate,
      124,
    )!;
    expect(validJournal(run)).toBe(true);
    expect(run.draft[2]!.sets.map((s) => s.side)).toEqual([
      "left",
      "right",
      "left",
      "right",
    ]);
    expect(run.draft[0]!.sets[0]).toMatchObject({
      done: false,
      weight: "",
      reps: "",
    });
    expect(planningCatalog().every((c) => !c.approvedFor)).toBe(true);
  });
});

// Simulate a day using actual journal timers. Setup starts when the last set ends.
function simulatedMinutes(
  slots: ReturnType<typeof options>[number]["days"][number]["slots"],
) {
  let seq = 0;
  const allocate = () => String(++seq);
  const saved = applyProgram(
    emptyJournal(),
    { kind: "save", input: { name: "Timing", days: [{ slots }] } },
    allocate,
    1,
  )!;
  const run = applyProgram(
    saved,
    { kind: "start", occurrenceId: saved.programs!.occurrences[0]!.id },
    allocate,
    2,
  )!;
  let seconds = 480;
  for (const [i, entry] of run.draft.entries()) {
    const slot = slots[i]!;
    for (const set of entry.sets) {
      seconds += Math.max(
        60,
        set.seconds === undefined ? 0 : (slot.max ?? slot.min ?? 0),
      );
      set.done = true;
      const now = seconds * 1000;
      run.live = reconcile(run, run.draft, now, {
        entryId: entry.entryId,
        setId: set.setId,
      });
      const timer = remaining(run.live!, now);
      const change = set === entry.sets.at(-1) && i < slots.length - 1;
      const final = set === entry.sets.at(-1) && i === slots.length - 1;
      expect(timer).toBe(final ? 0 : slot.restSeconds);
      seconds += Math.max(timer, change ? 120 : 0);
    }
  }
  return Math.ceil(seconds / 60);
}

it("can save every registered exercise in an auto draft with its own logging basis", () => {
  const plans = starterOptions(
    { ...defaults, minutes: 90, edition: "auto" },
    [],
  );
  expect(plans).toHaveLength(9);
  for (const id of catalogIds) {
    const plan = plans.find(
      (p) =>
        !p.blocked && p.days[0]!.extras.some((e) => e.slot.exerciseId === id),
    )!;
    const days = starterPreview(plan, [], { 0: id });
    expect(days[0]!.minutes).toBe(simulatedMinutes(days[0]!.slots));
    const journal = applyProgram(
      emptyJournal(),
      {
        kind: "save",
        input: { name: "Auto", days: days.map(({ slots }) => ({ slots })) },
      },
      () => crypto.randomUUID(),
      1,
    );
    expect(journal?.programs?.versions[0]?.days[0]?.slots.at(-1)).toMatchObject(
      { exerciseId: id, load: manifests[id].load },
    );
  }
});
it("adapts unavailable equipment and filters additions without changing fixed menus", () => {
  const p = { ...defaults, edition: "auto" as const, minutes: 45 as const };
  const plan = starterOptions(p, [], ["flatBench", "smithMachine"]).find(
    (r) => r.id === "full",
  )!;
  expect(plan.blocked).toBe(false);
  expect(plan.adapted).toBe(true);
  for (const day of plan.days)
    for (const { slot, minutes } of day.extras) {
      expect(manifests[slot.exerciseId].supports).not.toContain("smithMachine");
      expect(day.slots.map((s) => s.exerciseId)).not.toContain(slot.exerciseId);
      expect(minutes).toBeLessThanOrEqual(45);
    }
  expect(
    starterOptions({ ...p, edition: "original" }, [], ["flatBench"]).find(
      (r) => r.id === "full",
    )?.blocked,
  ).toBe(true);
});

describe("Auto ranking and alternatives", () => {
  const rank = (p: TrainingPreferences) =>
    starterOptions({ ...p, edition: "auto" }, []);
  it("keeps the machine kit and explicitly suggests two days for a three-day request", () => {
    const p: TrainingPreferences = {
      ...defaults,
      gear: ["machine"],
      days: 3,
      priority: "legs",
    };
    const result = starterMatch(p, rank(p), rank);
    expect(result).toMatchObject({
      kind: "frequency",
      preferences: { days: 2, gear: ["machine"] },
      plan: { id: "stations", blocked: false, distance: 0 },
    });
    expect(p.days).toBe(3);
  });
  it("checks the actual menu with extra equipment without modifying the floor profile", () => {
    const p: TrainingPreferences = {
      ...defaults,
      gear: ["bodyweight"],
      days: 2,
      capacity: { pushUp: 12 },
    };
    const result = starterMatch(p, rank(p), rank);
    expect(result).toMatchObject({
      kind: "gear",
      gear: "dumbbell",
      plan: { blocked: false, distance: 0 },
    });
    expect(result!.plan.minutes).toBeLessThanOrEqual(p.minutes);
    expect(p.gear).toEqual(["bodyweight"]);
  });
  it("keeps unavailable supports in every subsequent search", () => {
    const p: TrainingPreferences = {
      ...defaults,
      gear: ["bodyweight"],
      days: 2,
    };
    const search = (v: TrainingPreferences) =>
      starterOptions({ ...v, edition: "auto" }, [], ["flatBench"]);
    const result = starterMatch(p, search(p), search);
    expect(result?.plan.supports ?? []).not.toContain("flatBench");
  });
  it("never relaxes an exact match", () => {
    const plans = rank(defaults);
    expect(
      starterMatch(defaults, plans, () => {
        throw Error("unexpected rerank");
      }),
    ).toMatchObject({ kind: "exact", plan: plans[0] });
  });
});

it.each(["machine", "bodyweight"] as const)(
  "shows both changes for a tight %s request",
  (gear) => {
    const p: TrainingPreferences = {
      ...defaults,
      days: 4,
      minutes: 30,
      level: "regular",
      goal: "strength",
      gear: [gear],
    };
    const rank = (v: TrainingPreferences) =>
      starterOptions({ ...v, edition: "auto" }, []);
    const m = starterMatch(p, rank(p), rank)!;
    expect(m.kind).toBe("combined");
    expect(m.plan.minutes).toBeGreaterThan(p.minutes);
    expect(m.plan.blocked).toBe(false);
    expect(
      m.preferences.days === p.days && m.preferences.gear.length === 1,
    ).toBe(false);
  },
);

it("preserves extras across reordering, but requires review if the preview changes", () => {
  const plans = () =>
    starterOptions({ ...defaults, minutes: 90, edition: "auto" }, []);
  const previous = plans().find((p) => !p.blocked && p.days[0]!.extras.length)!;
  const current = plans().find((p) => p.id === previous.id)!;
  const id = previous.days[0]!.extras[0]!.slot.exerciseId;
  const extras = { 0: id };
  const keep = () => retainStarterChoices(previous, current, [], extras, false);
  current.days[0]!.extras.reverse();
  expect(keep()).toMatchObject({ invalidated: false, extras });
  current.days[0]!.slots[0]!.sets++;
  expect(keep()).toMatchObject({ invalidated: true, extras });
  current.days[0]!.extras = [];
  expect(keep()).toMatchObject({ invalidated: true, extras: {} });
  current.blocked = true;
  expect(keep().invalidated).toBe(true);
});
