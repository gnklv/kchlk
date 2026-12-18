import { createTorso, lengths, armToGrip, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { uprightBench } from "../../equipment/dimensions";
import { leverPoint, legStation } from "../../equipment/lever";
import { curlLever } from "../../equipment/curlLever";

export function seatedCurlPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const pitch = 0;
  const trunk = createTorso(center, pitch, shoulderOffset);
  const {
    stance,
    rollerRadius,
    rollerWidth,
    armLength,
    handleX,
    handleY,
    handleZ,
  } = legStation;
  const { shinDepth } = curlLever;
  const pivot: Point3 = [
    0,
    0,
    Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2),
  ];
  // Unlike the extension pad, the roller stays behind the lower calf.
  const angle = ((85 - 100 * progress) * Math.PI) / 180;
  const roller = leverPoint(pivot, angle, armLength, -shinDepth - rollerRadius);
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    {
      name: "Таз",
      point: trunk.point(0, -23, 0),
      target: [0, uprightBench.seatY, 0],
    },
    {
      name: "Спинка",
      point: trunk.point(0, 65, -28),
      target: [0, 65, uprightBench.backZ],
    },
  ];
  function side(sign: Side) {
    const { shoulder, clavicle } = trunk.shoulderGirdle(sign);
    const knee: Point3 = [sign * stance, pivot[1], pivot[2]];
    const grip: Point3 = [sign * handleX, handleY, handleZ];
    const ankle = leverPoint(knee, angle, lengths.shin, 0);
    const dy = (ankle[1] - knee[1]) / lengths.shin,
      dz = (ankle[2] - knee[2]) / lengths.shin;
    const suffix = sign === 1 ? " справа" : " слева";
    contacts.push(
      {
        name: "Опора колена" + suffix,
        point: knee,
        target: [sign * stance, pivot[1], pivot[2]],
      },
      {
        name: "Рукоять" + suffix,
        point: grip,
        target: [sign * handleX, handleY, handleZ],
      },
      {
        name: "Валик" + suffix,
        point: [
          knee[0],
          knee[1] + armLength * dy - shinDepth * dz,
          knee[2] + armLength * dz + shinDepth * dy,
        ],
        target: [
          sign * stance,
          roller[1] + rollerRadius * dz,
          roller[2] - rollerRadius * dy,
        ],
      },
    );
    return {
      hip: trunk.point(sign * hipOffset, 0, 0),
      knee,
      ankle,
      shoulder,
      clavicle,
      ...armToGrip(shoulder, grip, [sign * 0.65, 0, -1]),
      tip: [sign * (stance + rollerWidth / 2), roller[1], roller[2]] as Point3,
    };
  }
  return {
    progress,
    center,
    pitch,
    angle,
    pivot,
    roller,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1650, ease: cosineEase },
    { durationMs: 2150, ease: smoothStep },
  ),
  pose: (t, shape) => ({ seatedCurl: seatedCurlPose(t, shape) }),
  track: ({ seatedCurl }) => seatedCurl.right.tip,
});
