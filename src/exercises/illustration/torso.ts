import { createTorso } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import { getFigureProportions } from "../domain/proportions";
import type { Solid } from "./surface";

const skin = "var(--skin)";
const fabric = "var(--fabric-top)";
const shorts = "var(--fabric)";

type Frame = ReturnType<typeof createTorso>;

type Posture =
  "bridge" | "default" | "standing" | "supine" | "deadlift" | "crunch";
export function headFrame(trunk: Frame, posture: Posture) {
  if (posture === "bridge") return createTorso([0, -3, -142], -Math.PI / 2, 0);
  return createTorso(
    trunk.point(0, 142, 3),
    posture === "supine"
      ? trunk.chestPitch
      : posture === "crunch"
        ? trunk.chestPitch + Math.PI / 36
        : trunk.chestPitch * (posture === "deadlift" ? 0.72 : 0.36),
    0,
  );
}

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
      frame.direction(0, rise, depth, height),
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

// In the neutral stance the lower arc should meet the back of the thigh
// before it turns inward. Keep the flexed pelvis used by the squat separate.
function standingPelvis(ring: ReturnType<typeof sections>, woman: boolean) {
  return woman
    ? [
        ring(-25, 21, 9, -10),
        ring(-22, 36, 16, -9),
        ring(-19, 42, 20.5, -8.5),
        ring(-15, 46, 24, -8.5),
        ring(-10, 48.5, 27.75, -7.75),
        ring(-5, 50, 30.125, -6.875),
        ring(0, 50.5, 31.75, -5.75),
        ring(5, 49.5, 31.875, -4.875),
        ring(10, 47, 30.5, -4.5),
        ring(15, 43, 28.75, -3.25),
        ring(20, 39, 26.25, -2.25),
        ring(25, 35, 25, -1),
        ring(31, 31, 24),
      ]
    : [
        ring(-23, 22, 12, -5),
        ring(-20, 34, 17.5, -4.5),
        ring(-16, 40, 21.25, -4.75),
        ring(-11, 43, 24.25, -4.75),
        ring(-5, 45, 26.75, -4.25),
        ring(1, 46, 28, -3.5),
        ring(7, 45, 27.75, -3.25),
        ring(13, 43, 27, -2.5),
        ring(19, 40, 26, -1),
        ring(26, 37, 25),
        ring(31, 36, 24),
      ];
}

export function torso(
  center: Point3,
  pitch: number,
  woman: boolean,
  posture: Posture = "default",
  extension = 0,
): Solid[] {
  const { shoulderOffset, waist } = getFigureProportions(woman);
  const trunk = createTorso(center, pitch, shoulderOffset, extension);
  const ring = sections(trunk);
  const pelvis: Solid = {
    color: shorts,
    group: "waist",
    rings:
      posture === "standing"
        ? standingPelvis(ring, woman)
        : pelvisRings(center, pitch, woman),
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
  if (posture === "bridge") {
    // Blend the last neck sections into the stationary head on the mat.
    const flat = sections(createTorso([0, 0, 0], -Math.PI / 2, 0));
    neck.rings = [
      ...neck.rings.slice(0, 5),
      flat(132, 13, 13, 1),
      flat(145, 11, 13, 2),
      flat(151, 13, 12, 2),
    ];
  }
  const chest: Solid = woman
    ? {
        color: fabric,
        group: "top",
        rings: [
          ring(58, 31, 26, 2),
          ring(65, 31.5, 27, 2),
          ring(69, 32, 28.5, 3),
          ring(73, 33, 31.5, 5),
          ring(77, 34, 33.5, 6.5),
          ring(82, 35, 35.25, 7),
          ring(87, 35.5, 36, 7),
          ring(92, 35, 35.5, 6.75),
          ring(97, 34, 34, 6),
          ring(102, 33, 31, 5),
          ring(107, 31, 27, 4),
          ring(112, 28, 23, 4, 1),
          ring(116, 24, 18, 4, 2),
          ring(118, 17, 15, 4, 2),
        ],
      }
    : {
        color: skin,
        group: "torso",
        rings: [
          ring(23, waist, 22),
          ring(31, waist, 23),
          ring(47, waist - 1, 24, 2),
          ring(63, 37, 26.5, 2.5),
          ring(70, 39, 27.5, 2.5),
          ring(75, 41, 28.75, 2.75),
          ring(80, 43, 30, 3),
          ring(86, 45, 31.5, 3),
          ring(92, 46, 32.5, 2.75),
          ring(98, 46, 31.75, 2.75),
          ring(104, 45, 30, 2.5),
          ring(110, 42, 26, 2.5),
          ring(118, 35, 20, 2),
          ring(124, 22, 15, 1),
          ring(127, 16, 13, 1),
        ],
      };

  // Pivot at the base of the skull to keep the head closer to upright.
  const head = headFrame(trunk, posture);
  const skull = sections(head);
  const face: Solid = {
    group: "face",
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
  const parts: Solid[] = [
    pelvis,
    neck,
    chest,
    face,
    oval(head, skin, [-21, 17, 0], [3.5, 6, 4]),
    oval(head, skin, [21, 17, 0], [3.5, 6, 4]),
  ];
  // Cover the crown and back of the tilted head while leaving the
  // temple outlines to the drawn strands.
  if (posture === "deadlift") {
    parts.push({
      color: "var(--hair)",
      rings: [
        skull(12, 10, 5, -18, 3),
        skull(22, 17, 10, -15, 6),
        skull(31, 21, 17, -8, 7),
        skull(38, 22, 23, -2, 5),
        skull(44, 19, 21, 0, 3),
        skull(50, 12, 14, 0, 2),
        skull(53, 4, 5),
      ],
    });
  } else if (
    posture === "bridge" ||
    posture === "supine" ||
    posture === "crunch"
  ) {
    parts.push({
      color: "var(--hair)",
      rings: [
        skull(10, 12, 10, -11, 5),
        skull(18, 20, 17, -8, 8),
        skull(26, 23, 22, -5, 9),
        skull(34, 23, 25, -2, 7),
        skull(43, 20, 22, 0, 4),
        skull(50, 13, 15, 0, 2),
        skull(woman ? 54 : 55, 4, 5),
      ],
    });
  }
  if (woman) {
    for (const side of [-1, 1]) {
      // Carry the straps across the shoulders clear of the neck.
      const strap = (
        height: number,
        offset: number,
        radius: number,
        depth: number,
      ) =>
        [
          trunk.point(side * offset, height, 0),
          trunk.direction(radius, 0, 0),
          trunk.direction(0, 0, depth, height),
        ] as const;
      parts.push({
        color: fabric,
        group: "top",
        rings: [
          strap(100, 17, 6, 21),
          strap(108, 18, 5.5, 20),
          strap(116, 19, 5, 16.5),
          strap(121, 20, 5, 13),
          strap(124, 20, 5, 10),
          strap(126, 20, 4, 6),
          strap(127, 19, 3, 2),
        ],
      });
    }
    parts.push({
      color: skin,
      group: "torso",
      rings: [
        ring(22, 30, 22),
        ring(33, 30, 23),
        ring(43, waist, 22, 1),
        ring(55, 30, 24, 2),
        ring(68, 31, 26, 2),
      ],
    });
  }
  return parts;
}
