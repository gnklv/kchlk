import { totals } from "./live";
import { expect, it } from "vitest";
import { loggedLoad } from "../programs/domain/recovery";
import { emptyJournal, type Session } from "./log";
import { personalRecords } from "./personalRecords";
import { progress } from "./progress";
import { metrics, tracks } from "./trends";

function fixture() {
  const journal = emptyJournal();
  const session: Session = {
    finishedAt: Date.now() - 1000,
    entries: [
      {
        id: "latPulldown",
        entryId: "row",
        station: " A ",
        sets: [{ setId: "work", weight: 40, reps: 9 }],
      },
    ],
  };
  journal.sessions.push(session);
  const entry = session.entries[0]!;
  return {
    entry,
    session,
    journal,
    read: () => ({
      load: loggedLoad(session).get("latissimusDorsi")?.left.sets ?? 0,
      tracks: tracks(journal).exercise.length,
      records: personalRecords(journal.sessions).best.length,
      action: progress(journal, "latPulldown")?.action,
    }),
  };
}

it("keeps legacy results without a basis but excludes incompatible results across consumers", () => {
  const { entry, read, session } = fixture();
  expect(read()).toEqual({ load: 1, tracks: 1, records: 2, action: "first" });
  entry.basis = "previous scale";
  expect(read()).toEqual({ load: 0, tracks: 0, records: 0, action: "changed" });
  expect(entry.sets).toHaveLength(1);
  expect(totals(session)).toMatchObject({ sets: 1, reps: 9 });
});

it("counts painful work and preserves a warm-up pain signal without counting the warm-up", () => {
  const { entry, read } = fixture();
  entry.sets[0]!.pain = true;
  expect(read()).toEqual({ load: 1, tracks: 1, records: 0, action: "pain" });
  entry.sets[0]!.pain = false;
  entry.sets.push({
    setId: "warm",
    weight: 10,
    reps: 8,
    warmup: true,
    pain: true,
  });
  expect(read()).toEqual({ load: 1, tracks: 1, records: 2, action: "pain" });
});

it("groups trimmed stations consistently and allows only totals without a label", () => {
  const { entry, journal, read } = fixture();
  expect(tracks(journal).exercise[0]?.station).toBe("A");
  expect(personalRecords(journal.sessions).best[0]?.station).toBe("A");
  entry.station = " ";
  expect(read()).toEqual({ load: 1, tracks: 1, records: 0, action: "station" });
  expect(metrics(tracks(journal).exercise[0]!)).toEqual(["sets", "reps"]);
});
it("counts the known side of mixed historical work without making a recommendation", () => {
  const { entry, journal, read } = fixture();
  entry.id = "singleArmDumbbellRow";
  entry.sets.push({ setId: "known", weight: 20, reps: 10, side: "left" });
  expect(read()).toMatchObject({ load: 1, tracks: 1, records: 2 });
  expect(progress(journal, "singleArmDumbbellRow")?.action).toBe("side");
  expect(
    personalRecords(journal.sessions).best.every((r) => r.set.side === "left"),
  ).toBe(true);
});
