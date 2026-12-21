import { posture, rigBounds, rigMuscles } from "./rigScene";
import {
  sidePlankTrunk,
  sidePlankHead,
} from "../library/forearmSidePlank/frames";
import { projectSidePlankMuscles } from "./sidePlank";
import { projectHipAbductors } from "./hipAbductors";
import { projectCurlMuscles } from "./biceps";
import { uprightBench, thrustSupport } from "../equipment/dimensions";
import { hairView, shortHair, sweptHair } from "../presentation/hair";
import { projectAbdominals, projectPlankMuscles } from "./abdominalMuscles";
import { headFrame } from "./torso";
import { fullPose } from "../domain/skeleton";
import { createTorso } from "../domain/body";
import { benchFrame } from "../presentation/benchCamera";
import { projectLateralRaiseMuscles } from "./lateralRaiseMuscles";
import {
  projectCableMuscles,
  projectPullMuscles,
  projectMiddleTrapezius,
} from "./cableMuscles";
import { projectDeadliftMuscles, projectPosterior } from "./deadliftMuscles";
import { projectPressMuscles, projectBenchMuscles } from "./benchMuscles";
import {
  projectQuadriceps,
  projectGlutes,
  projectSquatMuscles,
} from "./squatMuscles";
import { createProjection, type Camera } from "../presentation/projection";
import {
  lateralRaiseFrame,
  rowFrame,
  pulldownFrame,
  deadliftFrame,
  squatFrame,
  curlFrame,
} from "../presentation/framing";
import type { Figure } from "./model";
import type { StandingFigure } from "./physique";
import { getFigureProportions } from "../domain/proportions";
import type { MuscleLayer } from "./muscleSurface";
type Subject = Figure | StandingFigure;

export function muscleLayers(
  f: Subject,
  camera: Camera,
  deep: boolean,
  masks: ReadonlyMap<string, string>,
): MuscleLayer[] {
  if ("physique" in f || !f.muscle || "arm" in f) return [];
  const { solids, dynamics } = f;
  if ("rig" in f) return rigMuscles(f.rig, solids, camera, deep);
  if ("sidePlank" in f) return projectSidePlankMuscles(solids, camera);
  if ("ezExtension" in f || "ropeExtension" in f) {
    const lying = "ezExtension" in f;
    const extension = lying ? 1 - f.progress : f.progress;
    return projectPressMuscles(
      solids,
      camera,
      extension,
      {
        triceps: 0.36 + 0.45 * extension,
        flexionAxis: lying ? [0, 1, 0] : [0, 0, -1],
      },
      deep,
    );
  }
  if ("lowCable" in f)
    return f.lowCable.kind === "arm"
      ? projectLateralRaiseMuscles(solids, camera, f.lowCable, "right")
      : projectHipAbductors(solids, camera, f.progress, deep);
  if ("seatedCalf" in f)
    return projectPosterior(solids, camera, deep, {
      calf: 0.38 + 0.44 * f.progress,
    });
  if ("reverseFly" in f)
    return [
      ...projectMiddleTrapezius(solids, camera, f.progress),
      ...projectLateralRaiseMuscles(solids, camera, f.reverseFly, "reverse"),
    ];
  if ("dumbbellHinge" in f)
    return projectDeadliftMuscles(solids, camera, f.dumbbellHinge, deep);
  if ("inclineCurl" in f)
    return projectCurlMuscles(
      solids,
      camera,
      deep,
      f.progress,
      false,
      f.inclineCurl.relativeTorque,
    );
  if ("fly" in f)
    return projectPressMuscles(solids, camera, f.progress, {
      pectoral:
        f.fly.kind === "flat"
          ? 0.86 - 0.38 * f.progress
          : 0.52 + 0.28 * f.progress,
    });
  if ("assisted" in f) return projectPullMuscles(f.assisted, camera, solids);
  if ("straightArm" in f)
    return projectPullMuscles(f.straightArm, camera, solids);
  if ("hack" in f)
    return projectSquatMuscles(solids, camera, deep).map((layer) => ({
      ...layer,
      torque: 0.34 + 0.46 * f.progress,
    }));
  if ("pullUp" in f) return projectPullMuscles(f.pullUp, camera, solids);
  if ("plank" in f) return projectPlankMuscles(solids, camera);
  if ("hammer" in f || "barCurl" in f)
    return projectCurlMuscles(solids, camera, deep, f.progress, "hammer" in f);
  if ("goblet" in f || "lunge" in f || "splitSquat" in f) {
    const progress =
      "lunge" in f
        ? f.lunge.progress
        : "splitSquat" in f
          ? f.splitSquat.progress
          : f.goblet.progress;
    return projectSquatMuscles(solids, camera, deep).map((layer) => ({
      ...layer,
      torque: 0.34 + 0.46 * progress,
      opacity:
        layer.opacity *
        (!("goblet" in f) && layer.groups.includes("shorts-1") ? 0.4 : 1),
    }));
  }
  if ("freeRow" in f) return projectPullMuscles(f.freeRow, camera, solids);
  if ("crunch" in f)
    return projectAbdominals(solids, camera, f.crunch.progress);
  // The seated thigh faces the head end as the knees approach the chest.
  // Project against the actual thigh surface through the whole camera sweep.
  if ("sled" in f)
    return [
      ...projectQuadriceps(solids, camera, deep, undefined, 1).map((layer) => ({
        ...layer,
        torque: 0.35 + 0.7 * f.sled.kneeLeverage,
      })),
      ...projectGlutes(solids, camera).map((layer) => ({
        ...layer,
        torque: 0.58,
      })),
    ];
  if ("legCurl" in f || "seatedCurl" in f)
    return projectPosterior(solids, camera, deep, {
      hamstrings:
        0.38 + 0.44 * ("legCurl" in f ? f.legCurl : f.seatedCurl).progress,
    });
  if ("calfRaise" in f)
    return projectPosterior(solids, camera, deep, {
      calf: 0.38 + 0.44 * f.calfRaise.progress,
    });
  if ("legExtension" in f)
    return projectQuadriceps(solids, camera, deep).map((layer) => ({
      ...layer,
      torque: 0.38 + 0.43 * f.legExtension.progress,
    }));
  if ("bridge" in f || "thrust" in f)
    return projectGlutes(solids, camera).map((layer) => ({
      ...layer,
      torque: 0.38 + 0.44 * f.progress,
    }));
  if ("pushdown" in f)
    return projectPressMuscles(
      solids,
      camera,
      f.pushdown.progress,
      { triceps: 0.36 + 0.45 * f.pushdown.progress },
      deep,
    );
  if ("press" in f || "standingPress" in f)
    return projectPressMuscles(
      solids,
      camera,
      f.progress,
      {
        deltoid: 0.75 - 0.32 * f.progress,
        triceps: 0.4 + 0.4 * Math.sin(Math.PI * f.progress),
      },
      deep,
    );
  if ("raise" in f) return projectLateralRaiseMuscles(solids, camera, f.raise);
  if ("cablePull" in f)
    return projectCableMuscles(f.cablePull, f.woman, camera, solids);
  if ("bench" in f) return projectBenchMuscles(solids, camera, f.bench, deep);
  const layers =
    "deadlift" in f
      ? projectDeadliftMuscles(solids, camera, f.deadlift, deep)
      : projectSquatMuscles(
          solids,
          camera,
          deep,
          dynamics && "glutes" in dynamics ? dynamics : undefined,
        );
  return layers.filter(({ groups }) => groups.some((g) => masks.has(g)));
}

