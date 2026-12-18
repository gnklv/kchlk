import { createTorso, lengths, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import { holdTimeline } from "../../domain/repetition";

// Lowest point of the toe on the upright sole at the shoe's 0.27 rad yaw.
// Project the sole ellipse onto the vertical and take its support point.
const c = Math.cos(0.27),
  s = Math.sin(0.27);
const radius = Math.hypot(12.35 * s, 26.7 * c);
const toeHeight = 14 * c + radius;
const toeOffset = 14 * s + ((26.7 ** 2 - 12.35 ** 2) * s * c) / radius;

export function plankPose({
  hipOffset,
  shoulderOffset,
  armRadius,
}: {
  hipOffset: number;
  shoulderOffset: number;
  armRadius: number;
}) {
  const center: Point3 = [0, 0, 0];
  const elbowHeight = (10 * armRadius) / 15;
  const palmHeight = (4 * armRadius) / 15;
  const shoulderHeight = lengths.upperArm + elbowHeight;
  // One straight axis from the shoulder midpoint through the pelvis to the ankles.
  const pitch = Math.acos(
    (shoulderHeight - toeHeight) /
      (lengths.torso + lengths.thigh + lengths.shin),
  );
  const trunk = createTorso(center, pitch, shoulderOffset);
  const floorY = lengths.torso * Math.cos(pitch) - shoulderHeight;
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function side(sign: Side) {
    const x = sign * hipOffset;
    const hip = trunk.point(x, 0, 0);
    const knee = trunk.point(x, -lengths.thigh, 0);
    const ankle = trunk.point(x, -lengths.thigh - lengths.shin, 0);
    const { clavicle, shoulder } = trunk.shoulderGirdle(sign);
    const elbow: Point3 = [
      shoulder[0],
      shoulder[1] - lengths.upperArm,
      shoulder[2],
    ];
    const grip: Point3 = [
      elbow[0],
      floorY + palmHeight,
      elbow[2] +
        Math.sqrt(lengths.elbowToGrip ** 2 - (elbowHeight - palmHeight) ** 2),
    ];
    const suffix = sign === 1 ? " справа" : " слева";
    function contact(name: string, point: Point3) {
      contacts.push({
        name: name + suffix,
        point,
        target: [point[0], floorY, point[2]],
      });
    }
    contact("Опора носка", [
      ankle[0] + sign * toeOffset,
      ankle[1] - toeHeight,
      ankle[2] - 15,
    ]);
    contact("Локоть", [elbow[0], elbow[1] - elbowHeight, elbow[2]]);
    contact("Ладонь", [grip[0], grip[1] - palmHeight, grip[2]]);
    return { hip, knee, ankle, clavicle, shoulder, elbow, grip };
  }
  return {
    center,
    pitch,
    floorY,
    progress: 0,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: holdTimeline,
  pose: (_, shape) => ({ plank: plankPose(shape) }),
  track: ({ plank }) => plank.right.grip,
});
