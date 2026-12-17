type Phase = {
  durationMs: number;
  ease: (t: number) => number;
};

export const cosineEase = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
export const smoothStep = (t: number) => t * t * (3 - 2 * t);

export function createRepetition(outward: Phase, returning: Phase) {
  const durationMs = outward.durationMs + returning.durationMs;
  const turnaround = outward.durationMs / durationMs;
  function sample(cycle: number) {
    if (cycle <= 0 || cycle >= 1) return { progress: 0, returning: false };
    if (cycle <= turnaround)
      return { progress: outward.ease(cycle / turnaround), returning: false };
    return {
      progress: 1 - returning.ease((cycle - turnaround) / (1 - turnaround)),
      returning: true,
    };
  }
  return { durationMs, turnaround, sample };
}