export function frameBounds(f: Subject, camera: Camera) {
  if ("rig" in f) return rigBounds(f.rig, camera, f.closeUp);
  const lateral = Math.sin((camera.azimuthDeg * Math.PI) / 180);
  if ("sidePlank" in f) {
    if (f.closeUp) return "-125 -98 250 195";
    // Fit the long mat even when the camera looks down from either end.
    const end = Math.abs(Math.cos((camera.azimuthDeg * Math.PI) / 180));
    const elevation = (camera.elevationDeg * Math.PI) / 180;
    const width = Math.max(
      300 + 180 * lateral,
      2 * (220 * lateral + 105 * end) + 16,
    );
    const height = Math.max(
      390 - 110 * lateral,
      2 *
        ((220 * end + 105 * lateral) * Math.sin(elevation) +
          91 * Math.cos(elevation)) +
        16,
    );
    return [-width / 2, -height / 2, width, height].join(" ");
  }
  if ("ezExtension" in f) return benchFrame(camera, f.closeUp, 0, true);
  if ("ropeExtension" in f)
    return f.closeUp
      ? "-156 -287 312 260"
      : [-105 * lateral - 207, -295, 414, 537].join(" ");
  if ("lowCable" in f) {
    if (!f.closeUp) return "-232 -229 460 480";
    const offset = Math.cos((camera.azimuthDeg * Math.PI) / 180) * 48;
    return f.lowCable.kind === "hip"
      ? [offset - 165, -58, 330, 304].join(" ")
      : [offset - 166, -199, 332, 298].join(" ");
  }
  if ("inclineCurl" in f)
    return f.closeUp ? "-144 -165 288 234" : "-175 -197 350 350";
  if ("seatedCalf" in f)
    return f.closeUp
      ? [103 * lateral - 122, -35, 244, 218].join(" ")
      : [72 * lateral - 183, -216, 366, 404].join(" ");
  if ("fly" in f || "reverseFly" in f) {
    if ("fly" in f && f.fly.kind === "flat")
      return benchFrame(camera, f.closeUp, 0, true);
    return f.closeUp
      ? [52 * lateral - 202, -191, 404, 226].join(" ")
      : "reverseFly" in f
        ? [36 * lateral - 210, -275, 420, 465].join(" ")
        : [36 * lateral - 210, -238, 420, 430].join(" ");
  }
  if ("assisted" in f)
    return f.closeUp ? "-155 -308 310 340" : "-182 -316 364 545";
  if ("straightArm" in f)
    return f.closeUp
      ? [94 * lateral - 145, -201, 290, 272].join(" ")
      : [108 * lateral - 201, -268, 402, 510].join(" ");
  if ("hack" in f)
    return f.closeUp
      ? [-121 + 54 * lateral, -112, 295, 286].join(" ")
      : [24 * lateral - 245, -222, 490, 468].join(" ");
  if ("bridge" in f)
    return f.closeUp ? "-187 -148 374 224" : "-236 -174 442 322";
  if ("pullUp" in f)
    return f.closeUp ? "-156 -320 312 342" : "-182 -324 364 605";
  if ("goblet" in f) return squatFrame(camera, f.closeUp);
  if ("barCurl" in f)
    return f.closeUp ? "-188 -173 376 221" : "-188 -222 376 460";
  if ("standingPress" in f)
    return f.closeUp ? "-158 -293 316 265" : "-175 -294 350 535";
  if ("plank" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    const width = 310 + 212 * side,
      height = 364 - 85 * side;
    return f.closeUp
      ? "-127 -97 254 194"
      : [-width / 2, -height / 2, width, height].join(" ");
  }
  if ("hammer" in f)
    return f.closeUp ? "-119 -161 238 243" : "-174 -222 348 460";
  if ("lunge" in f || "splitSquat" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    return f.closeUp
      ? [-55 * side - 167, -56, 334, 309].join(" ")
      : [-64 * side - 196, -229, 392, 502.0].join(" ");
  }
  if ("freeRow" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    if (f.closeUp) return [52 * side - 153, -156, 306, 285].join(" ");
    switch (f.freeRow.kind) {
      case "single":
        return [32 * side - 197, -150, 394, 391].join(" ");
      case "supported":
        return [18 * side - 183, -204, 366, 423].join(" ");
      case "barbell":
        return [15 * side - 202, -161, 404, 416].join(" ");
    }
  }
  if ("sled" in f) return f.closeUp ? "-132 -194 321 262" : "-220 -245 483 358";
  if ("crunch" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    if (f.closeUp) return [-48 * side - 137, -132, 274, 236].join(" ");
    const width = 300 + 140 * side;
    return [-width / 2 - 18 * side, -194, width, 398 - 76 * side].join(" ");
  }
  if ("thrust" in f)
    return f.closeUp ? "-148 -114 296 234" : "-225 -153 425 335";
  if ("press" in f)
    return f.closeUp ? "-158 -293 316 265" : "-175 -294 350 457";
  if ("pushdown" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    if (f.closeUp) return [46 * side - 130, -153, 260, 234].join(" ");
    return [78 * side - 174, -266, 348, 512].join(" ");
  }
  if ("calfRaise" in f)
    return f.closeUp ? "-102 40 244 225" : "-154 -232 365 500";
  if ("legCurl" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    if (f.closeUp) return [-105 * side - 140, -144, 280, 244].join(" ");
    const width = 300 + 160 * side;
    return [-width / 2, -172, width, 355].join(" ");
  }
  if ("legExtension" in f || "seatedCurl" in f) {
    const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
    if (f.closeUp) return [82 * side - 152, -118, 304, 268].join(" ");
    return [71 * side - 185, -215, 370, 410].join(" ");
  }
  if ("raise" in f) return lateralRaiseFrame(camera, f.closeUp);
  if ("cablePull" in f && f.cablePull.station === "low")
    return rowFrame(camera, f.closeUp);
  if ("cablePull" in f) return pulldownFrame(camera, f.closeUp);
  if ("deadlift" in f || "dumbbellHinge" in f)
    return deadliftFrame(camera, f.closeUp);
  if ("bench" in f) return benchFrame(camera, f.closeUp, f.bench.pitch);
  if ("physique" in f) return "-103 -220 206 450";
  return "pose" in f
    ? squatFrame(camera, f.closeUp)
    : curlFrame(camera, f.closeUp, f.arm.elbow);
}

