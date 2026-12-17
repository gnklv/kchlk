import { lengths } from "../domain/body";
import type { Point } from "./figure";

// Local y follows the upper arm. Local +x faces forward in profile.
// These are drawing controls, not measurements of muscle activation.
export function getBicepsShape(flexion: number, radius: number, side: number) {
  const peak = 34 - 7 * flexion;
  const tip = 55 - 10 * flexion;
  const center = side * radius * 0.43;
  const width = radius * (0.52 + 0.19 * flexion) * (1 - 0.14 * side);
  const front = radius * (0.99 + 0.36 * flexion * side + 0.11 * flexion);
  return { peak, tip, center, width, front };
}

export function buildUpperArm(
  shoulder: Point,
  elbow: Point,
  flexion: number,
  radius: number,
  side: number,
) {
  const dx = elbow.x - shoulder.x,
    dy = elbow.y - shoulder.y;
  const angle = (Math.atan2(-dx, dy) * 180) / Math.PI;
  const length = Math.hypot(dx, dy);
  const { peak, tip, center, width, front } = getBicepsShape(
    flexion,
    radius,
    side,
  );
  const r = radius;
  const outer = center + width;
  const inner = center - width;
  const root = center * 0.75;
  const end = center * 0.85;
  const top = 10;
  const outline = `M${-r} 0
 A${r} ${r} 0 0 1 ${r} 0
 C${r} 10 ${r * 0.9} 11 ${r * 0.9} 14
 C${r * 0.9} 18 ${front} ${peak - 9} ${front} ${peak}
 C${front} ${peak + 12} 9 49 10 64
 A10 10 0 0 1 -10 64
 C-10 54 ${-r * 1.04} 45 ${-r * 0.96} 30
 Q${-r * 0.92} 21 ${-r} 0Z`;
  const biceps = `M${root - 1.5} ${top} Q${root} ${top + 2} ${root + 1.5} ${top}
 C${root + 3} 16 ${outer} ${peak - 11} ${outer} ${peak}
 C${outer} ${peak + 10} ${end + 2} ${tip - 6} ${end + 1} ${tip} h-2
 C${end - 2} ${tip - 5} ${inner} ${peak + 9} ${inner} ${peak}
 C${inner} ${peak - 10} ${root - 3} 15 ${root - 1.5} ${top}Z`;
  const highlight = `M${root} 15 Q${outer + width * 0.3} ${peak} ${end} ${tip - 5}
 Q${outer - width * 0.25} ${peak} ${root} 15Z`;
  const tendon = `M${end - 1} ${tip - 1} Q${end} 54 4 64 Q${end + 1} 54 ${end + 1} ${tip - 1}Z`;
  const shoulderShade = `M${-r} 0 Q${-r * 0.35} 12 ${r * 0.26} 11 Q${-r * 0.5} 14 ${-r * 0.72} 22Z`;
  const backShade = `M${-r * 0.84} 24 Q${-r * 0.45} 44 -8 58 Q${-r * 1.18} 39 ${-r * 0.84} 24`;
  return {
    outline,
    biceps,
    highlight,
    tendon,
    shoulderShade,
    backShade,
    transform: `translate(${shoulder.x} ${shoulder.y}) rotate(${angle}) scale(1 ${length / 64})`,
  };
}

// The forearm can point straight at the camera. Shorten the contour
// in that view so it cannot flip across the wrist.
export function buildForearm(elbow: Point, hand: Point) {
  const dx = hand.x - elbow.x,
    dy = hand.y - elbow.y;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(-dx, dy) * 180) / Math.PI;
  return {
    transform: `translate(${elbow.x} ${elbow.y}) rotate(${angle}) scale(1 ${length / lengths.elbowToGrip})`,
    outline: `M-10 0 C-14 19 -8 41 -6 ${lengths.elbowToGrip} H6 C6 52 17 22 10 0Z`,
    shadow: "M-9 3 Q-4 32 -5 60 Q-13 21 -9 3",
  };
}
