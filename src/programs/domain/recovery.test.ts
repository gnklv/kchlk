import { it, expect } from "vitest";
import { extraRest, limitingSide, loggedLoad, plannedLoad } from "./recovery";
import {
  emptyJournal,
  validJournal,
  type Session,
  type SetSide,
} from "../../training/log";
it("keeps sides independent, including when the smaller side has more near-failure work", () => {
  const sets = (side: SetSide, n: number, rir: number) =>
    Array.from({ length: n }, (_, i) => ({
      side,
      weight: 10,
      reps: 8,
      rir,
      setId: side + i,
    }));
  const session: Session = {
    finishedAt: 1,
    entries: [
      {
        entryId: "1",
        id: "dumbbellReverseLunge",
        sets: [...sets("left", 5, 3), ...sets("right", 3, 1)],
      },
    ],
  };
  const load = () => limitingSide(loggedLoad(session).get("quadriceps")!);
  expect(load()).toEqual({ sets: 3, rated: 3, hard: 3 });
  session.entries[0]!.sets.pop();
  expect(extraRest(load())).toBe(false);
  expect(load().sets).toBe(5);
});
it("counts planned unilateral sets once per side and does not infer effort for holds", () => {
  const load = plannedLoad([
    { exerciseId: "forearmSidePlank", sets: 4, targetRir: 0, restSeconds: 60 },
  ]);
  expect(limitingSide(load.get("obliques")!)).toEqual({
    sets: 4,
    rated: 0,
    hard: 0,
  });
});
it("does not double count a marked primary muscle or apply indirect marks to assistants", () => {
  const load = plannedLoad([
    {
      exerciseId: "latPulldown",
      sets: 4,
      targetRir: 1,
      restSeconds: 60,
      credits: {
        latissimusDorsi: "direct",
        bicepsBrachii: "indirect",
        brachialis: "direct",
      },
    },
  ]);
  expect(load.has("bicepsBrachii")).toBe(false);
  expect(load.get("latissimusDorsi")!.left.sets).toBe(4);
  expect(load.get("brachialis")!.right.hard).toBe(4);
});

it("preserves imported unknown sides without crediting either side", () => {
  const j = emptyJournal();
  const session: Session = {
    finishedAt: 10,
    entries: [
      {
        entryId: "row",
        id: "singleArmDumbbellRow",
        sets: [{ setId: "old", weight: 10, reps: 5 }],
      },
    ],
  };
  j.sessions.push(session);
  expect(validJournal(j)).toBe(true);
  expect(loggedLoad(session).size).toBe(0);
  session.entries[0]!.sets.push({
    setId: "new",
    weight: 10,
    reps: 5,
    side: "left",
  });
  const load = loggedLoad(session).get("latissimusDorsi")!;
  expect([load.left.sets, load.right.sets]).toEqual([1, 0]);
  expect(session.entries[0]!.sets).toHaveLength(2);
});
