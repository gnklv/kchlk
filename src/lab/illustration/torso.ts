import { createTorso } from "../../exercises/domain/body";
import type { Point3 } from "../../exercises/domain/geometry";
import { getFigureProportions } from "../../exercises/domain/proportions";
import type { Solid } from "./surface";

const skin = "#efac80";
const hair = "#20372e";
const fabric = "#fffef8";
const shorts = "#386655";

type Frame = ReturnType<typeof createTorso>;

// Rise slopes the neckline, jaw and hairline toward the front of the body.
function sections(frame: Frame) {
  return (
    height: number,
    width: number,
    depth: number,
    forward = 0,
    rise = 0,
  ) =>
    [
      frame.point(0, height, forward),
      frame.direction(width, 0, 0),
      frame.direction(0, rise, depth),
    ] as const;
}

function oval(
  frame: Frame,
  color: string,
  origin: Point3,
  radii: Point3,
): Solid {
  const [x, y, z] = origin;
  const [rx, ry, rz] = radii;
  return {
    color,
    rings: [-0.995, -0.8, -0.45, 0, 0.45, 0.8, 0.995].map((t) => {
      const scale = Math.sqrt(1 - t * t);
      return [
        frame.point(x, y + ry * t, z),
        frame.direction(rx * scale, 0, 0),
        frame.direction(0, 0, rz * scale),
      ] as const;
    }),
  };
}

export function pelvisRings(
  center: Point3,
  pitch: number,
  woman: boolean,
): Solid["rings"] {
  const { shoulderOffset, hipOffset, thighRadius, waist } =
    getFigureProportions(woman);
  const trunk = createTorso(center, pitch, shoulderOffset);
  const ring = sections(trunk);
  const hips = hipOffset + thighRadius;

  // The posterior profile peaks below the joint in standing. A tilted pelvis
  // brings that peak higher as the torso inclines over the thighs.
  return woman
    ? [
        ring(-32, 14, 6, -16),
        ring(-30, 27, 11, -17),
        ring(-25, 37, 20, -14),
        ring(-18, 46, 28, -11),
        ring(-8, hips - 1, 33, -7.5),
        ring(3, hips - 1, 33, -5),
        ring(14, 43, 29, -3),
        ring(25, waist + 5, 25, -1),
        ring(31, waist + 2, 24),
      ]
    : [
        ring(-22, 23, 15, -4),
        ring(-16, hips - 9, 24, -6),
        ring(-6, hips - 1, 29, -3),
        ring(4, hips - 1, 28, -3),
        ring(16, waist + 8, 27, -2),
        ring(26, waist + 3, 25),
        ring(31, waist + 2, 24),
      ];
}

export function torso(center: Point3, pitch: number, woman: boolean): Solid[] {
  const { shoulderOffset, waist } = getFigureProportions(woman);
  const trunk = createTorso(center, pitch, shoulderOffset);
  const ring = sections(trunk);
  const pelvis: Solid = {
    color: shorts,
    group: "waist",
    rings: pelvisRings(center, pitch, woman),
  };
  const neck: Solid = {
    color: skin,
    rings: [
      ring(98, shoulderOffset - 6, 15),
      ring(108, shoulderOffset + 1, 18),
      ring(116, shoulderOffset - 3, 17),
      ring(121, shoulderOffset - 13, 16),
      ring(127, woman ? 16 : 19, 14, 1),
      ring(132, woman ? 11 : 13, 12, 2),
      ring(145, woman ? 11 : 13, 12, 3),
      ring(151, 13, 13, 3),
    ],
  };
  const chest: Solid = woman
    ? {
        color: fabric,
        group: "top",
        rings: [
          ring(58, 31, 26, 2),
          ring(63, 31, 27, 2),
          ring(76, 33, 32, 3),
          ring(88, 35, 35, 6),
          ring(99, 33, 32, 4),
          ring(111, 30, 25, 4, -2),
          ring(118, 27, 20, 3, -4),
          ring(122, 22, 16, 2, -5),
          ring(123, 15, 13, 2, -6),
        ],
      }
    : {
        color: skin,
        group: "torso",
        rings: [
          ring(23, waist, 22),
          ring(31, waist, 23),
          ring(47, waist - 1, 24, 2),
          ring(63, 37, 27, 3),
          ring(77, 42, 30, 3),
          ring(90, 45, 34, 4),
          ring(99, 46, 32, 4),
          ring(109, 43, 26, 3),
          ring(118, 35, 20, 2),
          ring(124, 22, 15, 1),
          ring(127, 16, 13, 1),
        ],
      };

  // Pivot at the base of the skull to keep the head closer to upright.
  const head = createTorso(
    trunk.point(0, 142, 3),
    pitch * 0.36,
    shoulderOffset,
  );
  const skull = sections(head);
  const face: Solid = {
    color: skin,
    rings: [
      skull(-5, 6, 8, 11),
      skull(-2, 12, 15, 7, -2),
      skull(5, 18, 20, 4, -2),
      skull(14, 21, 24, 2),
      skull(23, 22, 25, 1),
      skull(33, 22, 24),
      skull(42, 18, 20),
      skull(48, 9, 11),
    ],
  };
  const crown: Solid = {
    color: hair,
    rings: [
      skull(8, 12, 9, -15, 5),
      skull(14, 19, 16, -11, 10),
      skull(22, 23, 23, -5, 13),
      skull(29, 24, 26, -2, 10),
      skull(38, 23, 26, -1, 4),
      skull(47, 18, 20, -2),
      skull(52, 11, 12, -3),
      skull(54, 3, 4, -3),
    ],
  };
  const parts: Solid[] = [
    pelvis,
    neck,
    chest,
    face,
    ...(woman ? [crown] : []),
    oval(head, skin, [-21, 17, 0], [3.5, 6, 4]),
    oval(head, skin, [21, 17, 0], [3.5, 6, 4]),
  ];
  if (woman) {
    parts.push(
      {
        color: skin,
        group: "torso",
        rings: [
          ring(22, 30, 22),
          ring(33, 30, 23),
          ring(43, waist, 22, 1),
          ring(55, 30, 24, 2),
          ring(68, 31, 26, 2),
        ],
      },
      oval(head, hair, [0, 43, -26], [15, 16, 16]),
    );
  }
  return parts;
}
