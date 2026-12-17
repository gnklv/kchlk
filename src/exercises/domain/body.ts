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

export function createTorso(
  center: Point3,
  pitch: number,
  shoulderOffset: number,
) {
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const direction = (x: number, y: number, z: number): Point3 => [
    x,
    y * c - z * s,
    y * s + z * c,
  ];
  function point(x: number, y: number, z: number): Point3 {
    const [dx, dy, dz] = direction(x, y, z);
    return [center[0] + dx, center[1] + dy, center[2] + dz];
  }
  function shoulderGirdle(side: Side) {
    return {
      clavicle: point(side * 10, lengths.torso + 11, 0),
      shoulder: point(side * shoulderOffset, lengths.torso, 0),
    };
  }
  return { point, direction, shoulderGirdle };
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
