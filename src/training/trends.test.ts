import { expect, it } from "vitest";
import { emptyJournal, type Result, type Session } from "./log";
import { metrics, tracks, trend, ratingTrend } from "./trends";
const end = "2026-03-30";
const bench = "barbellBenchPress";
const lift = (weight: number, reps = 5) => ({ weight, reps });
function session(
  day: string,
  results: Result[],
  id = bench,
  station?: string,
): Session {
  return {
    finishedAt: new Date(day + "T23:59:00").getTime(),
    entries: [
      {
        entryId: id + day,
        id,
        station,
        sets: results.map((r, i) => ({ ...r, setId: id + day + i })),
      },
    ],
  };
}
function series(...sessions: Session[]) {
  return tracks({ ...emptyJournal(), sessions });
}
it("splits local calendar dates into consecutive four-week windows with empty weeks and actual zeros", () => {
  const [row] = series(
    ...[
      "2026-02-02",
      "2026-02-03",
      "2026-03-02",
      "2026-03-03",
      end,
      "2026-03-31",
    ].map((date, i) => session(date, [lift([120, 60, 75, 0, 80, 100][i]!)])),
  ).exercise;
  const result = trend(row!, "weight", end, 4);
  expect(result.previous.value).toBe(75);
  expect(result.current.weeks.map((w) => w.value)).toEqual([
    0,
    undefined,
    undefined,
    80,
  ]);
  expect(result.current.value).toBe(80);
  expect(result.current.weeks[3]!.points[0]!.set.setId).toBe(bench + end + "0");
});
it("adds recorded reps and volume, retaining pain flags and excluding warm-ups and incompatible entries", () => {
  const old = session("2026-03-26", [lift(100)]);
  old.entries[0]!.basis = "changed";
  const [row] = series(
    old,
    session(end, [
      lift(60),
      { ...lift(50, 8), pain: true },
      { ...lift(30), warmup: true },
    ]),
    session(end, [lift(90)], "archived"),
  ).exercise;
  expect(trend(row!, "sets", end, 8).current.value).toBe(2);
  expect(trend(row!, "reps", end, 8).current.value).toBe(13);
  expect(trend(row!, "volume", end, 8).current.value).toBe(700);
});
it("restricts Epley estimates to matching lifts and eligible working sets", () => {
  const data = [
    { ...lift(75, 6), rir: 0 },
    lift(95),
    { ...lift(110), rir: 1 },
    { ...lift(130, 1), rir: 0 },
    { ...lift(85, 11), rir: 0 },
    { ...lift(105), rir: 0, pain: true },
  ];
  const [row, other] = series(
    session(end, data),
    session(end, data, "standingDumbbellHammerCurl"),
  ).exercise;
  const r = trend(row!, "estimate", end, 12);
  expect(r.current.value).toBeCloseTo(90);
  expect(r.current.weeks.at(-1)?.points).toHaveLength(1);
  expect(trend(other!, "estimate", end, 12).current.value).toBeUndefined();
});
it("names unlabeled tracks by gym without enabling load comparisons", () => {
  const first = session(end, [lift(35)], "latPulldown");
  const second = session("2026-03-29", [lift(60)], "latPulldown");
  first.entries[0]!.gym = { id: "one", name: "Home" };
  second.entries[0]!.gym = { id: "two", name: "Club" };
  const rows = series(first, second).exercise;
  expect(rows.map((r) => r.gym?.name)).toEqual(["Home", "Club"]);
  for (const row of rows) {
    expect(row.station).toBeUndefined();
    expect(metrics(row)).toEqual(["sets", "reps"]);
  }
});
it("separates stations and only counts work when the machine label is missing", () => {
  const rows = series(
    ...[" A ", "B", undefined].map((s) =>
      session(end, [lift(40)], "latPulldown", s),
    ),
  ).exercise;
  expect(rows.map((r) => r.station)).toEqual(["A", "B", undefined]);
  expect(metrics(rows[2]!)).toEqual(["sets", "reps"]);
  expect(trend(rows[2]!, "weight", end, 4).current.value).toBeUndefined();
});
it("uses minimum assistance, longest holds and bodyweight reps without inventing tonnage", () => {
  const [assist, hold, body] = series(
    session(
      end,
      [
        { assistanceKg: 20, reps: 8 },
        { assistanceKg: 10, reps: 5 },
      ],
      "assistedNeutralPullUp",
      "A",
    ),
    session(
      end,
      [
        { side: "left", seconds: 15 },
        { side: "left", seconds: 35 },
      ],
      "forearmSidePlank",
    ),
    session(end, [lift(0, 6)], "pronatedPullUp"),
  ).exercise;
  expect(trend(assist!, "assistance", end, 4).current.value).toBe(10);
  expect(trend(hold!, "seconds", end, 4).current.value).toBe(35);
  expect(metrics(body!)).toEqual(["reps", "sets"]);
  for (const row of [assist!, hold!, body!])
    expect(metrics(row)).not.toContain("volume");
});
it("counts bilateral work once per side and keeps unilateral sources separate", () => {
  const result = series(
    session(end, [lift(80)], "barbellSquat"),
    session(
      end,
      [
        { ...lift(10), side: "left" },
        { ...lift(12), side: "right" },
        { ...lift(12), side: "right" },
        lift(20),
      ],
      "dumbbellBulgarianSplitSquat",
    ),
  );
  const legs = result.muscle.filter((r) => r.muscle === "quadriceps");
  expect(
    legs.map((r) => [r.side, trend(r, "sets", end, 4).current.value]),
  ).toEqual([
    ["left", 2],
    ["right", 3],
  ]);
  expect(result.exercise).toHaveLength(3);
});

