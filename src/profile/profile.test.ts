import { it, expect, vi } from "vitest";
import { effectScope, ref } from "vue";
import {
  emptyProfile,
  character,
  setSex,
  setCharacter,
  validProfile,
  parseMeasurement,
  ProfileConflict,
  type ProfileRepository,
} from "./profile";
import { useProfile } from "./useProfile";

it("does not infer profile sex from the default illustration or guest overrides", () => {
  const profile = emptyProfile();
  expect(character(profile)).toBe("male");
  setCharacter(profile, "female");
  expect(profile.sex).toBeNull();
  setSex(profile, "male");
  expect(character(profile)).toBe("male");
});
it("persists the character separately from the training inputs", () => {
  const profile = emptyProfile();
  setSex(profile, "female");
  expect(character(profile)).toBe("female");
  const preferences = structuredClone(profile.training);
  setCharacter(profile, "male");
  expect(profile.sex).toBe("female");
  expect(profile.training).toEqual(preferences);
  expect(character(profile)).toBe("male");
  setCharacter(profile, "female");
  expect(profile.model).toBeNull();
});
it("rejects invalid saved preferences or measurements", () => {
  const p = emptyProfile();
  expect(validProfile(p)).toBe(true);
  expect(validProfile({ ...p, training: { ...p.training, days: 0 } })).toBe(
    false,
  );
  expect(validProfile({ ...p, training: { ...p.training, gear: [] } })).toBe(
    false,
  );
  expect(
    validProfile({ ...p, training: { ...p.training, priority: "unknown" } }),
  ).toBe(false);
  expect(validProfile({ ...p, weights: [{ kg: -50, at: 123 }] })).toBe(false);
  expect(validProfile({ ...p, heightCm: Infinity })).toBe(false);
});
it("parses decimal measurements without coercing empty or malformed input", () => {
  expect(parseMeasurement("")).toBeNull();
  expect(parseMeasurement(" 62,5 ")).toBe(62.5);
  expect(parseMeasurement("62.55")).toBe(62.55);
  for (const invalid of ["1e2", "-1", "78.9.1", "74,"])
    expect(parseMeasurement(invalid)).toBeNaN();
});
it("preserves the last confirmed profile when another tab has changed it", async () => {
  const scope = effectScope();
  const repo: ProfileRepository = {
    read: async () => ({ profile: emptyProfile(), revision: 4 }),
    save: async () => {
      throw new ProfileConflict();
    },
    subscribe: () => () => {},
  };
  const state = scope.run(() => useProfile(repo, ref(false), ref(false)))!;
  await vi.waitFor(() => expect(state.ready.value).toBe(true));
  expect(await state.save({ ...emptyProfile(), sex: "female" }, 4)).toBe(false);
  expect(state.error.value).toBe("conflict");
  expect(state.snapshot.value.profile.sex).toBeNull();
  scope.stop();
});
it("uses temporary settings without reading or changing the real profile", async () => {
  const scope = effectScope();
  const repo = { read: vi.fn(), save: vi.fn(), subscribe: () => () => {} };
  const state = scope.run(() => useProfile(repo, ref(false), ref(true)))!;
  expect(await state.save({ ...emptyProfile(), sex: "female" }, 0)).toBe(true);
  expect(state.woman.value).toBe(true);
  expect(repo.read).not.toHaveBeenCalled();
  expect(repo.save).not.toHaveBeenCalled();
  scope.stop();
});
