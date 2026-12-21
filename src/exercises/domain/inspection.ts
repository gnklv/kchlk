import { sidePlankTrunk } from "../library/forearmSidePlank/frames";
import { legStation } from "../equipment/lever";
import { uprightBench, thrustSupport } from "../equipment/dimensions";
import { fullPose } from "./skeleton";
import { movements, type ExerciseId } from "./movements";
import {
  createTorso,
  flexion,
  lengths,
  standingLeg,
  thoracicBase,
} from "./body";
import { getDumbbellBicepsCurlPose } from "./dumbbellBicepsCurl";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

export type InspectionPose = {
  bones: [Point3, Point3][];
  angles: { name: string; point: Point3; degrees: number }[];
  contacts: { name: string; point: Point3; target: Point3 }[];
  lengths: { name: string; a: Point3; b: Point3; expected: number }[];
};

export function getInspectionPose(
  exercise: ExerciseId,
  woman: boolean,
  progress: number,
): InspectionPose {
  const shape = getFigureProportions(woman);
  const { shoulderOffset, hipOffset } = shape;
  const sample = movements[exercise].pose;
  const frame = sample(progress, shape);
  const pose = fullPose(frame, shape);
  const { center, pitch } = pose;
  // Machine and bench foot positions depend on the setup of the model.
  const start =
    "freeRow" in frame ||
    "press" in frame ||
    "thrust" in frame ||
    "bench" in frame ||
    "cablePull" in frame
      ? fullPose(sample(0, shape), shape)
      : undefined;
  const torso =
    "sidePlank" in frame
      ? sidePlankTrunk(frame.sidePlank)
      : createTorso(
          center,
          pitch,
          shoulderOffset,
          "extension" in pose && typeof pose.extension === "number"
            ? pose.extension
            : 0,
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
  if ("crunch" in frame || "cablePull" in frame) {
    const pivot = torso.point(0, thoracicBase, 0);
    bone("Нижняя часть корпуса", center, pivot, thoracicBase);
    bone("Грудной отдел", pivot, chest, lengths.torso - thoracicBase);
  } else bone("Корпус", center, chest, lengths.torso);
  for (const sign of [-1, 1] as const) {
    const side = sign === 1 ? "справа" : "слева";
    const key = sign === 1 ? "right" : "left";
    const half = pose[key];
    const { hip, knee, ankle, clavicle, shoulder, elbow, grip } = half;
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
    if ("wrist" in half && half.wrist) {
      bone("Предплечье " + side, elbow, half.wrist, 59);
      bone("Кисть " + side, half.wrist, grip, 14);
    } else bone("От локтя до хвата " + side, elbow, grip, lengths.elbowToGrip);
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
    if ("rig" in frame) {
      if (sign === 1) {
        const base = sample(0, shape);
        if ("rig" in base)
          for (const [limb, joint] of frame.rig.anchors) {
            const lunge = exercise === "dumbbellForwardLunge";
            if (lunge || exercise === "standingDumbbellCalfRaise") {
              const toe = lunge ? 39.6 : 31;
              const { ankle, shoeAngle: a } = frame.rig[limb];
              const point: Point3 = [
                ankle[0],
                ankle[1] + toe * Math.sin(a) - 17 * Math.cos(a),
                ankle[2] + toe * Math.cos(a) + 17 * Math.sin(a),
              ];
              result.contacts.push({
                name: "Опора носка " + limb,
                point,
                target: [lunge ? -37 : limb === "left" ? -38 : 38, -212, toe],
              });
              continue;
            }
            const point = frame.rig[limb][joint],
              target = base.rig[limb][joint];
            if (point && target)
              result.contacts.push({
                name:
                  "Опора " + joint + (limb === "left" ? " слева" : " справа"),
                point,
                target,
              });
          }
      }
      continue;
    }
    if ("contacts" in pose) {
      if (sign === 1) result.contacts.push(...pose.contacts);
      continue;
    }
    if ("goblet" in frame) {
      const [, y, z] = frame.goblet.weight.frontPlate;
      result.contacts.push(
        { name: "Опора " + side, point: ankle, target: [sign * 49, -193, 0] },
        { name: "Хват " + side, point: grip, target: [sign * 13, y - 11, z] },
      );
      continue;
    }
    if ("legExtension" in frame) {
      const { pivot, roller } = frame.legExtension;
      const {
        stance,
        handleX,
        handleY,
        handleZ,
        armLength,
        rollerRadius,
        shinDepth,
      } = legStation;
      const dy = (ankle[1] - knee[1]) / lengths.shin,
        dz = (ankle[2] - knee[2]) / lengths.shin;
      result.contacts.push(
        {
          name: "Опора колена " + side,
          point: knee,
          target: [sign * stance, pivot[1], pivot[2]],
        },
        {
          name: "Валик " + side,
          point: [
            knee[0],
            knee[1] + armLength * dy + shinDepth * dz,
            knee[2] + armLength * dz - shinDepth * dy,
          ],
          target: [
            sign * stance,
            roller[1] - rollerRadius * dz,
            roller[2] + rollerRadius * dy,
          ],
        },
        {
          name: "Хват " + side,
          point: grip,
          target: [sign * handleX, handleY, handleZ],
        },
      );
      continue;
    }
    // Other movements keep both ankles fixed.
    const anchor: Point3 = start
      ? start[key].ankle
      : "deadlift" in frame
        ? [sign * 32, -193, 0]
        : "pose" in frame
          ? [sign * 49, -193, 0]
          : standingLeg(sign, hipOffset).ankle;
    result.contacts.push({
      name: "Опора " + side,
      point: ankle,
      target: anchor,
    });
    if ("bar" in pose) {
      const { bar } = pose;
      const halfGrip = "halfGrip" in pose ? pose.halfGrip : 99;
      result.contacts.push({
        name: "Хват " + side,
        point: grip,
        target: [sign * halfGrip, bar[1], bar[2]],
      });
    } else if ("frontPlate" in half) {
      const { frontPlate: a, rearPlate: b } = half;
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
  if ("press" in frame || "legExtension" in frame) {
    const { seatY, backZ } = uprightBench;
    result.contacts.push(
      { name: "Сиденье", point: torso.point(0, -23, 0), target: [0, seatY, 0] },
      {
        name: "Спинка",
        point: torso.point(0, 86, -28),
        target: [0, 86, backZ],
      },
    );
  }
  if ("thrust" in frame) {
    const { edge, backHeight, backDepth } = thrustSupport;
    result.contacts.push({
      name: "Край скамьи",
      point: torso.point(0, backHeight, -backDepth),
      target: edge,
    });
  }
  if (
    "ezExtension" in frame ||
    "bench" in frame ||
    ("fly" in frame && frame.fly.kind === "flat")
  ) {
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
