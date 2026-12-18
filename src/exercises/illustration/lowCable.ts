import type { LowCablePose } from "../families/lowCable";
import type { Point3 } from "../domain/geometry";
import { advance } from "../equipment/dumbbell";
import { torso } from "./torso";
import { limbs } from "./limbs";
import { cylinder } from "./handWeight";
import { axle } from "./machineParts";
import type { Solid } from "./surface";

const steel = "var(--steel)",
  rubber = "var(--rubber)",
  plate = "var(--plate)";
function link(a: Point3, b: Point3, r: number, color: string) {
  const span = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const axis: Point3 = [
    (b[0] - a[0]) / span,
    (b[1] - a[1]) / span,
    (b[2] - a[2]) / span,
  ];
  return cylinder(advance(a, axis, span / 2), span, r, color, axis);
}

function station(pose: LowCablePose): Solid[] {
  const { brace, pulley, attachment, stackLift } = pose;
  const parts: Solid[] = [
    axle([-174, -205, 64], 82, 6, rubber),
    cylinder([-181, -18, 64], 370, 5, steel, [0, 1, 0]),
    cylinder([-203, -18, 64], 370, 4, steel, [0, 1, 0]),
    axle([-192, 168, 64], 32, 6, steel),
    axle([-169, -178, 64], 25, 5, steel),
    cylinder(pulley, 10, 11, plate, [0, 0, 1]),
    cylinder(pulley, 12, 4, steel, [0, 0, 1]),
    link([-181, 115, 64], [-145, 115, 48], 4, steel),
    cylinder(brace, 62, 5, rubber, [0, 1, 0]),
    link([-181, 57, 64], [-145, 57, 48], 4, steel),
    link(pulley, attachment, 1.65, rubber),
  ];
  for (let i = 0; i < 8; i++) {
    parts.push(
      axle(
        [-192, -193 + i * 10 + (i >= 4 ? stackLift : 0), 64],
        44,
        4,
        i === 4 ? "var(--hub)" : plate,
      ),
    );
  }
  return parts;
}

export function lowCableSolids(pose: LowCablePose, woman: boolean): Solid[] {
  const { center, pitch, left, right, cuff, floorY } = pose;
  const parts = [
    ...station(pose),
    ...torso(center, pitch, woman, "standing"),
    ...limbs(left, woman, -1, false, "grip", undefined, { floorY }),
  ];
  if (cuff) {
    const moving = limbs(right, woman, 1, false, "relaxed", undefined, {
      shoeAngle: 0,
    });
    // Rotate the free shoe in the frontal plane with the shin.
    const c = Math.cos(cuff.angle),
      s = Math.sin(cuff.angle);
    const rotate = ([x, y, z]: Point3): Point3 => [
      x * c - y * s,
      x * s + y * c,
      z,
    ];
    const index = moving.findIndex((p) => p.group === "shin1");
    for (const part of moving.slice(index + 1)) {
      part.rings = part.rings.map(([p, w, d]) => {
        const [x, y, z] = right.ankle;
        const [dx, dy, dz] = rotate([p[0] - x, p[1] - y, p[2] - z]);
        return [[x + dx, y + dy, z + dz], rotate(w), rotate(d)];
      });
    }
    parts.push(
      ...moving,
      cylinder(cuff.cuff, 15, 11.5, rubber, cuff.shin),
      cylinder(cuff.attachment, 5, 4, steel, cuff.shin),
    );
  } else {
    parts.push(
      ...limbs(right, woman, 1, false, "grip", undefined, { floorY }),
      cylinder(right.grip, 33, 4, rubber, right.axis),
    );
  }
  return parts;
}
