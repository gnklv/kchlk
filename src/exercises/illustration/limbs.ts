import { footplateAngle } from "../equipment/dimensions";
import { shoe } from "./shoe";
import { handleRing } from "./handle";
import { thighSections, type LowerBodyShape } from "./lowerBodyShape";

import type { BicepsDynamics } from "../domain/bicepsDynamics";
import { flexion, lengths } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import { getFigureProportions } from "../domain/proportions";
import type { Solid, Ring } from "./surface";

export type SidePose = {
  hip: Point3;
  knee: Point3;
  ankle: Point3;
  shoulder: Point3;
  elbow: Point3;
  grip: Point3;
  axis?: Point3;
  clavicle: Point3;
};

type Section = readonly [
  position: number,
  width: number,
  depth: number,
  shift?: number,
];

function scale([x, y, z]: Point3, n: number): Point3 {
  return [x * n, y * n, z * n];
}
function add([x, y, z]: Point3, [a, b, c]: Point3): Point3 {
  return [x + a, y + b, z + c];
}
function cross([x, y, z]: Point3, [a, b, c]: Point3): Point3 {
  return [y * c - z * b, z * a - x * c, x * b - y * a];
}
function unit(v: Point3): Point3 {
  return scale(v, 1 / Math.hypot(...v));
}

// The anterior surface turns upwards with the knee even when the thigh
// passes through horizontal. All cross sections follow the bone.
function segment(start: Point3, end: Point3) {
  const span = add(end, scale(start, -1));
  const axis = unit(span);
  const front = unit(
    cross(axis, Math.abs(axis[0]) > 0.99 ? [0, 0, 1] : [1, 0, 0]),
  );
  const lateral = cross(front, axis);
  return ([t, w, d, shift = 0]: Section): Ring => [
    add(add(start, scale(span, t)), scale(front, shift)),
    scale(lateral, w),
    scale(front, d),
  ];
}

function dynamicSections(radius: number, state: BicepsDynamics): Section[] {
  const shortening = 1 - state.lengthRatio;
  const gain = radius * (state.thicknessRatio - 1);
  const start = 0.17 + shortening * 0.13;
  const length = 0.7 * state.lengthRatio;
  return [
    [start, 0.94 * radius, 0.96 * radius],
    [
      start + length * 0.23,
      0.86 * radius + gain * 0.42,
      0.91 * radius + gain * 0.68,
      0.8 + gain * 0.66,
    ],
    [
      start + length * 0.48,
      0.84 * radius + gain * 0.9,
      0.94 * radius + gain * 1.34,
      1 + gain * 1.35,
    ],
    [
      start + length * 0.73,
      0.76 * radius + gain * 0.5,
      0.85 * radius + gain * 0.84,
      0.8 + gain * 0.84,
    ],
    [start + length, 0.65 * radius, 0.7 * radius],
  ];
}

