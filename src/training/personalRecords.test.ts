import { it, expect } from "vitest";
import { personalRecords } from "./personalRecords";
import type { Session, Result } from "./log";
const bench = "barbellBenchPress";
function session(
  finishedAt: number,
  results: Result[],
  id = bench,
  station?: string,
): Session {
  return {
    finishedAt,
    entries: [
      {
        id,
        station,
        entryId: String(finishedAt),
        sets: results.map((r, i) => ({ ...r, setId: finishedAt + "-" + i })),
      },
    ],
  };
}
const lift = (weight: number, reps = 8) => ({ weight, reps });
it("seeds first results, compares reps at matching loads and keeps the original on ties", () => {
  const first = session(1, [lift(60), lift(65)]);
  const next = session(2, [lift(60, 10), lift(70, 4)]);
  const tie = session(3, [lift(70, 4)]);
  const { best, improvements } = personalRecords([next, tie, first]);
  expect(best[0]).toMatchObject({
    metric: "weight",
    value: 70,
    previous: 65,
    at: 2,
  });
  expect(improvements.size).toBe(2);
  expect(improvements.get("2-0")).toMatchObject([
    { metric: "reps", previous: 8, value: 10 },
  ]);
  expect(improvements.get("2-1")).toHaveLength(1);
  expect(best).toHaveLength(4);
});
it("consolidates duplicate entries per workout and preserves achievements after later improvements", () => {
  const middle = session(2, [lift(55)]);
  middle.entries.push(...session(4, [lift(60)]).entries);
  const { improvements } = personalRecords([
    session(3, [lift(65)]),
    middle,
    session(1, [lift(50)]),
  ]);
  expect(improvements.has("2-0")).toBe(false);
  expect(improvements.get("4-0")?.[0]?.previous).toBe(50);
  expect(improvements.get("3-0")?.[0]?.previous).toBe(60);
});
it("skips pain, warm-ups, changed measurement basis and unknown exercises", () => {
  const old = session(1, [lift(100)]);
  old.entries[0]!.basis = "obsolete";
  expect(
    personalRecords([
      old,
      session(2, [
        { ...lift(110), warmup: true },
        { ...lift(120), pain: true },
      ]),
      session(3, [lift(95)], "archived"),
    ]).best,
  ).toEqual([]);
});
it("separates stations and excludes unlabeled machines", () => {
  const items = ["A", "B", " "].map((station, i) =>
    session(i + 1, [lift(i + 20)], "latPulldown", station),
  );
  expect(personalRecords(items).improvements.size).toBe(0);
  expect(personalRecords(items).best).toHaveLength(4);
  expect(personalRecords(items, bench).best).toEqual([]);
});
it("tracks lower assistance and compares reps only at equal assistance", () => {
  const assisted = (day: number, assistanceKg: number, reps: number) =>
    session(day, [{ assistanceKg, reps }], "assistedNeutralPullUp", "A");
  const { improvements } = personalRecords([
    assisted(3, 15, 7),
    assisted(2, 15, 6),
    assisted(1, 20, 9),
  ]);
  expect(improvements.get("2-0")).toMatchObject([
    { metric: "assistance", previous: 20, value: 15 },
  ]);
  expect(improvements.get("3-0")).toMatchObject([
    { metric: "reps", previous: 6, value: 7 },
  ]);
});
it("uses reps for bodyweight and independent timed records for each side", () => {
  const { best, improvements } = personalRecords([
    session(1, [lift(0)], "pronatedPullUp"),
    session(
      2,
      [
        { seconds: 20, side: "left" },
        { seconds: 60, side: "right" },
      ],
      "forearmSidePlank",
    ),
    session(
      3,
      [{ seconds: 30, side: "left" }, { seconds: 80 }],
      "forearmSidePlank",
    ),
  ]);
  expect(best).toHaveLength(3);
  expect(improvements.get("3-0")).toMatchObject([
    { metric: "hold", value: 30, previous: 20 },
  ]);
  expect(best.find((r) => r.id === "pronatedPullUp")).toMatchObject({
    metric: "reps",
    value: 8,
  });
});
