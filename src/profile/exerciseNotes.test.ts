import { it, expect } from "vitest";
import { emptyProfile, validProfile } from "./profile";
import { newGym } from "./gyms";
import { exerciseNotes, withNotes } from "./exerciseNotes";
const id = "latPulldown";
function machine(seat: string, gymId?: string, station = "3") {
  return { id, gymId, station, seat, back: "", details: "" } as const;
}
it("shares a cue but isolates setups by gym, station and exercise", () => {
  const profile = emptyProfile();
  profile.gyms = ["home", "center"].map((name) => ({
    ...newGym(name, ["cable"]),
    name,
  }));
  const one = withNotes(profile, id, " pause ", machine("6", "home", " 3 "));
  const two = withNotes(one, id, "pause", machine("B2", "center"));
  const three = withNotes(two, id, "pause", machine("7"));
  const all = withNotes(three, id, "pause", machine("8", "home", "4"));
  all.gyms![0]!.name = "Renamed";
  expect(validProfile(all)).toBe(true);
  expect(exerciseNotes(all, id, "home", "3 ").setup?.seat).toBe("6");
  expect(exerciseNotes(all, id, "center", "3").setup?.seat).toBe("B2");
  expect(exerciseNotes(all, id, undefined, "3").setup?.seat).toBe("7");
  expect(exerciseNotes(all, id, "home", "4").setup?.seat).toBe("8");
  expect(exerciseNotes(all, id, "home").setup).toBeUndefined();
  expect(exerciseNotes(all, "barbellBenchPress", "home", "3").stations).toEqual(
    [],
  );
  const cleared = withNotes(all, id, " ", machine(" ", "home"));
  expect(cleared.machineSetups).toHaveLength(3);
  expect(cleared.exerciseNotes).toEqual([]);
  expect(all.exerciseNotes).toEqual([{ id, text: "pause" }]);
});
it("rejects duplicate, orphaned and invalid settings", () => {
  const p = emptyProfile();
  for (const setups of [
    [machine("1"), machine("2")],
    [machine("1", "missing")],
    [machine("")],
    [machine("a".repeat(33))],
    [{ ...machine("1"), id: "barbellBenchPress" }],
  ]) {
    expect(validProfile({ ...p, machineSetups: setups })).toBe(false);
  }
});