export function limbs(
  side: SidePose,
  woman: boolean,
  sign: -1 | 1,
  squat: boolean,
  hand: "relaxed" | "grip" = squat || sign === 1 ? "grip" : "relaxed",
  dynamics?: BicepsDynamics | LowerBodyShape,
  floor?:
    | number
    | { floorY: number; footplate?: boolean }
    | { shoeAngle: number; shoeYaw?: number; calfProgress?: number },
): Solid[] {
  const { armRadius: r, thighRadius } = getFigureProportions(woman);
  const workingArm =
    !side.axis &&
    floor === undefined &&
    !squat &&
    sign === 1 &&
    hand === "grip";
  const skin = "var(--skin)";
  const fabric = "var(--fabric)";
  const result: Solid[] = [];
  const { clavicle, shoulder, elbow, grip, hip, knee, ankle } = side;
  const upper = segment(shoulder, elbow);
  const cap = segment(clavicle, shoulder);
  const forearm = segment(elbow, grip);
  const size = r / 15;
  result.push({
    color: skin,
    group: workingArm ? "deltoid" : "upper-arm" + sign,
    rings: [
      cap([0, 10, 10]),
      cap([0.48, r * 0.82, r * 0.78]),
      cap([0.9, r * 0.99, r]),
      cap([1.18, r * 0.81, r * 0.84]),
      cap([1.31, 3, 3]),
    ],
  });
  const swell = squat ? 0 : flexion(shoulder, elbow, grip);
  // Round the deltoid over the humerus as the arm rises.
  const capScale = side.axis
    ? 1 +
      (0.1 * Math.hypot(elbow[0] - shoulder[0], elbow[2] - shoulder[2])) /
        lengths.upperArm
    : 1;
  // Expand the biceps predominantly forward to preserve the elbow shape.
  const belly =
    dynamics && "lengthRatio" in dynamics
      ? dynamicSections(r, dynamics).map(upper)
      : [
          upper([0.19, 0.94 * r * capScale, 0.96 * r * capScale]),
          upper([0.33 - 0.05 * swell, 0.88 * r, r * (0.92 + 0.1 * swell), 1]),
          upper([
            0.51 - 0.09 * swell,
            0.86 * r,
            r * (0.96 + 0.22 * swell),
            1 + 2 * swell,
          ]),
          upper([0.66 - 0.09 * swell, 0.78 * r, r * (0.88 + 0.11 * swell), 1]),
          upper([0.84 - 0.08 * swell, 9.7 * size, 10.5 * size]),
        ];
  result.push({
    color: skin,
    group: "upper-arm" + sign,
    ...(workingArm || (dynamics && "lengthRatio" in dynamics)
      ? { biceps: { belly, swell } }
      : {}),
    rings: [
      upper([-0.21, 3, 3]),
      upper([-0.13, 0.81 * r, 0.81 * r]),
      upper([0.02, r * capScale, r * capScale]),
      ...belly,
      upper([1, 9.5 * size, 9 * size]),
      upper([1.12, 4, 4]),
    ],
  });
  result.push({
    color: skin,
    group: "forearm" + sign,
    rings: [
      forearm([-0.11, 4, 4]),
      forearm([0, 9.6 * size, 9.6 * size]),
      forearm([0.18, 11 * size, 11.3 * size, 0.6]),
      forearm([0.39, 9.4 * size, 9.6 * size]),
      forearm([0.68, 7.2 * size, 6.7 * size]),
      forearm([0.85, 6.6 * size, 5.8 * size]),
      forearm([1, 5, 5]),
    ],
  });
  if (hand === "relaxed") {
    result.push({
      color: skin,
      group: "hand" + sign,
      rings: [
        forearm([0.86, 6, 6]),
        forearm([1, 6.6, 9]),
        forearm([1.13, 5.2, 8]),
        forearm([1.24, 2, 5]),
      ],
    });
  } else {
    const ring = handleRing(grip, side.axis);
    const fist = (x: number, thickness: number) =>
      ring(x * size, thickness * size, thickness * 0.94 * size);
    result.push({
      color: skin,
      group: "hand" + sign,
      rings: [
        fist(-11, 5),
        fist(-8, 9),
        fist(0, 10.5),
        fist(8, 9),
        fist(11, 5),
      ],
    });
  }
  const bend = flexion(hip, knee, ankle);
  const thigh = segment(hip, knee);
  const shin = segment(knee, ankle);
  const restingQuad = [
    thigh([0.14, thighRadius * 0.89, thighRadius * 0.95]),
    thigh([0.3, thighRadius * 0.86, thighRadius * (0.9 + 0.08 * bend), 1]),
    thigh([
      0.48,
      thighRadius * 0.77,
      thighRadius * (0.84 + 0.1 * bend),
      1 + 2 * bend,
    ]),
    thigh([0.66, thighRadius * 0.69, thighRadius * 0.75, 1.6]),
    thigh([0.84, 15, 16, 1]),
  ];
  const quad =
    dynamics && "quadriceps" in dynamics
      ? thighSections(restingQuad, dynamics)
      : restingQuad;
  // The hem and exposed leg share their last two sections. Tuck the skin
  // just inside the fabric so no coplanar patches compete in the depth pass.
  const hem = woman ? 1 : 2;
  const inset = ([center, x, z]: Ring): Ring => [
    center,
    scale(x, 0.97),
    scale(z, 0.97),
  ];
  result.push({
    color: fabric,
    group: "shorts" + sign,
    rings: [
      thigh([-0.18, 8, 10]),
      thigh([-0.09, 0.74 * thighRadius, 0.77 * thighRadius]),
      thigh([0.02, thighRadius * 0.91, thighRadius]),
      ...quad.slice(0, hem + 1),
    ],
  });
  result.push({
    color: skin,
    group: "thigh" + sign,
    ...(squat
      ? {
          quadriceps: {
            belly: quad,
            bend,
            sign,
            hipFlexion: flexion(shoulder, hip, knee),
          },
        }
      : {}),
    rings: [
      ...quad.slice(hem - 1, hem + 1).map(inset),
      ...quad.slice(hem + 1),
      thigh([0.99, 14.3, 14.6]),
      thigh([1.1, 9, 9]),
      thigh([1.14, 3, 3]),
    ],
  });
  const swellCalf =
    typeof floor === "object" && "shoeAngle" in floor
      ? (floor.calfProgress ?? 0)
      : 0;
  result.push({
    color: skin,
    group: "shin" + sign,
    rings: [
      shin([-0.1, 8, 8]),
      shin([0, 14, 14]),
      shin([
        0.17,
        14 + swellCalf * 0.5,
        14 + swellCalf * 0.5,
        -1.5 - swellCalf * 0.5,
      ]),
      shin([
        0.34 - swellCalf * 0.03,
        15 + swellCalf,
        15.6 + swellCalf,
        -3 - swellCalf,
      ]),
      shin([0.56 - swellCalf * 0.04, 12.4, 12.8, -2]),
      shin([0.82, 8, 8.8, -0.6]),
      shin([1, 7.7, 8.4]),
      shin([1.07, 5, 6]),
    ],
  });
  if (typeof floor === "object" && ("shoeAngle" in floor || floor.footplate)) {
    const angle = "shoeAngle" in floor ? floor.shoeAngle : footplateAngle;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const rotate = ([x, y, z]: Point3): Point3 => [
      x,
      y * c + z * s,
      z * c - y * s,
    ];
    for (const part of shoe(
      [0, 0, 0],
      sign,
      false,
      -17,
      "shoeAngle" in floor ? floor.shoeYaw : undefined,
    )) {
      result.push({
        ...part,
        rings: part.rings.map(([p, w, d]) => {
          const [x, y, z] = rotate(p);
          return [
            [ankle[0] + x, ankle[1] + y, ankle[2] + z],
            rotate(w),
            rotate(d),
          ];
        }),
      });
    }
  } else if (typeof floor !== "number")
    result.push(...shoe(ankle, sign, squat, floor?.floorY));
  else {
    const local = ([x, y, z]: Point3): Point3 => [x, -z, y];
    for (const part of shoe(
      [ankle[0], ankle[2], -ankle[1]],
      sign,
      false,
      floor,
    ))
      result.push({
        ...part,
        rings: part.rings.map(([c, w, d]) => [local(c), local(w), local(d)]),
      });
  }
  return result;
}
