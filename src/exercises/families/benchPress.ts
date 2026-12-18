import { benchFloorZ } from "../equipment/dimensions";
import { advance, dumbbell } from "../equipment/dumbbell";
import { armToGrip, createTorso, lengths, type Side } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import type { getFigureProportions } from "../domain/proportions";
import { cosineEase, createRepetition, smoothStep } from "../domain/repetition";

export const benchRepetition = createRepetition(
  { durationMs: 2200, ease: cosineEase },
  { durationMs: 1600, ease: smoothStep },
);
type Shape = ReturnType<typeof getFigureProportions>;
type Support = "flat" | "incline";

// Bench axes stay fixed to the floor. +Y points to the head, +Z is vertical.
// Only the upper body and the back pad rotate about the hip line.
export function setup({ hipOffset, shoulderOffset }: Shape, support: Support) {
  const center: Point3 = [0, 0, 0];
  const pitch = support === "incline" ? Math.PI / 6 : 0;
  const torso = createTorso(center, pitch, shoulderOffset);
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
    return { hip, knee, ankle, ...torso.shoulderGirdle(sign) };
  }
  return { center, pitch, torso, side };
}

// At the bottom, place the elbow directly below the hand. The horizontal
// reach left over from the upper arm fixes the grip for that body shape.
function reach(towardFeet: number, rise: number) {
  return Math.sqrt(
    lengths.upperArm ** 2 - towardFeet ** 2 - (rise - lengths.elbowToGrip) ** 2,
  );
}
function topHeight(offset: number) {
  return (
    Math.sqrt((lengths.upperArm + lengths.elbowToGrip) ** 2 - offset ** 2) -
    0.02
  );
}
export function getBarbellBenchPressPose(
  progress: number,
  shape: Shape,
  support: Support = "flat",
) {
  const { center, pitch, torso, side } = setup(shape, support);
  const shoulder = torso.shoulderGirdle(1).shoulder;
  const bottom = torso.point(0, pitch ? 96 : 82, shape.benchChestDepth + 3.5);
  const towardFeet = shoulder[1] - bottom[1];
  const reachX = reach(towardFeet, bottom[2] - shoulder[2]);
  const halfGrip = shape.shoulderOffset + reachX;
  const topZ = shoulder[2] + topHeight(reachX);
  const y = shoulder[1] - towardFeet * smoothStep(progress);
  const z = topZ + (bottom[2] - topZ) * progress;
  const bar: Point3 = [0, y, z];
  function arm(sign: Side) {
    const body = side(sign);
    const grip: Point3 = [sign * halfGrip, y, z];
    return {
      ...body,
      ...armToGrip(body.shoulder, grip, [sign * reachX, -towardFeet, 0]),
      plate: [sign * 139, y, z] as Point3,
      tip: [sign * 166, y, z] as Point3,
    };
  }
  return {
    progress,
    center,
    pitch,
    bar,
    halfGrip,
    left: arm(-1),
    right: arm(1),
  };
}

export function getDumbbellBenchPressPose(
  progress: number,
  shape: Shape,
  support: Support,
) {
  const { center, pitch, side } = setup(shape, support);
  const towardFeet = pitch ? 32 : 36;
  const rise = 41;
  const reachX = reach(towardFeet, rise);
  const topOffset = -6;
  const spread = 1 - (1 - progress) ** 2;
  const x = shape.shoulderOffset + topOffset + (reachX - topOffset) * spread;
  const top = topHeight(topOffset);
  function arm(sign: Side) {
    const body = side(sign);
    const grip: Point3 = [
      sign * x,
      body.shoulder[1] - towardFeet * smoothStep(progress),
      body.shoulder[2] + top + (rise - top) * progress,
    ];
    // A slight turn keeps the inner plates clear of the chest.
    const turn = 0.28 * spread;
    const axis: Point3 = [sign * Math.cos(turn), Math.sin(turn), 0];
    return {
      ...body,
      ...armToGrip(body.shoulder, grip, [sign * reachX, -towardFeet, 0]),
      ...dumbbell(grip, axis),
      tip: advance(grip, axis, 25),
    };
  }
  return { progress, center, pitch, left: arm(-1), right: arm(1) };
}
export type BenchPose =
  | ReturnType<typeof getBarbellBenchPressPose>
  | ReturnType<typeof getDumbbellBenchPressPose>;
