import { rigSolids } from "./rigScene";
import { sidePlankSolids } from "./sidePlank";
import { ezExtensionSolids } from "./ezExtension";
import { ropeExtensionSolids } from "./ropeExtension";
import { chestFlySolids } from "./chestFly";
import { assistedPullUpSolids } from "./assistedPullUp";
import { straightArmSolids } from "./straightArm";
import { hackSquatSolids } from "./hackSquat";
import { lowCableSolids } from "./lowCable";
import { seatedCalfSolids } from "./seatedCalf";
import { reverseFlySolids } from "./reverseFly";
import { dumbbellHingeSolids, inclineCurlSolids } from "./freeWeights";
import { plankSolids } from "./plank";
import { splitBench } from "./splitBench";
import { seatedCurlStation } from "./seatedCurlStation";
import { getBicepsDynamics } from "../domain/bicepsDynamics";
import { cylinder, plate, handWeight } from "./handWeight";
import { pullUpBar } from "./pullUpBar";
import { proneBench } from "./proneBench";
import { rowBench, supportPalm } from "./rowBench";

import { straightBar, cableStation } from "./cableStation";
import {
  uprightBench,
  thrustSupport,
  deadliftPlateRadius,
  benchFloorZ,
} from "../equipment/dimensions";
import { crunchMat } from "./crunchMat";
import { sledStation } from "./sledStation";
import { calfStation } from "./calfStation";
import { curlStation } from "./curlStation";
import { kneeMachine } from "./legStation";
import { uprightSeat, pressBench, thrustBench } from "./bench";
import { hipExtensionShape, gluteSections } from "./lowerBodyShape";
import type { MovementPose, Dynamics } from "../domain/movements";
import type { Point3 } from "../domain/geometry";
import { fullPose } from "../domain/skeleton";
import { getFigureProportions } from "../domain/proportions";
import { torso } from "./torso";
import { limbs } from "./limbs";
import type { Solid } from "./surface";
type ModelPose = MovementPose & { woman: boolean };
export type Figure = ModelPose & {
  muscle: boolean;
  trail: boolean;
  closeUp: boolean;
  progress: number;
  marker: Point3;
  path: readonly Point3[];
  solids: Solid[];
  dynamics?: Dynamics;
};

function barbell(
  bar: Point3,
  left: Point3,
  right: Point3,
  radius = 31,
): Solid[] {
  return [
    cylinder(bar, 332, 3.5, "var(--steel)"),
    ...(radius > 0
      ? [...plate(left, 10, radius), ...plate(right, 10, radius)]
      : []),
  ].map((part) => ({ ...part, group: "barbell" }));
}

