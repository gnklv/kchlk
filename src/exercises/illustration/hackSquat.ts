import type { hackSquatPose } from "../library/plateLoadedHackSquat/motion";
import { createTorso } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";
import { rail, axle } from "./machineParts";
import { torso } from "./torso";
import { limbs } from "./limbs";
import { hipExtensionShape, gluteSections } from "./lowerBodyShape";

export function hackSquatSolids(
  pose: ReturnType<typeof hackSquatPose>,
  woman: boolean,
): Solid[] {
  const { center, pitch, hub, platform, left, right } = pose;
  const fixed = createTorso([0, 0, 0], pitch, 0);
  const sled = createTorso(center, pitch, 0);
  const pad = "var(--plate)",
    rubber = "var(--rubber)",
    steel = "var(--steel)";
  const base: Point3 = [0, -162, -185],
    end: Point3 = [0, -162, 192];
  const parts: Solid[] = [
    axle(base, 152, 6, rubber),
    axle(end, 152, 6, rubber),
    {
      color: pad,
      rings: [-54, -50, 50, 54].map((z) => [
        [
          0,
          platform[1] + (z - 6) * Math.SQRT1_2,
          platform[2] + (z + 6) * Math.SQRT1_2,
        ],
        [Math.abs(z) > 50 ? 65 : 72, 0, 0],
        fixed.direction(0, 6, 0),
      ]),
    },
    {
      color: pad,
      rings: [-18, -13, 106, 126, 145, 153].map((y) => [
        sled.point(0, y, -35),
        [y > 120 ? 25 : 37, 0, 0],
        sled.direction(0, 0, 8),
      ]),
    },
    axle(hub, 220, 5, steel),
    axle(sled.point(0, 132, -36), 126, 6, steel),
  ];
  for (const sign of [-1, 1] as const) {
    const x = sign * 49;
    const top = fixed.point(x, 145, -64),
      bottom = fixed.point(x, -154, -64);
    const disc: Point3 = [sign * 89, hub[1], hub[2]];
    const handle = sign * 62;
    const grip = sign === 1 ? right.grip : left.grip;
    parts.push(
      rail(x, base, end, 5),
      rail(x, base, top, 6),
      rail(x, bottom, top, 5),
      rail(x, bottom, fixed.point(x, -211, 14), 6),
      rail(x, end, fixed.point(x, -211, 67), 6),
      rail(sign * 26, hub, sled.point(0, 67, -35), 8),
      axle(disc, 13, 28, pad),
      axle(disc, 14, 22, rubber),
      axle(disc, 16, 10, "var(--hub)"),
      {
        color: rubber,
        rings: [-38, -26, 20, 26].map((z) => [
          sled.point(sign * 36, 132, z),
          [14, 0, 0],
          sled.direction(0, 9, 0),
        ]),
      },
      rail(
        handle,
        sled.point(handle, 132, -36),
        sled.point(handle, 132, 53),
        4,
      ),
      rail(handle, sled.point(handle, 132, 53), grip, 4),
      axle(grip, 29, 5, rubber),
    );
  }
  const trunk = torso(center, pitch, woman, "supine");
  const shape = hipExtensionShape(pose);
  const pelvis = trunk.find((p) => p.group === "waist");
  if (pelvis) pelvis.rings = gluteSections(pelvis.rings, shape);
  const shoe = { shoeAngle: -pitch };
  return [
    ...parts,
    ...trunk,
    ...limbs(left, woman, -1, true, "grip", shape, shoe),
    ...limbs(right, woman, 1, true, "grip", shape, shoe),
  ];
}
