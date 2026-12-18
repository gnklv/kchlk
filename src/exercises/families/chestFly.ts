import { lengths, type Side, createTorso } from "../domain/body";
import { cosineEase, createRepetition, smoothStep } from "../domain/repetition";
import type { Point3 } from "../domain/geometry";
import type { getFigureProportions } from "../domain/proportions";
import { benchFloorZ, uprightBench } from "../equipment/dimensions";
import { dumbbell } from "../equipment/dumbbell";
import { setup } from "./benchPress";

export const flyRepetition = createRepetition(
  { durationMs: 1600, ease: smoothStep },
  { durationMs: 2200, ease: cosineEase },
);
type Shape = ReturnType<typeof getFigureProportions>;

function seated({ shoulderOffset, hipOffset }: Shape) {
  const center: Point3 = [0, 0, 0];
  const torso = createTorso(center, 0, shoulderOffset);
  function side(sign: Side) {
    const stance = 43;
    const depth = Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2);
    const hip: Point3 = [sign * hipOffset, 0, 0];
    const knee: Point3 = [sign * stance, 0, depth];
    const ankle: Point3 = [sign * stance, uprightBench.floorY + 17, depth];
    return { hip, knee, ankle, ...torso.shoulderGirdle(sign) };
  }
  return { center, pitch: 0, side };
}

// In both local frames +Z points away from the chest and +Y toward the head.
// The arm rotates as a mildly flexed pair of segments around the shoulder.
export function chestFlyPose(
  kind: "flat" | "machine",
  progress: number,
  shape: Shape,
) {
  const flat = kind === "flat";
  const { center, pitch, side } = flat ? setup(shape, "flat") : seated(shape);
  const drop = flat ? 15 : 9;
  const upper = Math.sqrt(lengths.upperArm ** 2 - drop ** 2);
  const bend = 0.32;
  const reach = Math.hypot(
    upper + lengths.elbowToGrip * Math.cos(bend),
    lengths.elbowToGrip * Math.sin(bend),
  );
  const offset = Math.atan2(
    lengths.elbowToGrip * Math.sin(bend),
    upper + lengths.elbowToGrip * Math.cos(bend),
  );
  const closed = Math.acos(((flat ? 21 : 14) - shape.shoulderOffset) / reach);
  const open = offset + 0.04;
  const angle = open + (closed - open) * progress;
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function arm(sign: Side) {
    const body = side(sign);
    const [x, y] = body.shoulder;
    const elbow: Point3 = [
      x + sign * upper * Math.cos(angle - offset),
      y - drop,
      upper * Math.sin(angle - offset),
    ];
    const grip: Point3 = [
      elbow[0] + sign * lengths.elbowToGrip * Math.cos(angle - offset + bend),
      y - drop,
      elbow[2] + lengths.elbowToGrip * Math.sin(angle - offset + bend),
    ];
    const axis: Point3 = [0, 1, 0];
    const handle: Point3 = [
      x + sign * reach * Math.cos(angle),
      y - drop,
      reach * Math.sin(angle),
    ];
    const suffix = sign === 1 ? " справа" : " слева";
    const [ax, ay, az] = body.ankle;
    const load = dumbbell(handle, axis);
    contacts.push(
      {
        name: "Опора" + suffix,
        point: body.ankle,
        target: flat
          ? [ax, ay, benchFloorZ + 18]
          : [ax, uprightBench.floorY + 17, az],
      },
      { name: "Хват" + suffix, point: grip, target: handle },
    );
    return { ...body, elbow, ...load, grip, handle };
  }
  return {
    kind,
    center,
    pitch,
    progress,
    left: arm(-1),
    right: arm(1),
    contacts,
  };
}
