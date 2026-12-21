import { describe, expect, it } from "vitest";
import { emptyProfile } from "../profile/profile";
import type { Session } from "../training/log";
import { basis } from "../training/results";
import { starterOptions, starterPreview } from "./starterPrograms";

const profile = emptyProfile().training;
function session(
  day: number,
  id: "barbellBenchPress" | "dumbbellBenchPress" = "dumbbellBenchPress",
): Session {
  return {
    id: String(day),
    finishedAt: new Date(2025, 2, day, 12).getTime(),
    exertion: 8,
    entries: [
      {
        entryId: "e" + day,
        id,
        basis: basis(id),
        sets: [3, 1].map((rir, i) => ({
          setId: day + "-" + i,
          weight: 20,
          reps: 10,
          rir,
          pain: false,
        })),
      },
    ],
  };
}
const options = (sessions: Session[]) =>
  starterOptions(profile, sessions, [], undefined, "2025-03-15");
const full = (...sessions: Session[]) =>
  options(sessions).find((p) => p.id === "full")!;
describe("history-aware starters", () => {
  it("breaks ties using repeated work on distinct recent days", () => {
    const baseline = options([])[0]!.id;
    const bench = (d: number) => session(d, "barbellBenchPress");
    expect(options([bench(9), bench(9)])[0]!.id).toBe(baseline);
    expect(options([bench(9), bench(14)])[0]!.id).toBe("barbell");
    expect(baseline).not.toBe("barbell");
    expect(full(session(-13), session(14)).familiar).toEqual([]);
    expect(full(session(-12), session(14)).familiar).toEqual([
      "dumbbellBenchPress",
    ]);
  });
  it("keeps each day opt-in and updates duration without editing the template", () => {
    const plan = full(session(8), session(14));
    expect(plan.days[0]!.adjustments[1]?.map((r) => r.date)).toEqual([
      "2025-03-08",
      "2025-03-14",
    ]);
    const before = starterPreview(plan, []);
    const after = starterPreview(plan, ["0-1", "0-0"]);
    expect(after[0]!.slots[1]!.sets).toBe(1);
    expect(after[0]!.minutes).toBeLessThan(before[0]!.minutes);
    expect(after[0]!.slots[0]).toEqual(before[0]!.slots[0]);
    expect(after.slice(1)).toEqual(before.slice(1));
    expect(plan.days[0]!.slots[1]!.sets).toBe(2);
  });
  const changes: Record<string, (s: Session) => void> = {
    "missing score": (s) => delete s.exertion,
    "different signals": (s) => {
      s.exertion = 7;
      s.readiness = 1;
    },
    "missing reserve": (s) => delete s.entries[0]!.sets[0]!.rir,
    "target met": (s) => (s.entries[0]!.sets[1]!.rir = 3),
    "unanswered pain": (s) => delete s.entries[0]!.sets[0]!.pain,
    "changed load": (s) => (s.entries[0]!.sets[0]!.weight = 25),
    "unknown basis": (s) => delete s.entries[0]!.basis,
    warmup: (s) => (s.entries[0]!.sets[0]!.warmup = true),
    "same day": (s) => (s.finishedAt = session(8).finishedAt + 1),
    future: (s) => (s.finishedAt = session(16).finishedAt),
    "outside range": (s) => (s.entries[0]!.sets[1]!.reps = 6),
  };
  it.each(Object.keys(changes))("withholds reductions for %s", (key) => {
    const latest = session(14);
    changes[key]!(latest);
    expect(full(session(8), latest).days[0]!.adjustments[1]).toBeUndefined();
  });
  it("never cherry-picks older scores or bypasses pain in recent history", () => {
    const latest = session(15);
    delete latest.exertion;
    expect(
      full(session(8), session(14), latest).days[0]!.adjustments[1],
    ).toBeUndefined();
    const pain = session(6);
    pain.entries[0]!.sets[0]!.pain = true;
    const plan = full(session(8), session(14), pain);
    expect(plan.blocked).toBe(true);
    expect(starterPreview(plan, ["0-1"])).toEqual(starterPreview(plan, []));
  });
});
