import { expect, it } from "vitest";
import { emptyProfile } from "../../profile/profile";
import type { ExerciseId } from "../../exercises/library";
import type { Session } from "../../training/log";
import { basis } from "../../training/results";
import { starterOptions, starterPreview } from "../starterPrograms";
import { starterHistory } from "./personalization";
import { suggestVariation } from "./variation";
import type { SlotInput } from "./programState";

const today = "2025-03-28";
const prefs = { ...emptyProfile().training, edition: "auto" as const };
const source = "standingDumbbellHammerCurl";
const target = "standingBarbellBicepsCurl";
function sample(id: ExerciseId, day: number): Session {
  return {
    id: id + day,
    finishedAt: new Date(2025, 2, day, 12).getTime(),
    entries: [
      {
        entryId: id + day,
        id,
        basis: basis(id),
        station: "A",
        sets: [{ weight: 10, reps: 10, pain: false, rir: 2, setId: id + day }],
      },
    ],
  };
}
const history = [sample(source, 26), sample(source, 19)];
const slot = (exerciseId: ExerciseId): SlotInput => ({
  exerciseId,
  sets: 2,
  min: 8,
  max: 12,
  restSeconds: 90,
});
const day = { slots: [slot("barbellBenchPress"), slot(source)] };
function choose(
  sessions: Session[],
  favorites: ExerciseId[] = [target],
  days = [day],
) {
  return suggestVariation(
    days,
    {
      recent: starterHistory(sessions, undefined, today),
      preferences: prefs,
      today,
      favorites: new Set(favorites),
    },
    () => "history",
  );
}
it("protects the lead, pinned and favorite movements across the week", () => {
  expect(choose(history)).toMatchObject({
    from: source,
    to: target,
    favorite: true,
  });
  expect(choose(history, [source])).toBeUndefined();
  expect(choose(history, [], [day, { slots: [slot(source)] }])).toBeUndefined();
  expect(
    choose(
      history,
      [],
      [
        {
          slots: [slot("barbellBenchPress"), { ...slot(source), pinned: true }],
        },
      ],
    ),
  ).toBeUndefined();
  expect(
    choose(
      history,
      [],
      [{ slots: [slot("barbellBenchPress"), { ...slot(source), max: 6 }] }],
    ),
  ).toBeUndefined();
});
it("avoids recent repeats, duplicate slots and painful favorites", () => {
  expect(choose([...history, sample(target, 24)])?.to).not.toBe(target);
  expect(
    choose(history, [target], [day, { slots: [slot(target)] }])?.to,
  ).not.toBe(target);
  const painful = sample(target, 14);
  painful.entries[0]!.sets[0]!.pain = true;
  expect(choose([...history, painful])?.to).not.toBe(target);
  const familiar = [...history, sample(target, 10), sample(target, 15)];
  expect(choose(familiar, [])).toMatchObject({
    to: target,
    last: "2025-03-15",
    familiar: true,
  });
  expect(choose([...familiar].reverse(), [])).toEqual(choose(familiar, []));
});
it("waits for comparable history and preserves increasing reps or loads", () => {
  expect(choose(history.slice(1))).toBeUndefined();
  for (const change of [
    { reps: 11 },
    { weight: 12 },
    { rir: 3 },
    { pain: true },
  ]) {
    const next = structuredClone(history);
    Object.assign(next[0]!.entries[0]!.sets[0]!, change);
    expect(choose(next)).toBeUndefined();
  }
});
it("updates one accessory in an explicit Auto preview only", () => {
  const sessions = [
    sample("seatedMachineLegCurl", 26),
    sample("seatedMachineLegCurl", 19),
  ];
  const plan = starterOptions(prefs, sessions, [], undefined, today).find(
    (p) => p.id === "glutes",
  )!;
  const suggestion = plan.variation!;
  expect(suggestion).toMatchObject({
    from: "seatedMachineLegCurl",
    to: "lyingMachineLegCurl",
  });
  const before = starterPreview(plan, []);
  const after = starterPreview(plan, [], {}, true);
  expect(
    after
      .flatMap((d) => d.slots)
      .filter(
        (s, i) =>
          s.exerciseId !== before.flatMap((d) => d.slots)[i]!.exerciseId,
      ),
  ).toHaveLength(1);
  expect(before.map((d) => d.minutes)).toEqual(after.map((d) => d.minutes));
  expect(starterPreview(plan, [])).toEqual(before);
  expect(
    starterOptions(
      { ...prefs, edition: "original" },
      sessions,
      [],
      undefined,
      today,
    ).every((p) => !p.variation),
  ).toBe(true);
  expect(
    starterOptions(prefs, sessions, ["curlStation"], undefined, today).find(
      (p) => p.id === "glutes",
    )?.variation,
  ).toBeUndefined();
});
