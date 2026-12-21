import type { Rig, Half } from "../library/expanded/rig";
import { offset } from "../library/expanded/rig";
import { cylinder } from "./handWeight";
import { apparatus } from "./apparatus";
import { torso } from "./torso";
import { limbs } from "./limbs";
import type { Solid } from "./surface";
import { getBicepsDynamics } from "../domain/bicepsDynamics";
import { projectPressMuscles } from "./benchMuscles";
import { projectPullMuscles, projectMiddleTrapezius } from "./cableMuscles";
import { projectAbdominals } from "./abdominalMuscles";
import { projectHipAbductors } from "./hipAbductors";
import { projectPosterior } from "./deadliftMuscles";
import { projectSquatMuscles, projectGlutes } from "./squatMuscles";
import { projectLateralRaiseMuscles } from "./lateralRaiseMuscles";
import { projectCurlMuscles } from "./biceps";
import type { Camera } from "../presentation/projection";
import { projectMuscle, type MuscleLayer } from "./muscleSurface";

export function posture(r: Rig) {
  if (
    r.id === "pushUp" ||
    r.id === "bodyweightHipExtension" ||
    r.pitch < -0.8 ||
    r.id === "kneelingCableCrunch"
  )
    return "supine";
  return r.focus === "hinge" ||
    r.focus === "sumo" ||
    r.id === "bentOverDumbbellRow" ||
    r.id === "chestSupportedTBarRow" ||
    r.id === "bentOverDumbbellReverseFly" ||
    r.id === "seatedConcentrationCurl" ||
    r.focus === "wrist"
    ? "deadlift"
    : "default";
}
export function rigSolids(r: Rig, woman: boolean) {
  function side(half: Half, s: -1 | 1) {
    const curl =
      r.focus === "curl" && (r.id !== "seatedConcentrationCurl" || s === 1);
    const parts = limbs(
      half,
      woman,
      s,
      r.focus === "squat" ||
        r.focus === "sumo" ||
        r.focus === "glute" ||
        r.focus === "hinge",
      r.id === "neutralGripPullUp" || r.id === "neutralGripLatPulldown"
        ? "overhead"
        : r.id === "pushUp"
          ? "support"
          : r.id === "reverseCrunch"
            ? "supine"
            : r.id === "barbellFrontSquat"
              ? "rack"
              : r.id === "chinUp" ||
                  r.id === "supinatedLatPulldown" ||
                  r.id === "seatedDumbbellWristCurl" ||
                  (r.focus === "curl" && r.id !== "reverseEzBarCurl")
                ? "underhand"
                : "grip",
      curl
        ? getBicepsDynamics({ ...half, progress: r.progress }, false)
        : undefined,
      {
        shoeAngle: half.shoeAngle,
        shoeYaw: r.id === "reverseCrunch" ? 0 : undefined,
        calfProgress: r.focus === "calf" ? r.progress : 0,
      },
    );
    if (half.wrist) {
      const a = half.wrist,
        b = half.grip;
      const bridge = cylinder(
        offset(a, (b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2),
        16,
        5.6,
        "var(--skin)",
        [(b[0] - a[0]) / 14, (b[1] - a[1]) / 14, (b[2] - a[2]) / 14],
      );
      parts.push({ ...bridge, group: "hand" + s });
    }
    return parts;
  }
  return [
    ...apparatus(r),
    ...torso(r.center, r.pitch, woman, posture(r)),
    ...side(r.left, -1),
    ...side(r.right, 1),
  ];
}
function localLayers(r: Rig, parts: Solid[], camera: Camera) {
  const wrist = r.focus === "wrist";
  const result: MuscleLayer[] = [];
  for (const sign of [-1, 1] as const) {
    const group = (wrist ? "forearm" : "thigh") + sign;
    const rings = parts.find((p) => p.group === group)?.rings;
    if (!rings || rings.length < 5) continue;
    const axis = wrist
      ? r.id === "seatedReverseDumbbellWristCurl"
        ? 0
        : Math.PI
      : -0.98 * sign;
    result.push({
      key: r.focus + sign,
      groups: wrist ? [group] : [group, "shorts" + sign],
      opacity: 0.92,
      torque: 0.46 + 0.22 * r.progress,
      muscle: projectMuscle(
        rings,
        0,
        camera,
        r.progress,
        (_, bulge) => ({ axis, halfWidth: 0.42 * bulge }),
        { kind: "longitudinal", sign },
      ),
    });
  }
  return result;
}
export function rigMuscles(
  r: Rig,
  parts: Solid[],
  camera: Camera,
  deep: boolean,
): MuscleLayer[] {
  const t = r.progress;
  const effort = 0.38 + 0.38 * Math.sin(t * Math.PI);
  switch (r.focus) {
    case "press":
    case "shoulders":
    case "front":
    case "triceps":
    case "fly": {
      const chest = r.focus === "press" || r.focus === "fly";
      const lowering = (
        [
          "pushUp",
          "closeGripBarbellBenchPress",
          "dumbbellFloorPress",
          "parallelBarDip",
          "smithBenchPress",
          "inclineSmithBenchPress",
          "assistedParallelBarDip",
          "weightedParallelBarDip",
        ] as string[]
      ).includes(r.id);
      const layers = projectPressMuscles(
        parts,
        camera,
        lowering ? 1 - t : t,
        {
          ...(chest ? { pectoral: effort } : {}),
          ...(r.focus === "shoulders" || r.focus === "front"
            ? { deltoid: effort }
            : {}),
          ...(r.focus !== "fly" && r.focus !== "front"
            ? { triceps: effort }
            : {}),
        },
        deep,
      );
      return r.id === "singleArmCablePushdown" ||
        r.id === "halfKneelingSingleArmCablePress"
        ? layers.filter((l) => !l.key.endsWith("-1"))
        : layers;
    }
    case "row":
    case "pull":
      return projectPullMuscles(
        { ...r, station: r.focus === "row" ? "low" : "high" },
        camera,
        parts,
      );
    case "shrug":
      return projectMiddleTrapezius(parts, camera, t);
    case "reverse":
      return [
        ...projectMiddleTrapezius(parts, camera, t),
        ...projectLateralRaiseMuscles(parts, camera, r, "reverse"),
      ];
    case "curl":
      return projectCurlMuscles(
        parts,
        camera,
        deep,
        t,
        r.id === "reverseEzBarCurl",
      );
    case "wrist":
    case "adduct":
      return localLayers(r, parts, camera);
    case "abduct":
      return projectHipAbductors(parts, camera, t, deep, true);
    case "abs":
      return projectAbdominals(parts, camera, t);
    case "glute":
      return projectGlutes(parts, camera).filter((l) => !l.key.endsWith("-1"));
    case "squat":
    case "sumo":
      return projectSquatMuscles(parts, camera, deep).filter(
        (l) => r.id !== "singleLegSledPress" || !l.key.endsWith("-1"),
      );
    case "hinge":
      return [
        ...projectGlutes(parts, camera),
        ...projectPosterior(parts, camera, deep, {
          hamstrings: effort,
          back: 0.44,
        }),
      ].filter(
        (l) =>
          r.id !== "singleLegDumbbellRomanianDeadlift" || !l.key.endsWith("-1"),
      );
    case "calf":
      return projectPosterior(parts, camera, deep, { calf: 0.34 + 0.53 * t });
  }
}
// Enclose the entire repetition in a fixed world-space window.
export function rigBounds(r: Rig, camera: Camera, close: boolean) {
  const yaw = (camera.azimuthDeg * Math.PI) / 180;
  const view = (
    top: number,
    bottom: number,
    width: number,
    depth: number,
    z = 0,
  ) => {
    const w = Math.hypot(width * Math.cos(yaw), depth * Math.sin(yaw));
    const scale = close ? 0.72 : 1;
    const middle = (top + bottom) / 2;
    const target =
      r.focus === "calf"
        ? -110
        : r.focus === "wrist"
          ? 28
          : r.focus === "curl" ||
              r.focus === "shoulders" ||
              r.focus === "shrug" ||
              r.focus === "triceps"
            ? 94
            : middle;
    const y = close
      ? Math.min(
          top - (scale * (top - bottom)) / 2,
          Math.max(bottom + (scale * (top - bottom)) / 2, target),
        )
      : middle;
    const height = (top - bottom) * scale;
    return [
      z * Math.sin(yaw) - (w * scale) / 2,
      -y - height / 2,
      w * scale,
      height,
    ].join(" ");
  };
  switch (r.id) {
    case "pushUp":
      return view(254, -78, 299, 469, 18);
    case "closeGripBarbellBenchPress":
    case "smithBenchPress":
    case "inclineSmithBenchPress":
      return view(
        256,
        -143 - 96 * Math.abs(Math.sin((camera.elevationDeg * Math.PI) / 180)),
        428,
        509,
      );
    case "dumbbellFloorPress":
      return view(
        229,
        -80 - 144 * Math.abs(Math.sin((camera.elevationDeg * Math.PI) / 180)),
        328,
        470,
      );
    case "reverseCrunch":
      return view(254, -109, 320, 442);
    case "neutralGripLatPulldown":
    case "supinatedLatPulldown":
      return view(310, -147, 248, 366, 43);
    case "wideGripCableRow":
    case "seatedMachineHipAbduction":
    case "seatedMachineHipAdduction":
    case "seatedConcentrationCurl":
    case "seatedDumbbellWristCurl":
    case "seatedReverseDumbbellWristCurl":
    case "seatedEzBarPreacherCurl":
      return view(219, -155, 343, 410, 71);
    case "sledCalfPress":
    case "singleLegSledPress":
      return view(230, -113, 336, 471, 18);
    case "seatedMachineChestPress":
      return view(273, -142, 330, 377, 50);
    case "seatedMachineRow":
      return view(257, -142, 330, 397, 95);
    case "seatedMachineShoulderPress":
    case "plateLoadedInclineChestPress":
    case "plateLoadedShoulderPress":
      return view(311, -149, 368, 459, 25);
    case "bodyweightHipExtension":
      return view(166, -205, 236, 459);
    case "neutralGripPullUp":
      return view(326, -259, 249, 362);
    case "chinUp":
    case "hangingKneeRaise":
    case "weightedPronatedPullUp":
      return view(307, -259, 249, 362);
    case "parallelBarDip":
    case "assistedParallelBarDip":
    case "weightedParallelBarDip":
      return view(243, -286, 240, 307, -22);
    case "bentOverDumbbellReverseFly":
      return view(236, -232, 493, 369, 40);
    case "standingCableChestFly":
      return view(236, -232, 525, 421, -14);
    case "halfKneelingSingleArmCablePress":
      return view(147, -233, 307, 405, -10);
    case "standingBarbellOverheadPress":
    case "dumbbellStepUp":
    case "ropeCablePushdown":
    case "singleArmCablePushdown":
    case "kneelingCableCrunch":
      return view(
        295,
        -240,
        355,
        425,
        r.id === "kneelingCableCrunch" ? 77 : 64,
      );
    case "ropeFacePull":
    case "standingCableHipExtension":
    case "dumbbellFrontRaise":
    case "chestSupportedTBarRow":
      return view(227, -240, 394, 425, 70);
    case "singleLegDumbbellRomanianDeadlift":
    case "cablePullThrough":
      return view(225, -236, 310, 464, -30);
    default:
      return view(226, -237, 365, 362);
  }
}
