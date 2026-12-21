import { expect, it } from "vitest";
import { newGym, trainingFor, type Gym } from "./gyms";
import { emptyProfile, validProfile, type Profile } from "./profile";
import { starterOptions } from "../programs/starterPrograms";
import { weekOptions } from "../programs/firstWeek";
import { weekDraft } from "../programs/weekDraft";
import { inventoryForProfile } from "../programs/adapters/catalog";
import {
  rankReplacements,
  replacementContext,
  replacementPool,
} from "../programs/domain/replacements";
import { prioritize } from "../catalog/personalization";
import { emptyJournal, newEntry, type Session } from "../training/log";
import { basis } from "../training/results";
import { tracks } from "../training/trends";
import { personalRecords } from "../training/personalRecords";
import { progress } from "../training/progress";
import { mismatch, samples } from "../training/exerciseHistory";
function fixture() {
  const profile: Profile = emptyProfile();
  const first = newGym("a", ["bar", "dumbbell"]);
  const second = newGym("b", profile.training.gear);
  first.name = "Home";
  second.name = "Club";
  profile.gyms = [first, second];
  profile.activeGymId = "a";
  return { profile, first, second };
}
it("keeps legacy settings and named inventories independent", () => {
  const { profile, first, second } = fixture();
  first.pairs[0] = 5;
  first.loads.totalBarbell = "15";
  first.gear.pop();
  expect(second.loads.totalBarbell).toBe("20");
  expect(second.pairs[0]).toBe(0);
  expect(trainingFor(profile).gear).toEqual(["bar"]);
  expect(trainingFor(profile, null)).toBe(profile.training);
  expect(trainingFor(profile, "b").gear).toEqual(emptyProfile().training.gear);
  expect(validProfile(profile)).toBe(true);
  profile.activeGymId = "stale";
  expect(validProfile(profile)).toBe(false);
});
const invalid: Record<string, (gym: Gym) => void> = {
  "blank name": (g) => (g.name = " "),
  "duplicate name": (g) => (g.name = " CLUB "),
  "duplicate ID": (g) => (g.id = "b"),
  "missing equipment": (g) => (g.gear = []),
  "unknown station": (g) => (g.unavailable = ["none" as never]),
  "negative stock": (g) => (g.pairs[1] = -1),
  "invalid step": (g) => (g.loads.stack = "0"),
  "invalid bar": (g) => (g.loads.ez = "x"),
};
it.each(Object.keys(invalid))("rejects %s", (key) => {
  const { profile, first } = fixture();
  invalid[key]!(first);
  expect(validProfile(profile)).toBe(false);
});
it("uses station exclusions in suggestions, drafts and the catalog without changing the profile", () => {
  const { profile, first } = fixture();
  first.unavailable = ["flatBench"];
  const p = trainingFor(profile);
  expect(weekOptions(p)).not.toContain("barbellBenchPress");
  expect(inventoryForProfile(p, { flatBench: "available" }).flatBench).toBe(
    "absent",
  );
  expect(prioritize(["barbellBenchPress", "barbellSquat"], p)[0]).toBe(
    "barbellSquat",
  );
  expect(
    starterOptions(p, []).find((x) => x.id === "foundation")?.absent,
  ).toContain("flatBench");
  expect(
    weekDraft(p, [
      {
        finishedAt: 1,
        entries: [
          {
            entryId: "a",
            id: "barbellBenchPress",
            basis: basis("barbellBenchPress"),
            sets: [{ setId: "s", weight: 40, reps: 8 }],
          },
        ],
      },
    ]).omitted,
  ).toBe(1);
  const ctx = replacementContext(emptyJournal(), p, "2026-01-01");
  const pool = replacementPool("barbellBenchPress");
  expect(rankReplacements(pool, ctx, []).map((r) => r.id)).not.toContain(
    "dumbbellBenchPress",
  );
  expect(
    rankReplacements(pool, ctx, [], p.gear, []).map((r) => r.id),
  ).toContain("dumbbellBenchPress");
  expect(first.unavailable).toEqual(["flatBench"]);
});
it("isolates machine records and suggestions by stable gym ID while sharing barbell results", () => {
  const j = emptyJournal();
  const sample = (
    gym: string,
    name: string,
    weight: number,
    n: number,
  ): Session => ({
    id: "s" + n,
    finishedAt: Date.now() - n * 86400000,
    entries: [
      {
        id: "latPulldown",
        basis: basis("latPulldown"),
        entryId: "e" + n,
        gym: { id: gym, name },
        station: "3",
        sets: [{ setId: "r" + n, weight, reps: 10, pain: false, rir: 2 }],
      },
    ],
  });
  j.sessions = [
    sample("a", "New name", 30, 1),
    sample("b", "Club", 55, 2),
    sample("a", "Original name", 30, 3),
  ];
  expect(tracks(j).exercise).toHaveLength(2);
  expect(
    personalRecords(j.sessions).best.filter((r) => r.metric === "weight"),
  ).toHaveLength(2);
  const rows = samples(j, "latPulldown");
  expect(mismatch(rows[0]!, rows[1]!)).toBe("station");
  expect(mismatch(rows[0]!, rows[2]!)).toBeUndefined();
  const e = newEntry("latPulldown", () => "draft");
  e.station = "3";
  e.gym = { id: "b", name: "Club" };
  expect(progress(j, e.id, e)?.baseline).toBe(55);
  delete e.gym;
  expect(progress(j, e.id, e)?.baseline).toBeUndefined();
  for (const s of j.sessions) {
    const row = s.entries[0]!;
    row.id = "barbellSquat";
    row.basis = basis("barbellSquat");
    delete row.station;
  }
  expect(tracks(j).exercise).toHaveLength(1);
});
