import { createTorso, lengths, type Side } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import { defineMovement } from "../domain/defineMovement";
import type { createRepetition } from "../domain/repetition";
export const floorY = -210;
const ankleX = 32;
const ankleY = floorY + 17;
const halfGrip = 63;
const arm = lengths.upperArm + lengths.elbowToGrip;

type Shape = { hipOffset: number; shoulderOffset: number };
function dimensions({ hipOffset, shoulderOffset }: Shape) {
  const kneeX =
    ankleX +
    ((hipOffset - ankleX) * lengths.shin) / (lengths.shin + lengths.thigh);
  const shin = Math.sqrt(lengths.shin ** 2 - (kneeX - ankleX) ** 2);
  const thigh = Math.sqrt(lengths.thigh ** 2 - (hipOffset - kneeX) ** 2);

  const armReachSq = arm ** 2 - (halfGrip - shoulderOffset) ** 2;
  return { shin, thigh, kneeX, armReachSq, ankleY };
}
type Solution = {
  hipY: number;
  hipZ: number;
  kneeZ: number;
  pitch: number;
  barZ: number;
  barY: number;
};
type Strategy = (
  progress: number,
  body: ReturnType<typeof dimensions>,
) => Solution;

// Each strategy solves the sagittal plane. Both use the same stance,
// bilateral joint construction, fixed grip and bar attachments.
export function createBarbellHinge(
  solve: Strategy,
  { kneeDrive }: { kneeDrive: boolean },
) {
  return function pose(progress: number, shape: Shape) {
    const { hipOffset, shoulderOffset } = shape;
    const body = dimensions(shape);
    const { kneeX, shin } = body;
    const { hipY, hipZ, kneeZ, pitch, barY, barZ } = solve(progress, body);
    const kneeY = ankleY + Math.sqrt(shin ** 2 - kneeZ ** 2);
    const bar: Point3 = [0, barY, barZ];
    const center: Point3 = [0, hipY, hipZ];
    const trunk = createTorso(center, pitch, shoulderOffset);
    function side(sign: Side) {
      const { shoulder, clavicle } = trunk.shoulderGirdle(sign);
      const onBar = (x: number): Point3 => [sign * x, barY, barZ];
      const grip = onBar(halfGrip);
      const along = (i: 0 | 1 | 2) =>
        shoulder[i] + ((grip[i] - shoulder[i]) * lengths.upperArm) / arm;
      const elbow: Point3 = [along(0), along(1), along(2)];
      return {
        hip: trunk.point(sign * hipOffset, 0, 0),
        knee: [sign * kneeX, kneeY, kneeZ] as Point3,
        ankle: [sign * ankleX, ankleY, 0] as Point3,
        shoulder,
        clavicle,
        elbow,
        grip,
        plate: onBar(139),
        tip: onBar(166),
      };
    }
    return {
      progress,
      kneeDrive,
      center,
      pitch,
      bar,
      halfGrip,
      left: side(-1),
      right: side(1),
    };
  };
}
type HingeSolver = ReturnType<typeof createBarbellHinge>;
export type HingePose = ReturnType<HingeSolver>;
export function barbellHingeMovement(
  repetition: ReturnType<typeof createRepetition>,
  solve: HingeSolver,
) {
  return defineMovement({
    repetition,
    pose: (t, shape) => ({ deadlift: solve(t, shape) }),
    track: ({ deadlift }) => deadlift.right.tip,
  });
}