// Head, hair and skin details must follow the same trunk transform.
export function figureTrunk(f: Subject) {
  if ("physique" in f || "arm" in f) return createTorso([0, 0, 0], 0, 0);
  if ("sidePlank" in f) return sidePlankTrunk(f.sidePlank);
  const pose = fullPose(f, getFigureProportions(f.woman));
  return createTorso(
    pose.center,
    pose.pitch,
    0,
    "extension" in pose && typeof pose.extension === "number"
      ? pose.extension
      : 0,
  );
}
export function projectHead(
  f: Subject,
  camera: Camera,
  trunk: ReturnType<typeof createTorso>,
) {
  const local =
    "sidePlank" in f
      ? sidePlankHead(f.sidePlank)
      : headFrame(
          trunk,
          "rig" in f
            ? posture(f.rig)
            : "bridge" in f
              ? "bridge"
              : "inclineCurl" in f ||
                  "ezExtension" in f ||
                  "bench" in f ||
                  ("fly" in f && f.fly.kind === "flat") ||
                  "hack" in f ||
                  "plank" in f
                ? "supine"
                : "crunch" in f
                  ? "crunch"
                  : "dumbbellHinge" in f ||
                      "straightArm" in f ||
                      "freeRow" in f ||
                      "sled" in f ||
                      "legCurl" in f ||
                      "deadlift" in f ||
                      "thrust" in f
                    ? "deadlift"
                    : "default",
        );
  const p = createProjection(camera);
  const view = hairView(p, local);
  return {
    back: view.back,
    base: p(local.point(0, 0, 0)),
    scale: view.verticalScale,
    hair: (f.woman ? sweptHair : shortHair)(view),
    tie: p(local.point(0, 45, -20)),
    detail: {
      center: p(local.point(0, 40, 0)),
      side: view.side,
      tilt: (view.tilt * 180) / Math.PI,
    },
  };
}

