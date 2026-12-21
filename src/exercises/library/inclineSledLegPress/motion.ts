import { createTorso, lengths, armToGrip, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import {
  onRail,
  onPlate,
  carriage,
  shoeAngle,
  sledPitch,
  stance,
} from "../../equipment/sled";

export function legPressPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0],
    pitch = sledPitch;
  const torso = createTorso(center, pitch, shoulderOffset);
  const distance = 193 - 55 * progress;
  const { hub, plate } = carriage(distance);
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function side(sign: Side) {
    const x = sign * stance;
    const hip = torso.point(sign * hipOffset, 0, 0);
    const ankle = onRail(distance, 18, x);
    const knee = solveJoint(hip, ankle, lengths.thigh, lengths.shin, [
      sign * 0.16,
      1,
      -1,
    ]);
    const { shoulder, clavicle } = torso.shoulderGirdle(sign);
    const grip: Point3 = [sign * 57, 0, 9];
    const suffix = sign === 1 ? " справа" : " слева";
    contacts.push(
      {
        name: "Опора" + suffix,
        point: torso.point(sign * 14, 85, -27),
        target: [
          sign * 14,
          85 * Math.cos(pitch) + 27 * Math.sin(pitch),
          85 * Math.sin(pitch) - 27 * Math.cos(pitch),
        ],
      },
      { name: "Хват" + suffix, point: grip, target: [sign * 57, 0, 9] },
      {
        name: "Стопа" + suffix,
        point: onPlate(ankle, x, 0, 17),
        target: onPlate(plate, x, -13, 0),
      },
    );
    return {
      hip,
      knee,
      ankle,
      shoulder,
      clavicle,
      ...armToGrip(shoulder, grip, [sign * 0.3, -1, 0]),
      tip: [sign * 111, hub[1], hub[2]] as Point3,
    };
  }
  const left = side(-1),
    right = side(1);
  return {
    center,
    pitch,
    progress,
    // Normal to both 45-degree rails. Scale the visual cue by shin length.
    kneeLeverage:
      (Math.abs(
        right.knee[1] - right.ankle[1] - (right.knee[2] - right.ankle[2]),
      ) *
        Math.SQRT1_2) /
      lengths.shin,
    shoeAngle,
    plate,
    hub,
    left,
    right,
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 2200, ease: cosineEase },
    { durationMs: 1650, ease: smoothStep },
  ),
  pose: (t, shape) => ({ sled: legPressPose(t, shape) }),
  track: ({ sled }) => sled.right.tip,
});
