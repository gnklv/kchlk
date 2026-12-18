import { createTorso, standingLeg, lengths } from "../../domain/body";
import { defineMovement } from "../../domain/defineMovement";
import { dumbbellBicepsCurlRepetition } from "../../domain/dumbbellBicepsCurl";
import type { Point3 } from "../../domain/geometry";
import { advance, dumbbell } from "../../equipment/dumbbell";

export default defineMovement({
  repetition: dumbbellBicepsCurlRepetition,
  pose(progress, { shoulderOffset, hipOffset, thighRadius }) {
    const center: Point3 = [0, 0, 0];
    const trunk = createTorso(center, 0, shoulderOffset);
    const angle = ((8 + 116 * progress) * Math.PI) / 180;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    // The grip axis rotates in the elbow plane, perpendicular to the forearm.
    // Tilt the whole plane slightly to clear the hips without flaring the elbows.
    const outward =
      (hipOffset + thighRadius + 20 - shoulderOffset) /
      (lengths.upperArm + lengths.elbowToGrip);
    const down = Math.sqrt(1 - outward ** 2);
    function side(sign: -1 | 1) {
      const girdle = trunk.shoulderGirdle(sign);
      const x = sign * outward;
      const elbow = advance(girdle.shoulder, [x, -down, 0], lengths.upperArm);
      const grip = advance(elbow, [x * c, -down * c, s], lengths.elbowToGrip);
      const axis: Point3 = [-x * s, down * s, c];
      return {
        ...standingLeg(sign, hipOffset),
        ...girdle,
        elbow,
        ...dumbbell(grip, axis),
        tip: advance(grip, axis, 25),
      };
    }
    return {
      hammer: { progress, center, pitch: 0, left: side(-1), right: side(1) },
    };
  },
  track: ({ hammer }) => hammer.right.tip,
});