export function projectShadows(f: Subject, camera: Camera) {
  if ("rig" in f || "sidePlank" in f || "ezExtension" in f) return [];
  if ("lowCable" in f) {
    const { kind, left, right, floorY } = f.lowCable;
    const project = createProjection(camera);
    return (kind === "hip" ? [left] : [left, right]).map(({ ankle }) =>
      project([ankle[0], floorY, ankle[2] + 10]),
    );
  }
  if ("inclineCurl" in f || "seatedCalf" in f || "reverseFly" in f) return [];
  if (
    "fly" in f ||
    "hack" in f ||
    "bridge" in f ||
    "assisted" in f ||
    "pullUp" in f ||
    "plank" in f ||
    "seatedCurl" in f
  )
    return [];
  if ("splitSquat" in f) {
    const { right, floorY } = f.splitSquat;
    return [
      createProjection(camera)([right.ankle[0], floorY, right.ankle[2] + 10]),
    ];
  }
  if ("lunge" in f) {
    const { left, right, floorY } = f.lunge;
    const p = createProjection(camera);
    return [left, right].map(({ ankle, shoeAngle }) =>
      p([
        ankle[0],
        floorY,
        ankle[2] + 10 * Math.cos(shoeAngle) + 17 * Math.sin(shoeAngle),
      ]),
    );
  }
  if ("freeRow" in f)
    return f.freeRow.kind === "barbell"
      ? [f.freeRow.left, f.freeRow.right].map(({ ankle }) =>
          createProjection(camera)([ankle[0], f.freeRow.floorY, ankle[2] + 10]),
        )
      : [];
  if (
    "sled" in f ||
    "crunch" in f ||
    "legCurl" in f ||
    "calfRaise" in f ||
    "bench" in f ||
    "legExtension" in f
  )
    return [];
  const project = createProjection(camera);
  if ("press" in f)
    return [f.press.left, f.press.right].map(({ ankle }) =>
      project([ankle[0], uprightBench.floorY, ankle[2] + 10]),
    );
  if ("cablePull" in f) {
    if (f.cablePull.station === "low") return [];
    const { left, right, floorY } = f.cablePull;
    return [left, right].map(({ ankle }) =>
      project([ankle[0], floorY, ankle[2] + 10]),
    );
  }
  if ("thrust" in f)
    return [f.thrust.left, f.thrust.right].map(({ ankle }) =>
      project([ankle[0], thrustSupport.floorY, ankle[2] + 10]),
    );
  const squat = "pose" in f || "goblet" in f;
  const foot =
    "deadlift" in f || "dumbbellHinge" in f
      ? 36
      : "physique" in f
        ? getFigureProportions(f.woman).hipOffset + 10
        : squat
          ? 55
          : 45;
  return [-1, 1].map((sign) =>
    project([sign * foot, squat ? -211 : -210, squat ? 12 : 10]),
  );
}
