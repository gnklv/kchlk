import { getDumbbellLateralRaisePose } from "./dumbbellLateralRaise";
import { getLatPulldownPose } from "./latPulldown";
import { getConventionalBarbellDeadliftPose } from "./conventionalBarbellDeadlift";
import { getBarbellBenchPressPose } from "./barbellBenchPress";
import { getBarbellSquatPose } from "./barbellSquat";
import {
  createTorso,
  flexion,
  lengths,
  restingLeftArm,
  standingLeg,
  thoracicBase,
} from "./body";
import {
  getDumbbellBicepsCurlArm,
  getDumbbellBicepsCurlPose,
} from "./dumbbellBicepsCurl";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

export type InspectionPose = {
  bones: [Point3, Point3][];
  angles: { name: string; point: Point3; degrees: number }[];
  contacts: { name: string; point: Point3; target: Point3 }[];
  lengths: { name: string; a: Point3; b: Point3; expected: number }[];
};

export function getInspectionPose(
  exercise:
    | "dumbbellLateralRaise"
    | "latPulldown"
    | "conventionalBarbellDeadlift"
    | "barbellBenchPress"
    | "barbellSquat"
    | "dumbbellBicepsCurl",
  woman: boolean,
  progress: number,
): InspectionPose {
  const shape = getFigureProportions(woman);
  const { shoulderOffset, hipOffset, thighRadius } = shape;
  const squat =
    exercise === "barbellSquat" ? getBarbellSquatPose(progress, shape) : null;
  const bench =
    exercise === "barbellBenchPress"
      ? getBarbellBenchPressPose(progress, shape)
      : null;
  const deadlift =
    exercise === "conventionalBarbellDeadlift"
      ? getConventionalBarbellDeadliftPose(progress, shape)
      : null;
  const pulldown =
    exercise === "latPulldown" ? getLatPulldownPose(progress, shape) : null;
  const raise =
    exercise === "dumbbellLateralRaise"
      ? getDumbbellLateralRaisePose(progress, shape)
      : null;
  const stance = pulldown ?? deadlift ?? squat;
  const start = pulldown
    ? getLatPulldownPose(0, shape)
    : bench
      ? getBarbellBenchPressPose(0, shape)
      : null;
  const center: Point3 = stance?.center ?? [0, 0, 0];
  const torso = createTorso(
    center,
    stance?.pitch ?? 0,
    shoulderOffset,
    pulldown?.extension,
  );
  const chest = torso.point(0, lengths.torso, 0);
  const result: InspectionPose = {
    bones: [],
    angles: [],
    contacts: [],
    lengths: [],
  };
  function bone(name: string, a: Point3, b: Point3, expected: number) {
    result.bones.push([a, b]);
    result.lengths.push({ name, a, b, expected });
  }
  function angle(name: string, a: Point3, point: Point3, b: Point3) {
    result.angles.push({ name, point, degrees: 180 * flexion(a, point, b) });
  }
  if (pulldown) {
    const pivot = torso.point(0, thoracicBase, 0);
    bone("Нижняя часть корпуса", center, pivot, thoracicBase);
    bone("Грудной отдел", pivot, chest, lengths.torso - thoracicBase);
  } else bone("Корпус", center, chest, lengths.torso);
  for (const sign of [-1, 1] as const) {
    const side = sign === 1 ? "справа" : "слева";
    const half = (raise ?? bench ?? stance)?.[sign === 1 ? "right" : "left"];
    const { hip, knee, ankle } = half ?? standingLeg(sign, hipOffset);
    const girdle = half ?? torso.shoulderGirdle(sign);
    const { clavicle, shoulder } = girdle;
    const { elbow, grip } =
      half ??
      (sign === 1
        ? getDumbbellBicepsCurlArm(progress, shoulderOffset)
        : restingLeftArm(shoulder, hipOffset + thighRadius));
    bone("Таз " + side, center, hip, hipOffset);
    bone("Бедро " + side, hip, knee, lengths.thigh);
    bone("Голень " + side, knee, ankle, lengths.shin);
    bone("Плечевой пояс " + side, chest, clavicle, Math.hypot(10, 11));
    bone(
      "Ключица " + side,
      clavicle,
      shoulder,
      Math.hypot(shoulderOffset - 10, 11),
    );
    bone("Плечо " + side, shoulder, elbow, lengths.upperArm);
    bone("От локтя до хвата " + side, elbow, grip, lengths.elbowToGrip);
    // The axis through each hip and shoulder follows the torso, avoiding
    // a spurious lateral angle caused by pelvis or shoulder width.
    angle(
      "Тазобедренный сустав " + side,
      torso.point(sign * hipOffset, lengths.torso, 0),
      hip,
      knee,
    );
    angle("Колено " + side, hip, knee, ankle);
    const up = torso.direction(0, 1, 0, lengths.torso);
    angle(
      "Плечо " + side,
      [shoulder[0] + up[0], shoulder[1] + up[1], shoulder[2] + up[2]],
      shoulder,
      elbow,
    );
    angle("Локоть " + side, shoulder, elbow, grip);
    // Feet are anchored at the ankles in the current skeleton.
    const anchor: Point3 = start
      ? start[sign === 1 ? "right" : "left"].ankle
      : deadlift
        ? [sign * 32, -193, 0]
        : squat
          ? [sign * 49, -193, 0]
          : standingLeg(sign, hipOffset).ankle;
    result.contacts.push({
      name: "Опора " + side,
      point: ankle,
      target: anchor,
    });
    const loaded = bench ?? stance;
    if (loaded) {
      const { bar } = loaded;
      result.contacts.push({
        name: "Хват " + side,
        point: grip,
        target: [
          sign *
            (pulldown?.halfGrip ?? bench?.halfGrip ?? deadlift?.halfGrip ?? 99),
          bar[1],
          bar[2],
        ],
      });
    } else if (raise) {
      const { frontPlate: a, rearPlate: b } =
        sign === 1 ? raise.right : raise.left;
      result.contacts.push({
        name: "Хват " + side,
        point: grip,
        target: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      });
    } else if (sign === 1) {
      const { down, forward } = getDumbbellBicepsCurlPose(progress);
      result.contacts.push({
        name: "Хват " + side,
        point: grip,
        target: [elbow[0], elbow[1] - down, elbow[2] + forward],
      });
    }
  }
  if (bench) {
    const world = ([x, y, z]: Point3): Point3 => [x, z, -y];
    result.bones = result.bones.map(([a, b]) => [world(a), world(b)]);
    result.lengths = result.lengths.map((l) => ({
      ...l,
      a: world(l.a),
      b: world(l.b),
    }));
    result.angles = result.angles.map((a) => ({ ...a, point: world(a.point) }));
    result.contacts = result.contacts.map((c) => ({
      ...c,
      point: world(c.point),
      target: world(c.target),
    }));
  }
  return result;
}