export function buildSolids<T extends ModelPose>(
  f: T,
  dynamics?: Dynamics,
  hidePlates = false,
): Solid[] {
  const { woman } = f;
  if ("rig" in f) return rigSolids(f.rig, woman);
  if ("lowCable" in f) return lowCableSolids(f.lowCable, woman);
  if ("dumbbellHinge" in f) return dumbbellHingeSolids(f.dumbbellHinge, woman);
  if ("inclineCurl" in f) return inclineCurlSolids(f.inclineCurl, woman);
  if ("seatedCalf" in f) return seatedCalfSolids(f.seatedCalf, woman);
  if ("sidePlank" in f) return sidePlankSolids(f.sidePlank, woman);
  if ("ezExtension" in f) return ezExtensionSolids(f.ezExtension, woman);
  if ("ropeExtension" in f) return ropeExtensionSolids(f.ropeExtension, woman);
  if ("reverseFly" in f) return reverseFlySolids(f.reverseFly, woman);
  if ("fly" in f) return chestFlySolids(f.fly, woman);
  if ("assisted" in f) return assistedPullUpSolids(f.assisted, woman);
  if ("straightArm" in f) return straightArmSolids(f.straightArm, woman);
  if ("hack" in f) return hackSquatSolids(f.hack, woman);
  if ("pullUp" in f) {
    const { center, pitch, left, right } = f.pullUp;
    return [
      ...pullUpBar(f.pullUp),
      ...torso(center, pitch, woman),
      ...limbs(left, woman, -1, false, "grip", undefined, {
        shoeAngle: left.shoeAngle,
      }),
      ...limbs(right, woman, 1, false, "grip", undefined, {
        shoeAngle: right.shoeAngle,
      }),
    ];
  }
  if ("plank" in f) return plankSolids(f.plank, woman);
  if ("hammer" in f || "barCurl" in f) {
    const curl = "barCurl" in f ? f.barCurl : f.hammer;
    const { center, left, right, progress } = curl;
    const shape = getBicepsDynamics({ ...right, progress }, false);
    return [
      ...torso(center, 0, woman, "standing"),
      ...limbs(
        left,
        woman,
        -1,
        false,
        "bar" in curl ? "underhand" : "grip",
        shape,
      ),
      ...limbs(
        right,
        woman,
        1,
        false,
        "bar" in curl ? "underhand" : "grip",
        shape,
      ),
      ...("bar" in curl
        ? barbell(curl.bar, curl.left.plate, curl.right.plate, 23)
        : [...handWeight(curl.left), ...handWeight(curl.right)]),
    ];
  }
  if ("seatedCurl" in f) {
    const { center, pitch, left, right, angle } = f.seatedCurl;
    const shape = hipExtensionShape(f.seatedCurl);
    return [
      ...seatedCurlStation(f.seatedCurl),
      ...torso(center, pitch, woman),
      ...limbs(left, woman, -1, true, "grip", shape, { shoeAngle: angle }),
      ...limbs(right, woman, 1, true, "grip", shape, { shoeAngle: angle }),
    ];
  }
  if ("goblet" in f || "lunge" in f || "splitSquat" in f) {
    const pose =
      "goblet" in f ? f.goblet : "splitSquat" in f ? f.splitSquat : f.lunge;
    const { center, pitch, left, right } = pose;
    const trunk = torso(center, pitch, woman);
    const shape = hipExtensionShape(pose);
    const pelvis = trunk.find((p) => p.group === "waist");
    if (pelvis) pelvis.rings = gluteSections(pelvis.rings, shape);
    return [
      ...("splitSquat" in f ? splitBench() : []),
      ...trunk,
      ...limbs(
        left,
        woman,
        -1,
        true,
        "grip",
        hipExtensionShape({ right: left }),
        "shoeAngle" in left ? { shoeAngle: left.shoeAngle } : undefined,
      ),
      ...limbs(
        right,
        woman,
        1,
        true,
        "grip",
        shape,
        "shoeAngle" in right ? { shoeAngle: right.shoeAngle } : undefined,
      ),
      ...("weight" in pose
        ? handWeight(pose.weight)
        : [...handWeight(pose.left), ...handWeight(pose.right)]),
    ];
  }
  if ("freeRow" in f) {
    const row = f.freeRow;
    const floor = { floorY: row.floorY };
    const parts = [
      ...torso(row.center, row.pitch, woman, "deadlift"),
      ...limbs(row.right, woman, 1, false, "grip", undefined, floor),
    ];
    if (row.kind === "single") {
      const support = limbs(row.left, woman, -1, false, "grip", undefined, {
        shoeAngle: row.left.shoeAngle,
      });
      return [
        ...rowBench(),
        ...parts,
        ...support.filter((p) => p.group !== "hand-1"),
        ...supportPalm(row.left.grip),
        ...handWeight(row.right),
      ];
    }
    parts.push(...limbs(row.left, woman, -1, false, "grip", undefined, floor));
    if (row.kind === "supported")
      return [
        ...proneBench(),
        ...parts,
        ...handWeight(row.left),
        ...handWeight(row.right),
      ];
    return [
      ...parts,
      ...barbell(row.bar, row.left.plate, row.right.plate, hidePlates ? 0 : 33),
    ];
  }
  if ("thrust" in f || "bridge" in f) {
    const pose = "bridge" in f ? f.bridge : f.thrust;
    const floorY = "bridge" in f ? f.bridge.floorY : thrustSupport.floorY;
    const { left, right, bar, center, pitch } = pose;
    const motion = hipExtensionShape(pose);
    const trunk = torso(
      center,
      pitch,
      woman,
      "bridge" in f ? "bridge" : "deadlift",
    );
    const pelvis = trunk.find((s) => s.group === "waist")!;
    pelvis.rings = gluteSections(pelvis.rings, motion);
    if ("bridge" in f) {
      // Compress the underside against the mat while retaining the upper contour.
      pelvis.rings = pelvis.rings.map(([c, w, d]) => {
        const shift = Math.max(0, floorY - c[1] + d[1]) / 2;
        return [[c[0], c[1] + shift, c[2]], w, [d[0], d[1] - shift, d[2]]];
      });
    }
    return [
      ...("bridge" in f ? crunchMat(floorY) : thrustBench()),
      ...trunk,
      ...limbs(left, woman, -1, true, "grip", motion, {
        floorY,
      }),
      ...limbs(right, woman, 1, true, "grip", motion, {
        floorY,
      }),
      ...barbell(bar, left.plate, right.plate, hidePlates ? 0 : 39),
      { ...cylinder(bar, 108, 11, "var(--rubber)"), group: "barbell" },
    ];
  }
  if ("raise" in f || "press" in f || "standingPress" in f) {
    const { left, right, center, pitch } =
      "press" in f ? f.press : "standingPress" in f ? f.standingPress : f.raise;
    const support = "press" in f ? { floorY: uprightBench.floorY } : undefined;
    return [
      ...(support ? uprightSeat() : []),
      ...torso(center, pitch, woman),
      ...limbs(left, woman, -1, false, "grip", undefined, support),
      ...limbs(right, woman, 1, false, "grip", undefined, support),
      ...[left, right].flatMap((side) => {
        const parts = handWeight(side);
        // The right side is nearest throughout the 0–180° camera sweep.
        return !("raise" in f) && side === right
          ? parts.map((part) => ({ ...part, group: "near-dumbbell" }))
          : parts;
      }),
    ];
  }
  if ("crunch" in f) {
    const { center, pitch, extension, left, right, floorY } = f.crunch;
    return [
      ...crunchMat(floorY),
      ...torso(center, pitch, woman, "crunch", extension),
      ...limbs(left, woman, -1, false, "relaxed", undefined, { floorY }),
      ...limbs(right, woman, 1, false, "relaxed", undefined, { floorY }),
    ];
  }
  if ("sled" in f) {
    const { center, pitch, left, right, shoeAngle } = f.sled;
    const shape = hipExtensionShape(f.sled);
    return [
      ...sledStation(f.sled),
      ...torso(center, pitch, woman, "deadlift"),
      ...limbs(left, woman, -1, true, "grip", shape, { shoeAngle }),
      ...limbs(right, woman, 1, true, "grip", shape, { shoeAngle }),
    ];
  }
  if ("legCurl" in f || "calfRaise" in f) {
    const prone = "legCurl" in f;
    const pose = prone ? f.legCurl : f.calfRaise;
    const { center, pitch, left, right, angle, progress } = pose;
    const shape = prone ? hipExtensionShape(pose) : undefined;
    const support = { shoeAngle: angle, calfProgress: prone ? 0 : progress };
    return [
      ...(prone ? curlStation(f.legCurl) : calfStation(f.calfRaise)),
      ...torso(center, pitch, woman, prone ? "deadlift" : "standing"),
      ...limbs(left, woman, -1, prone, "grip", shape, support),
      ...limbs(right, woman, 1, prone, "grip", shape, support),
    ];
  }
  if ("legExtension" in f) {
    const { left, right, center, angle, progress } = f.legExtension;
    const ratio = 1.12 - 0.2 * progress;
    const shape = {
      quadriceps: { lengthRatio: ratio, thicknessRatio: 1 / Math.sqrt(ratio) },
      glutes: { lengthRatio: 1, thicknessRatio: 1 },
    };
    const support = { shoeAngle: angle };
    return [
      ...kneeMachine(f.legExtension),
      ...torso(center, 0, woman),
      ...limbs(left, woman, -1, true, "grip", shape, support),
      ...limbs(right, woman, 1, true, "grip", shape, support),
    ];
  }
  if ("pushdown" in f) {
    const { left, right, center, pitch, floorY } = f.pushdown;
    return [
      ...torso(center, pitch, woman, "standing"),
      ...limbs(left, woman, -1, false, "grip", undefined, { floorY }),
      ...limbs(right, woman, 1, false, "grip", undefined, { floorY }),
      ...straightBar(f.pushdown),
    ];
  }
  if ("cablePull" in f) {
    const { left, right, center, pitch, floorY, station } = f.cablePull;
    const support = { floorY, footplate: station === "low" };
    return [
      ...cableStation(f.cablePull),
      ...torso(center, pitch, woman, "default", f.cablePull.extension),
      ...limbs(left, woman, -1, false, "grip", undefined, support),
      ...limbs(right, woman, 1, false, "grip", undefined, support),
    ];
  }
  if ("bench" in f) {
    const { left, right, center, pitch } = f.bench;
    const load =
      "bar" in f.bench
        ? barbell(f.bench.bar, f.bench.left.plate, f.bench.right.plate)
        : [...handWeight(f.bench.left), ...handWeight(f.bench.right)].map(
            (part) => ({ ...part, group: "barbell" }),
          );
    return [
      ...pressBench(pitch),
      ...torso(center, pitch, woman, "supine"),
      ...limbs(left, woman, -1, false, "grip", undefined, benchFloorZ),
      ...limbs(right, woman, 1, false, "grip", undefined, benchFloorZ),
      ...load,
    ];
  }
  if ("pose" in f || "deadlift" in f) {
    const { left, right, center, pitch, bar } =
      "deadlift" in f ? f.deadlift : f.pose;
    const motion =
      "deadlift" in f
        ? hipExtensionShape(f.deadlift)
        : dynamics && "glutes" in dynamics
          ? dynamics
          : undefined;
    const trunk = torso(
      center,
      pitch,
      woman,
      "deadlift" in f ? "deadlift" : "default",
    );
    const pelvis = trunk.find((s) => s.group === "waist");
    if (motion && pelvis) pelvis.rings = gluteSections(pelvis.rings, motion);
    return [
      ...trunk,
      ...limbs(left, woman, -1, true, "grip", motion),
      ...limbs(right, woman, 1, true, "grip", motion),
      ...barbell(
        bar,
        left.plate,
        right.plate,
        "deadlift" in f ? (hidePlates ? 0 : deadliftPlateRadius) : 31,
      ),
    ];
  }
  const { center, left, right } = fullPose(f, getFigureProportions(woman));
  const [x, y, z] = right.grip;
  return [
    ...torso(center, 0, woman),
    ...limbs(left, woman, -1, false),
    ...limbs(
      right,
      woman,
      1,
      false,
      "underhand",
      dynamics && "lengthRatio" in dynamics ? dynamics : undefined,
    ),
    cylinder(right.grip, 38, 4, "var(--steel)"),
    ...plate([x - 19, y, z], 9, 17),
    ...plate([x + 19, y, z], 9, 17),
  ];
}
