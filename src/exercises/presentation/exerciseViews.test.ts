import { effectScope, nextTick } from "vue";
import { locale } from "../../preferences";
import { useExerciseDemo } from "./useExerciseDemo";
import { expect, it } from "vitest";
import {
  benchLabViews,
  cameraAt,
  exerciseViews,
  exerciseFromLab,
  exerciseFromPath,
  tricepsView,
} from "./exerciseViews";

it.each([
  ["barbellSquat", "squat", 70, 0],
  ["dumbbellBicepsCurl", "biceps", 70, 0],
  ["dumbbellBenchPress", "dumbbell-bench", 135, 12],
  ["inclineBarbellBenchPress", "incline-bench", 30, 90 * (2 / 3) ** 3],
  [
    "inclineDumbbellBenchPress",
    "incline-dumbbell-bench",
    30,
    90 * (2 / 3) ** 3,
  ],
  ["barbellBenchPress", "bench", 135, 12],
  ["conventionalBarbellDeadlift", "deadlift", 140, 5],
  ["latPulldown", "pulldown", 165, 7],
  ["dumbbellLateralRaise", "lateral-raise", 20, 11],
] as const)(
  "preserves primary view and lab defaults for %s",
  (id, param, angle, elevation) => {
    const { lab, presets, path } = exerciseViews[id];
    expect(exerciseFromLab(new URLSearchParams(param + "&woman"))).toBe(id);
    if (path) expect(exerciseFromPath("/" + param)).toBe(id);
    expect(presets.map((p) => p.azimuthDeg)).toEqual([angle, 90, 0, 180]);
    expect(lab.angles[2]).toBe(angle);
    expect(lab.elevation).toBeCloseTo(elevation);
    for (const preset of presets)
      expect(cameraAt(id, preset.azimuthDeg)).toMatchObject(preset);
    expect(cameraAt(id, 43).label).toBe("43°");
    expect(cameraAt(id, 90).elevationDeg).toBeCloseTo(0);
  },
);

it("preserves the lab defaults, legacy links and exercise precedence", () => {
  const open = (query: string) => exerciseFromLab(new URLSearchParams(query));
  expect(open("woman")).toBeUndefined();
  expect(open("dynamics")).toBe("dumbbellBicepsCurl");
  expect(open("dynamics&squat")).toBe("barbellSquat");
  expect(open("pulldown&biceps&bench&triceps")).toBe("barbellBenchPress");
  expect(exerciseFromPath("/")).toBeUndefined();
});

it("retains distinct camera arcs and the bench-only underside view", () => {
  expect(cameraAt("barbellSquat", 0).elevationDeg).toBe(12);
  expect(cameraAt("dumbbellBicepsCurl", 0).elevationDeg).toBe(0);
  expect(cameraAt("barbellBenchPress", 0)).toMatchObject({
    label: "Сверху",
    elevationDeg: 90,
  });
  expect(cameraAt("latPulldown", 180).elevationDeg).toBe(9);
  expect(cameraAt("dumbbellLateralRaise", 45).elevationDeg).toBe(17);
  expect(exerciseViews.barbellBenchPress.lab.range[0]).toBe(
    tricepsView.elevationDeg,
  );
});

it("keeps shared presets stable when switching between squat and curl", () => {
  const { barbellSquat, dumbbellBicepsCurl } = exerciseViews;
  expect(barbellSquat.lab).toBe(dumbbellBicepsCurl.lab);
  expect(barbellSquat.presets).toBe(dumbbellBicepsCurl.presets);
});

it("updates labels without rebuilding geometry or restarting playback", async () => {
  const scope = effectScope();
  const demo = scope.run(useExerciseDemo)!;
  const previous = locale.value;
  try {
    locale.value = "ru";
    demo.cycle.value = 0.24;
    const figure = demo.figure.value;
    const camera = cameraAt("barbellSquat", 90);
    expect(demo.phase.value).toBe("Опускание");
    expect(camera.label).toBe("Сбоку");
    locale.value = "en";
    await nextTick();
    expect(demo.exercise.value.name).toBe("Barbell squat");
    expect(demo.exercise.value.muscles).toBe("Thighs and glutes");
    expect(demo.phase.value).toBe("Lowering");
    expect(camera.label).toBe("Side");
    expect(
      benchLabViews("barbellBenchPress").map((view) => view.label),
    ).toEqual(["Overhead", "Angled", "Side"]);
    expect(demo.cycle.value).toBe(0.24);
    expect(demo.figure.value).toBe(figure);
  } finally {
    scope.stop();
    locale.value = previous;
  }
});
