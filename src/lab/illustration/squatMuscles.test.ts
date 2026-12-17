import { expect, it } from "vitest";
import { getBarbellSquatPose } from "../../exercises/domain/barbellSquat";
import { getFigureProportions } from "../../exercises/domain/proportions";
import { getSquatDynamics } from "../../exercises/domain/squatDynamics";
import { buildSolids } from "./model";
import { projectSquatMuscles } from "./squatMuscles";
import { createIllustrator } from "./surface";

function squat(woman: boolean, progress: number, muscle: boolean) {
  return buildSolids({
    woman,
    muscle,
    pose: getBarbellSquatPose(progress, getFigureProportions(woman)),
    trail: false,
    closeUp: false,
    path: [],
  });
}

it.each([false, true])(
  "reveals squat muscles without adding geometry, woman=%s",
  (woman) => {
    for (const progress of [0, 0.5, 1]) {
      const parts = squat(woman, progress, true);
      expect(parts).toEqual(squat(woman, progress, false));
      expect(parts.some((p) => p.group?.startsWith("muscle"))).toBe(false);
    }
  },
);

it.each([false, true])(
  "projects squat muscles onto visible skin and shorts, woman=%s",
  (woman) => {
    const draw = createIllustrator();
    for (const progress of [0, 0.5, 1]) {
      const parts = squat(woman, progress, true);
      for (const azimuthDeg of [0, 20, 45, 70, 90, 110, 135, 160, 180]) {
        for (const elevationDeg of [0, 25]) {
          const camera = { azimuthDeg, elevationDeg };
          const { masks } = draw(parts, camera);
          const projections = projectSquatMuscles(parts, camera);
          // An entire section can disappear behind another body part.
          const visible = projections.filter(({ groups }) =>
            groups.some((group) => masks.has(group)),
          );
          if (progress === 0 && elevationDeg === 0) {
            for (const group of ["waist", "shorts1", "thigh1"]) {
              expect(masks.get(group)).toMatch(/^M.+Z$/);
            }
          }
          if (azimuthDeg === 180) {
            expect(visible.map((layer) => layer.key).sort()).toEqual([
              "glute-1",
              "glute1",
            ]);
            expect(visible[0]!.muscle.start.x).toBeCloseTo(
              -visible[1]!.muscle.start.x,
            );
            expect(visible[0]!.muscle.end.x).toBeCloseTo(
              -visible[1]!.muscle.end.x,
            );
          }
          if (azimuthDeg === 0) {
            expect(visible.some((p) => p.groups.includes("waist"))).toBe(false);
          }
          if (azimuthDeg === 90 && elevationDeg === 0) {
            expect(visible.some((p) => p.groups.includes("waist"))).toBe(true);
            expect(
              visible.some(
                (p) =>
                  p.groups.includes("thigh1") && p.groups.includes("shorts1"),
              ),
            ).toBe(true);
          }
          for (const { muscle } of projections) {
            expect(muscle.layers.length).toBeGreaterThan(0);
            expect(muscle.fibres.length).toBeGreaterThan(0);
            for (const path of [
              ...muscle.layers.map((layer) => layer.d),
              ...muscle.fibres,
            ]) {
              expect(path).toMatch(/^M.+Z$/);
              expect(path).not.toMatch(/NaN|Infinity|undefined/);
            }
          }
        }
      }
    }
  },
);

it.each([false, true])(
  "reveals the deep quadriceps without changing adjacent muscles, woman=%s",
  (woman) => {
    const parts = squat(woman, 0.3, true);
    const camera = { azimuthDeg: 45, elevationDeg: 0 };
    const surface = projectSquatMuscles(parts, camera);
    const deep = projectSquatMuscles(parts, camera, true);
    expect(surface.map((layer) => layer.key)).toEqual([
      "quad-1",
      "quad1",
      "glute1",
    ]);
    for (const { key, muscle } of surface) {
      const other = deep.find((layer) => layer.key === key)!.muscle;
      if (key.startsWith("glute")) {
        expect(other).toEqual(muscle);
        expect(muscle.divisions).toHaveLength(0);
        continue;
      }
      expect(muscle.divisions).toHaveLength(2);
      expect(muscle.deepArea).toBe("");
      expect(other.deepArea).toMatch(/^M.+Z$/);
      expect(other.layers).toEqual(muscle.layers);
      expect(other.fibres).not.toEqual(muscle.fibres);
    }
  },
);

it.each([false, true])(
  "deforms both thighs and the pelvis independently of highlights, woman=%s",
  (woman) => {
    const proportions = getFigureProportions(woman);
    for (const progress of [0, 0.5, 1]) {
      const pose = getBarbellSquatPose(progress, proportions);
      const figure = {
        woman,
        pose,
        muscle: true,
        trail: false,
        closeUp: false,
        path: [],
      };
      const state = getSquatDynamics(pose, false, proportions);
      const parts = buildSolids(figure, state);
      const baseline = buildSolids(figure);
      expect(parts).toEqual(buildSolids({ ...figure, muscle: false }, state));
      for (const group of ["waist", "thigh1", "thigh-1"]) {
        expect(parts.find((p) => p.group === group)!.rings).not.toEqual(
          baseline.find((p) => p.group === group)!.rings,
        );
      }
      for (const azimuthDeg of [0, 70, 90, 135, 180]) {
        for (const deep of [false, true]) {
          const layers = projectSquatMuscles(
            parts,
            { azimuthDeg, elevationDeg: 0 },
            deep,
            state,
          );
          expect(layers.length).toBeGreaterThan(0);
          for (const layer of layers) {
            const target = layer.key.startsWith("glute")
              ? state.glutes
              : state.quadriceps;
            expect(layer.torque).toBe(target.relativeTorque);
            expect(JSON.stringify(layer.muscle)).not.toMatch(
              /NaN|Infinity|null/,
            );
          }
        }
      }
    }
  },
);
