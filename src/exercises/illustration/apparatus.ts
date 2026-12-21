import { lever } from "../library/expanded/lever";
import {
  offset,
  along,
  zAxis,
  type Rig,
  type P,
} from "../library/expanded/rig";
import { cylinder, plate, handWeight } from "./handWeight";
import { dumbbell } from "../equipment/dumbbell";
import { carriage } from "../equipment/sled";
import { sledStation } from "./sledStation";
import { createTorso } from "../domain/body";
import type { Solid } from "./surface";
const steel = "var(--steel)",
  pad = "var(--plate)",
  rubber = "var(--rubber)",
  chrome = "var(--chrome)";
const up: P = [0, 1, 0];
export function apparatus(r: Rig) {
  const { id, center, left, right, pitch, progress: t } = r;
  const frame = createTorso(center, pitch, 0);
  const parts: Solid[] = [];
  const sides = [-1, 1] as const;
  function beam(a: P, b: P, radius = 5, color = steel) {
    const dir: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const length = Math.hypot(...dir);
    if (length > 0.01)
      parts.push(
        cylinder(
          along(a, dir, length / 2),
          length,
          radius,
          color,
          along([0, 0, 0], dir, 1),
        ),
      );
  }
  function cushion(a: P, b: P, width: number, radius = 9) {
    const dy = b[1] - a[1],
      dz = b[2] - a[2],
      span = Math.hypot(dy, dz);
    parts.push({
      color: pad,
      rings: [0, 0.05, 0.95, 1].map((f) => [
        offset(a, 0, dy * f, dz * f),
        [width * (f === 0 || f === 1 ? 0.87 : 1), 0, 0],
        [0, (-dz * radius) / span, (dy * radius) / span],
      ]),
    });
  }
  function seat(back = false) {
    cushion([0, -32, -29], [0, -32, 63], 44);
    beam([0, -110, 10], [0, -38, 10], 9);
    parts.push(cylinder([0, -110, 10], 130, 7, rubber));
    if (back) cushion(frame.point(0, -15, -36), frame.point(0, 140, -36), 35);
  }
  const grip: P = [0, right.grip[1], right.grip[2]];
  function bar(ez = false) {
    if (ez) {
      const mid = offset(grip, 0, -right.axis[1] * 14, 0);
      beam(offset(mid, -20, 0, 0), offset(mid, 20, 0, 0), 3.5);
      for (const s of sides) {
        const p = s > 0 ? right : left;
        const outer = along(p.grip, p.axis, 14 * s);
        beam(offset(mid, s * 20, 0, 0), outer, 3.5);
        beam(outer, offset(outer, s * (106 - Math.abs(outer[0])), 0, 0), 3.5);
        parts.push(...plate([s * 89, outer[1], outer[2]], 9, 21));
      }
    } else {
      parts.push(cylinder(grip, 314, 3.7, chrome));
      for (const s of sides)
        parts.push(
          ...plate(
            offset(grip, s * 135, 0, 0),
            11,
            id === "sumoBarbellDeadlift" ? 49 : 31,
          ),
        );
    }
  }
  function cable(p: P, q: P) {
    beam(p, q, 1.7, steel);
    parts.push(cylinder(q, 8, 8, rubber));
  }
  function rope(p: P) {
    for (const side of [left, right]) {
      beam(p, side.grip, 3.2, rubber);
      parts.push(cylinder(side.grip, 10, 5, pad, side.axis));
    }
  }
  function tower(at: P, floor: number) {
    const foot: P = [at[0], floor, at[2]];
    beam(at, foot, 4);
    parts.push(
      cylinder(foot, 70, 5, rubber),
      cylinder(offset(foot, 0, 28 + 33 * t, 0), 49, 17, pad),
    );
  }
  switch (id) {
    case "pushUp":
    case "dumbbellFloorPress":
    case "reverseCrunch": {
      const y = id === "pushUp" ? -2 : id === "reverseCrunch" ? -35 : -37;
      cushion([0, y, -196], [0, y, 205], 98, 3);
      if (id === "dumbbellFloorPress")
        for (const side of [left, right])
          parts.push(...handWeight(dumbbell(side.grip, side.axis)));
      break;
    }
    case "bentOverDumbbellRow":
    case "dumbbellForwardLunge":
    case "dumbbellStepUp":
    case "bentOverDumbbellReverseFly":
    case "dumbbellFrontRaise":
    case "standingDumbbellCalfRaise":
    case "seatedDumbbellWristCurl":
    case "seatedReverseDumbbellWristCurl":
    case "dumbbellShrug":
    case "singleLegDumbbellRomanianDeadlift":
      for (const side of [left, right])
        parts.push(...handWeight(dumbbell(side.grip, side.axis)));
      if (id === "dumbbellStepUp") {
        cushion([0, -148, 28], [0, -148, 151], 66);
        for (const z of [41, 137]) {
          beam([0, -149, z], [0, -207, z], 7);
          parts.push(cylinder([0, -207, z], 122, 5, pad));
        }
      }
      if (
        id === "seatedDumbbellWristCurl" ||
        id === "seatedReverseDumbbellWristCurl"
      )
        seat();
      break;
    case "seatedConcentrationCurl":
      seat();
      parts.push(...handWeight(dumbbell(right.grip, right.axis)));
      break;
    case "seatedMachineChestPress":
    case "seatedMachineRow":
    case "seatedMachineShoulderPress":
    case "plateLoadedInclineChestPress":
    case "plateLoadedShoulderPress": {
      const row = id === "seatedMachineRow",
        loaded =
          id === "plateLoadedInclineChestPress" ||
          id === "plateLoadedShoulderPress";
      seat(!row);
      if (row) {
        cushion([0, 48, 47], [0, 108, 47], 28);
        beam([0, -32, 52], [0, 64, 47]);
      }
      const z = lever(id, 1, 0).pivot[2];
      parts.push(cylinder([0, -106, z], 220, 7, rubber));
      beam([0, -110, 10], [0, -106, z]);
      for (const s of sides) {
        const side = s > 0 ? right : left;
        const { pivot, end } = lever(id, s, t);
        beam([pivot[0], -106, z], pivot, 5);
        beam(pivot, end, 5);
        beam(along(side.grip, side.axis, row ? -17 : s * 17), end, 3.5);
        parts.push(
          cylinder(side.grip, 36, 4, rubber, side.axis),
          cylinder(pivot, 14, 10, pad),
        );
        if (loaded) {
          // The loading pin belongs on the lever, clear of the handle.
          const pin = offset(
            end,
            0,
            (pivot[1] - end[1]) * 0.53,
            (pivot[2] - end[2]) * 0.53,
          );
          beam(pin, offset(pin, s * 25, 0, 0), 4, chrome);
          parts.push(...plate(offset(pin, s * 13, 0, 0), 15, 25));
        }
      }
      break;
    }
    case "standingBarbellOverheadPress":
    case "barbellFrontSquat":
    case "sumoBarbellDeadlift":
      bar();
      break;
    case "neutralGripLatPulldown":
    case "supinatedLatPulldown": {
      seat();
      const neutral = id === "neutralGripLatPulldown";
      const high: P = [0, 289, 48];
      beam([0, -110, 174], [0, 289, 174]);
      beam(high, [0, 289, 174]);
      beam([0, -110, 174], [0, -110, 10]);
      parts.push(cylinder([0, 28, 66], 105, 12, pad));
      beam([0, -47, 66], [0, 28, 66]);
      if (neutral) {
        for (const a of [left, right])
          parts.push(cylinder(a.grip, 35, 4, rubber, zAxis));
      }
      parts.push(cylinder(grip, neutral ? 42 : 168, 3.5, steel));
      cable(grip, high);
      break;
    }
    case "wideGripCableRow":
    case "standingCableBicepsCurl": {
      const row = id === "wideGripCableRow";
      if (row) {
        cushion([0, -31, -46], [0, -31, 103], 44);
        cushion([0, -70, 206], [0, 7, 193], 62);
      }
      const anchor: P = [0, row ? 16 : -181, row ? 234 : 177];
      parts.push(cylinder(grip, row ? 193 : 124, 3.5, steel));
      cable(grip, anchor);
      break;
    }
    case "ropeCablePushdown":
    case "singleArmCablePushdown":
    case "ropeFacePull":
    case "kneelingCableCrunch": {
      const face = id === "ropeFacePull",
        kneel = id === "kneelingCableCrunch";
      const end: P = [
        id === "singleArmCablePushdown" ? right.grip[0] : 0,
        kneel ? 249 : face ? 151 : 256,
        kneel ? 264 : 217,
      ];
      const knot = kneel
        ? frame.point(0, 207, 57)
        : offset(grip, 0, face ? 0 : 44, face ? 51 : 16);
      tower(end, kneel ? -126 : -210);
      if (id === "singleArmCablePushdown") {
        cable(right.grip, end);
        parts.push(cylinder(right.grip, 38, 4, pad));
      } else {
        rope(knot);
        cable(knot, end);
      }
      break;
    }
    case "seatedEzBarPreacherCurl":
    case "standingEzBarBicepsCurl":
    case "reverseEzBarCurl":
      if (id === "seatedEzBarPreacherCurl") {
        seat();
        cushion([0, 37, 57], [0, 85, 15], 65);
        beam([0, -106, 58], [0, 36, 58]);
      }
      bar(true);
      break;
    case "closeGripBarbellBenchPress":
    case "smithBenchPress":
    case "inclineSmithBenchPress":
    case "smithSquat": {
      const squat = id === "smithSquat";
      if (!squat) {
        cushion(frame.point(0, -6, -35), frame.point(0, 183, -35), 35);
        cushion([0, -35, 0], [0, -35, 71], 36);
        for (const z of [48, -102])
          beam(
            [0, -108, z],
            [0, -35 + (id === "inclineSmithBenchPress" && z < 0 ? 54 : 0), z],
            7,
          );
      }
      bar();
      if (id !== "closeGripBarbellBenchPress")
        for (const s of sides) {
          const low: P = [s * 117, squat ? -209 : -109, grip[2]];
          beam(low, [low[0], squat ? 163 : 222, low[2]], 4, chrome);
          parts.push(
            cylinder(low, 125, 6, rubber, zAxis),
            cylinder(offset(grip, s * 117, 0, 0), 31, 8, steel, up),
          );
        }
      break;
    }
    case "standingCableChestFly":
      for (const s of sides) {
        const q: P = [s * 211, 117, -64];
        tower(q, -209);
        const hand = s > 0 ? right : left;
        cable(hand.grip, q);
        parts.push(cylinder(hand.grip, 31, 3, pad, up));
      }
      break;
    case "seatedMachineHipAbduction":
    case "seatedMachineHipAdduction":
      seat(true);
      for (const s of sides) {
        const a = s > 0 ? right : left;
        const stop = offset(
          a.knee,
          (id === "seatedMachineHipAbduction" ? 1 : -1) * s * 25,
          0,
          -11,
        );
        beam(offset(a.hip, 0, -42, 0), offset(stop, 0, -42, 0), 6);
        beam(offset(stop, 0, -42, 0), stop);
        parts.push(
          cylinder(stop, 47, 10, pad, up),
          cylinder(offset(a.ankle, 0, -16, 0), 40, 6, rubber),
        );
        beam(offset(stop, 0, -39, 0), offset(a.ankle, 0, -16, 0));
      }
      break;
    case "standingCableHipExtension": {
      const q: P = [32, -183, 158];
      tower([32, 176, 158], -209);
      cable(right.ankle, q);
      parts.push(
        cylinder(right.ankle, 19, 14, rubber, up),
        cylinder([0, 100, 158], 130, 5, steel),
      );
      break;
    }
    case "bodyweightHipExtension":
      cushion([0, -17, -56], [0, -56, -95], 55, 13);
      beam([0, -17, -56], [0, -168, -56], 7);
      beam([0, -168, -56], [0, -168, -173], 7);
      parts.push(cylinder([0, -113, -153], 101, 13, pad));
      beam([0, -113, -153], [0, -168, -153]);
      break;
    case "cablePullThrough": {
      const q: P = [0, -192, -223];
      const knot = offset(grip, 0, -25, -41);
      rope(knot);
      cable(knot, q);
      break;
    }
    case "chinUp":
    case "neutralGripPullUp":
    case "hangingKneeRaise":
    case "weightedPronatedPullUp": {
      if (id === "neutralGripPullUp") {
        for (const a of [left, right]) {
          parts.push(cylinder(a.grip, 76, 4, pad, zAxis));
          beam(offset(a.grip, 0, 0, 36), offset(a.grip, 0, 83, 36), 4);
        }
        parts.push(cylinder([0, 300, 36], 124, 5, steel));
      } else parts.push(cylinder(grip, 198, 4.5, steel));
      break;
    }
    case "parallelBarDip":
    case "assistedParallelBarDip":
    case "weightedParallelBarDip":
      for (const s of sides) {
        parts.push(cylinder([s * 64, 0, 0], 122, 5, pad, zAxis));
        beam([s * 64, 0, 51], [s * 64, -196, 51], 5);
      }
      if (id === "assistedParallelBarDip") {
        const y = right.knee[1] - 22;
        cushion([0, y, -78], [0, y, 17], 46);
        beam([0, y, 0], [0, -204, 0], 7);
      }
      break;
    case "sledCalfPress":
    case "singleLegSledPress": {
      const { hub, plate: deck } = carriage(
        id === "sledCalfPress" ? 190.8 : 193 - 55 * t,
      );
      const shift =
        id === "sledCalfPress"
          ? offset(
              right.tip,
              0,
              -(
                right.ankle[1] +
                31 * Math.sin(right.shoeAngle + 0.47 * t) -
                17 * Math.cos(right.shoeAngle + 0.47 * t)
              ),
              -(
                right.ankle[2] +
                31 * Math.cos(right.shoeAngle + 0.47 * t) +
                17 * Math.sin(right.shoeAngle + 0.47 * t)
              ),
            )
          : ([0, 0, 0] as P);
      parts.push(
        ...sledStation({
          plate: offset(deck, ...shift),
          hub: offset(hub, ...shift),
        }),
      );
      break;
    }
    case "chestSupportedTBarRow": {
      const base: P = [0, -207, 175];
      cushion([0, -39, 9], [0, 7, 73], 30);
      beam([0, -202, 28], [0, -20, 28]);
      beam(base, grip, 7);
      parts.push(
        cylinder(grip, 157, 4, steel),
        ...plate(offset(grip, 0, 0, 17), 14, 29, zAxis),
      );
      for (const side of [left, right])
        parts.push(cylinder(side.grip, 40, 4, pad, zAxis));
      break;
    }
    case "halfKneelingSingleArmCablePress":
      cable(right.grip, [72, 3, -169]);
      break;
  }
  if (id === "weightedPronatedPullUp" || id === "weightedParallelBarDip") {
    const weight = offset(center, 0, -99, 54);
    parts.push({
      group: "belt",
      color: "var(--steel)",
      rings: [9, 12, 23, 26].map((y) => [
        frame.point(0, y, 0),
        [40, 0, 0],
        frame.direction(0, 0, 32),
      ]),
    });
    for (const s of sides) {
      const hook = frame.point(29 * s, 15, 22);
      parts.push(cylinder(hook, 9, 5, chrome, zAxis));
      beam(hook, offset(weight, 0, 0, 8), 2, chrome);
    }
    parts.push(...plate(weight, 13, 26, zAxis));
  }
  return parts;
}
