import { expect, it } from "vitest";
import {
  feedbackFor,
  previousMeasurement,
  sessionFeedback,
} from "./setFeedback";
import { type Entry, emptyJournal, finish } from "./log";

function bench(): Entry {
  return {
    id: "barbellBenchPress",
    entryId: "bench",
    sets: [
      {
        setId: "work",
        weight: "62,5",
        reps: "10",
        done: true,
        rir: 0,
        pain: false,
      },
      { setId: "next", weight: "", reps: "", done: false },
    ],
  };
}

it("distinguishes unanswered feedback, zero reserve and explicit no pain", () => {
  const entry = bench();
  expect(feedbackFor([entry])).toEqual({
    work: 1,
    missingRir: 0,
    missingPain: 0,
    pain: 0,
    incomplete: [],
  });
  entry.sets[0]!.rir = undefined;
  entry.sets[0]!.pain = undefined;
  expect(feedbackFor([entry])).toMatchObject({
    work: 1,
    missingRir: 1,
    missingPain: 1,
    incomplete: [{ entryId: "bench", setId: "work" }],
  });
});
it("excludes warmups and unchecked sets, counts pain and never requests RIR for holds", () => {
  const entry = bench();
  entry.sets.push({
    setId: "warm",
    done: true,
    weight: "10",
    reps: "6",
    warmup: true,
    pain: true,
  });
  const j = emptyJournal();
  j.draft = [
    entry,
    {
      id: "forearmPlank",
      entryId: "hold",
      sets: [{ setId: "time", seconds: "30", done: true }],
    },
  ];
  expect(feedbackFor(j.draft)).toEqual({
    work: 2,
    missingRir: 0,
    missingPain: 1,
    pain: 1,
    incomplete: [{ entryId: "hold", setId: "time" }],
  });
  expect(finish(j, 1)).toBe(true);
  expect(sessionFeedback(j.sessions[0]!)).toEqual({
    rated: 1,
    total: 1,
    pain: 1,
  });
  expect(j.sessions[0]!.entries[1]!.sets[0]!.pain).toBeUndefined();
});
it("copies only measurements to an empty set without overwriting input", () => {
  const entry = bench();
  expect(previousMeasurement(entry, 1)?.patch).toEqual({
    weight: "62,5",
    reps: "10",
  });
  entry.sets[1]!.reps = "5";
  expect(previousMeasurement(entry, 1)).toBeUndefined();
});
it("keeps sides separate and skips warmups", () => {
  const entry: Entry = {
    entryId: "a",
    id: "forearmSidePlank",
    sets: [
      { setId: "1", seconds: "30", side: "left", done: true },
      { setId: "2", seconds: "40", side: "right", done: true },
      { setId: "3", seconds: "5", side: "left", done: true, warmup: true },
      { setId: "4", seconds: "", done: false },
    ],
  };
  expect(previousMeasurement(entry, 3)).toBeUndefined();
  entry.sets[3]!.side = "left";
  expect(previousMeasurement(entry, 3)?.patch).toEqual({ seconds: "30" });
});
it("does not offer to repeat a painful set or bypass it for an older value", () => {
  const entry = bench();
  entry.sets.splice(1, 0, { ...entry.sets[0]!, setId: "pain", pain: true });
  expect(previousMeasurement(entry, 2)).toBeUndefined();
});
