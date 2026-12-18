import {
  createTorso,
  standingLeg,
  lengths,
  type Side,
} from "../../domain/body";
import { defineMovement } from "../../domain/defineMovement";
import { dumbbellBicepsCurlRepetition } from "../../domain/dumbbellBicepsCurl";
import type { Point3 } from "../../domain/geometry";

export default defineMovement({
  repetition: dumbbellBicepsCurlRepetition,
  pose(progress, { shoulderOffset, hipOffset }) {
    const center: Point3 = [0, 0, 0];
    const trunk = createTorso(center, 0, shoulderOffset);
    // A small forward offset leaves room for the straight bar above the thighs.
    const lateral = 9;
    const forward = 10;
    const halfGrip = shoulderOffset + lateral;
    const elbowY =
      lengths.torso -
      Math.sqrt(lengths.upperArm ** 2 - lateral ** 2 - forward ** 2);
    const angle = ((20 + 124 * progress) * Math.PI) / 180;
    const bar: Point3 = [
      0,
      elbowY - lengths.elbowToGrip * Math.cos(angle),
      forward + lengths.elbowToGrip * Math.sin(angle),
    ];
    const onBar = (x: number): Point3 => [x, bar[1], bar[2]];
    const axis: Point3 = [1, 0, 0];
    function side(sign: Side) {
      const elbow: Point3 = [sign * halfGrip, elbowY, forward];
      return {
        ...standingLeg(sign, hipOffset),
        ...trunk.shoulderGirdle(sign),
        elbow,
        grip: onBar(elbow[0]),
        axis,
        plate: onBar(sign * 132),
        tip: onBar(sign * 166),
      };
    }
    return {
      barCurl: {
        progress,
        center,
        pitch: 0,
        bar,
        halfGrip,
        left: side(-1),
        right: side(1),
      },
    };
  },
  track: ({ barCurl }) => barCurl.right.tip,
});
