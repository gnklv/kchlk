// Limit a delayed frame to avoid skipping most of a repetition after a stall.
export function advanceCycle(
  cycle: number,
  elapsedMs: number,
  speed: number,
  durationMs: number,
) {
  const step = Math.min(100, Math.max(0, elapsedMs));
  return (cycle + (step * speed) / durationMs) % 1;
}
