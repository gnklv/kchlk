import { benchFloorZ } from "../equipment/dimensions";
import { armToGrip, createTorso, lengths, type Side } from "./body";
import type { Point3 } from "./geometry";
import type { getFigureProportions } from "./proportions";
import { cosineEase, createRepetition, smoothStep } from "./repetition";

export const barbellBenchPressRepetition = createRepetition(
  { durationMs: 2200, ease: cosineEase },
  { durationMs: 1600, ease: smoothStep },
);

// Torso-local axes: +Y points to the head, +Z points away from the pad.
export { benchFloorZ, benchPadZ } from "../equipment/dimensions";

export function getBarbellBenchPressPose(
  progress: number,
  {
    hipOffset,
    shoulderOffset,
    benchChestDepth,
  }: ReturnType<typeof getFigureProportions>,
) {
  const center: Point3 = [0, 0, 0];
  const torso = createTorso(center, 0, shoulderOffset);
  // The bottom target includes the bar radius above each chest contour.
  const bottomZ = benchChestDepth + 3.5;
  const towardFeet = lengths.torso - 82;
  // Solve the grip once from vertical forearms at the bottom. Keep that
  // span at lockout, just inside the singular straight-arm reach.
  const reachX = Math.sqrt(
    lengths.upperArm ** 2 -
      towardFeet ** 2 -
      (bottomZ - lengths.elbowToGrip) ** 2,
  );
  const halfGrip = shoulderOffset + reachX;
  const topZ =
    Math.sqrt((lengths.upperArm + lengths.elbowToGrip) ** 2 - reachX ** 2) -
    0.02;
  const barY = lengths.torso - towardFeet * smoothStep(progress);
  const barZ = topZ + (bottomZ - topZ) * progress;
  const bar: Point3 = [0, barY, barZ];

  function side(sign: Side) {
    const hip: Point3 = [sign * hipOffset, 0, 0];
    const kneeY = -Math.sqrt(
      lengths.thigh ** 2 - (51 - hipOffset) ** 2 - 17 ** 2,
    );
    const knee: Point3 = [sign * 51, kneeY, -17];
    const ankleZ = benchFloorZ + 18;
    const ankle: Point3 = [
      sign * 60,
      kneeY - Math.sqrt(lengths.shin ** 2 - 9 ** 2 - (ankleZ - knee[2]) ** 2),
      ankleZ,
    ];
    const { clavicle, shoulder } = torso.shoulderGirdle(sign);
    const grip: Point3 = [sign * halfGrip, barY, barZ];
    const { elbow } = armToGrip(shoulder, grip, [
      sign * reachX,
      -towardFeet,
      0,
    ]);
    return {
      hip,
      knee,
      ankle,
      clavicle,
      shoulder,
      elbow,
      grip,
      plate: torso.point(sign * 139, barY, barZ),
      tip: torso.point(sign * 166, barY, barZ),
    };
  }
  return {
    progress,
    center,
    pitch: 0,
    bar,
    halfGrip,
    left: side(-1),
    right: side(1),
  };
}