it("averages ratings per answer, not per week or logged set", () => {
  const a = {
    ...session("2026-03-03", [lift(50), lift(40)]),
    readiness: 5,
    exertion: 9,
  };
  const b = { ...session(end, [lift(10)]), readiness: 2 };
  const c = { ...session(end, [lift(10)]), exertion: 5, readiness: 2 };
  const data = ratingTrend([a, b, c, session(end, [lift(20)])], end, 4);
  expect(data.current).toEqual({
    total: 4,
    readiness: { count: 3, mean: 3 },
    exertion: { count: 2, mean: 7 },
  });
  expect(data.weeks.map((w) => w.readiness.mean)).toEqual([
    5,
    undefined,
    undefined,
    2,
  ]);
  expect(data.weeks[3]!.sessions).toHaveLength(3);
  expect(data.weeks[3]!.exertion).toEqual({ count: 1, mean: 5 });
  expect(data.older).toBe(false);
});
it("keeps unrated and archived sessions available and uses local dates at both boundaries", () => {
  const data = ratingTrend(
    [
      "2026-02-02",
      "2026-02-03",
      "2026-03-02",
      "2026-03-03",
      end,
      "2026-03-31",
    ].map((day, i) => ({
      ...session(day, [], "archived"),
      exertion: i === 4 ? undefined : i + 1,
    })),
    end,
    4,
  );
  expect(data.older).toBe(true);
  expect(data.previous.exertion).toEqual({ count: 2, mean: 2.5 });
  expect(data.current.exertion).toEqual({ count: 1, mean: 4 });
  expect(data.weeks.at(-1)?.total).toBe(1);
  expect(data.current.readiness.mean).toBeUndefined();
});
it.each([4, 8, 12])(
  "keeps empty weeks visible over %i weeks without inventing scores",
  (n) => {
    const result = ratingTrend([], end, n);
    expect(result.weeks).toHaveLength(n);
    expect(
      result.weeks.every((w) => w.total === 0 && w.exertion.mean === undefined),
    ).toBe(true);
    expect(result.previous.total).toBe(0);
  },
);
