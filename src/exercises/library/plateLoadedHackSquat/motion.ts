import { createTorso, lengths, armToGrip, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";

// Local Y runs up the guides. Local Z runs along the fixed footplate.
export function hackSquatPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const pitch = -Math.PI / 4;
  const machine = createTorso([0, 0, 0], pitch, 0);
  const travel = -79 * progress;
  const center = machine.point(0, travel, 0);
  const rider = createTorso(center, pitch, shoulderOffset);
  const hub = rider.point(0, 67, -64);
  const platform = machine.point(0, -205, 57);
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function side(sign: Side) {
    const x = sign * 43;
    const hip = rider.point(sign * hipOffset, 0, 0);
    const ankle = machine.point(x, -188, 45);
    const knee = solveJoint(
      hip,
      ankle,
      lengths.thigh,
      lengths.shin,
      machine.direction(sign * 0.13, 0, 1),
    );
    const { shoulder, clavicle } = rider.shoulderGirdle(sign);
    const handleX = sign * 62;
    const grip = rider.point(handleX, 116, 53);
    const arm = armToGrip(
      shoulder,
      grip,
      machine.direction(sign * 0.35, -1, 0),
    );
    const suffix = sign === 1 ? " справа" : " слева";
    contacts.push(
      {
        name: "Опора" + suffix,
        point: [x, ankle[1] - 17 * Math.SQRT1_2, ankle[2] + 17 * Math.SQRT1_2],
        target: machine.point(x, -205, 45),
      },
      {
        name: "Хват" + suffix,
        point: arm.grip,
        target: machine.point(handleX, travel + 116, 53),
      },
      {
        name: "Плечо" + suffix,
        point: rider.point(sign * 36, 123, 0),
        target: machine.point(sign * 36, travel + 123, 0),
      },
      {
        name: "Спинка" + suffix,
        point: rider.point(sign * 14, 85, -27),
        target: machine.point(sign * 14, travel + 85, -27),
      },
    );
    return {
      hip,
      knee,
      ankle,
      shoulder,
      clavicle,
      ...arm,
      tip: [sign * 110, hub[1], hub[2]] as Point3,
    };
  }
  return {
    center,
    pitch,
    progress,
    hub,
    platform,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 2100, ease: cosineEase },
    { durationMs: 1650, ease: smoothStep },
  ),
  pose: (progress, shape) => ({ hack: hackSquatPose(progress, shape) }),
  track: ({ hack }) => hack.right.tip,
});
