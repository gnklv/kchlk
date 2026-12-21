import { solveJoint, type Point3 } from "./geometry";

// Model units. Grip measures to the centre of the handle, including the palm.
export const lengths = {
  torso: 108,
  upperArm: 64,
  elbowToGrip: 73,
  thigh: 101,
  shin: 96,
} as const;

export type Side = -1 | 1;

// The elbow plane follows the line to the handle even as it passes eye level.
export function pullBend(a: Point3, g: Point3, s: Side, flare: number): Point3 {
  const y = g[1] - a[1],
    z = g[2] - a[2];
  return [s * flare * Math.hypot(y, z), -z, y];
}

export const thoracicBase = 55;

export function createTorso(
  center: Point3,
  pitch: number,
  shoulderOffset: number,
  extension = 0,
) {
  const chestPitch = pitch - extension;
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const cc = Math.cos(chestPitch),
    sc = Math.sin(chestPitch);
  // Rotate the upper segment around the lower rib cage. Keep the original
  // local height coordinates for skin, joint and clothing landmarks.
  function direction(x: number, y: number, z: number, height = 0): Point3 {
    if (extension && height > thoracicBase)
      return [x, y * cc - z * sc, y * sc + z * cc];
    return [x, y * c - z * s, y * s + z * c];
  }
  function point(x: number, y: number, z: number): Point3 {
    const base = extension && y > thoracicBase ? thoracicBase : 0;
    const [dx, dy, dz] = direction(x, y - base, z, y);
    return [
      center[0] + dx,
      center[1] + base * c + dy,
      center[2] + base * s + dz,
    ];
  }
  function shoulderGirdle(side: Side) {
    return {
      clavicle: point(side * 10, lengths.torso + 11, 0),
      shoulder: point(side * shoulderOffset, lengths.torso, 0),
    };
  }
  return { point, direction, shoulderGirdle, chestPitch };
}

// Normalized angular flexion for drawing. Straight = 0, folded back = 1.
export function flexion(a: Point3, joint: Point3, b: Point3) {
  const u = [joint[0] - a[0], joint[1] - a[1], joint[2] - a[2]] as const;
  const v = [b[0] - joint[0], b[1] - joint[1], b[2] - joint[2]] as const;
  const denominator = Math.hypot(...u) * Math.hypot(...v);
  if (!denominator) throw new RangeError("A joint needs two nonzero segments");
  const cosine = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / denominator;
  return Math.acos(Math.min(1, Math.max(-1, cosine))) / Math.PI;
}

export function standingLeg(side: Side, hipOffset: number) {
  const hip: Point3 = [side * hipOffset, 0, 0];
  const knee: Point3 = [
    side * 32,
    -Math.sqrt(lengths.thigh ** 2 - (32 - hipOffset) ** 2 - 4 ** 2),
    4,
  ];
  const ankle: Point3 = [
    side * 41,
    knee[1] - Math.sqrt(lengths.shin ** 2 - 9 ** 2 - 4 ** 2),
    0,
  ];
  return { hip, knee, ankle };
}

export function armToGrip(shoulder: Point3, grip: Point3, bend: Point3) {
  const elbow = solveJoint(
    shoulder,
    grip,
    lengths.upperArm,
    lengths.elbowToGrip,
    bend,
  );
  return { elbow, grip };
}

export function restingLeftArm(shoulder: Point3, hipWidth: number) {
  return armToGrip(shoulder, [-hipWidth - 12, -25, 7], [-0.2, 0, -1]);
}

// Move the shoulder around the clavicle while preserving its length.
export function pullShoulder(
  frame: ReturnType<typeof createTorso>,
  sign: Side,
  shoulderOffset: number,
  drop: number,
  forward: number,
) {
  const span = Math.sqrt(
    (shoulderOffset - 10) ** 2 + 11 ** 2 - drop ** 2 - forward ** 2,
  );
  return frame.point(sign * (10 + span), lengths.torso + 11 - drop, forward);
}
