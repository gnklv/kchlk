import { armToGrip, createTorso, lengths, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import { holdTimeline } from "../../domain/repetition";
import type { getFigureProportions } from "../../domain/proportions";

import { sidePlankTrunk } from "./frames";

export function sidePlankPose({
  hipOffset,
  shoulderOffset,
  armRadius,
}: ReturnType<typeof getFigureProportions>) {
  const center: Point3 = [0, 0, 0];
  const size = armRadius / 15;
  const legLength = lengths.thigh + lengths.shin;
  // The parallel shoes meet at their widest sole ring, 15 units below the ankle.
  const soleRadius = 12.35;
  const run = Math.sqrt(legLength ** 2 - (hipOffset - soleRadius) ** 2);
  const reach = lengths.torso + run + 15;
  const spread = shoulderOffset - 2 * soleRadius;
  const elbowHeight = 10 * size;
  const palmHeight = 4 * size;
  // Solve reach*sin(tilt) - spread*cos(tilt) = shoulder height above mat.
  const tilt =
    Math.atan2(spread, reach) +
    Math.asin((lengths.upperArm + elbowHeight) / Math.hypot(reach, spread));
  const { point } = sidePlankTrunk({ tilt, shoulderOffset });
  const trunk = createTorso(center, 0, shoulderOffset);
  function leg(sign: Side) {
    const hip: Point3 = [sign * hipOffset, 0, 0];
    const ankle: Point3 = [sign * soleRadius, -run, 0];
    const t = lengths.thigh / legLength;
    const knee: Point3 = [hip[0] + (ankle[0] - hip[0]) * t, -run * t, 0];
    return { hip, knee, ankle, ...trunk.shoulderGirdle(sign) };
  }
  const top = leg(-1);
  const lower = leg(1);
  function down(distance: number, forward = 0): Point3 {
    return [
      shoulderOffset + distance * Math.cos(tilt),
      lengths.torso - distance * Math.sin(tilt),
      forward,
    ];
  }
  const drop = elbowHeight - palmHeight;
  const local = {
    left: {
      ...top,
      ...armToGrip(top.shoulder, [-hipOffset - 25, 6, 12], [-1, 0, -0.65]),
    },
    right: {
      ...lower,
      elbow: down(lengths.upperArm),
      grip: down(
        lengths.upperArm + drop,
        Math.sqrt(lengths.elbowToGrip ** 2 - drop ** 2),
      ),
    },
  };
  function world({
    hip,
    knee,
    ankle,
    clavicle,
    shoulder,
    elbow,
    grip,
  }: typeof local.right) {
    return {
      hip: point(...hip),
      knee: point(...knee),
      ankle: point(...ankle),
      clavicle: point(...clavicle),
      shoulder: point(...shoulder),
      elbow: point(...elbow),
      grip: point(...grip),
    };
  }
  const right = world(local.right);
  const floorY = right.elbow[1] - elbowHeight;
  function contact(name: string, point: Point3, height = 0) {
    const [x, y, z] = point;
    return {
      name,
      point: [x, y - height, z] as Point3,
      target: [x, floorY, z] as Point3,
    };
  }
  return {
    center,
    pitch: 0,
    tilt,
    shoulderOffset,
    floorY,
    progress: 0,
    local,
    left: world(local.left),
    right,
    contacts: [
      contact("Опора стопы справа", point(2 * soleRadius, -run - 15, 14)),
      contact("Опора локтя справа", right.elbow, elbowHeight),
      contact("Ладонь справа", right.grip, palmHeight),
    ],
  };
}
export default defineMovement({
  repetition: holdTimeline,
  pose: (_, shape) => ({ sidePlank: sidePlankPose(shape) }),
  track: ({ sidePlank }) => sidePlank.right.grip,
});
