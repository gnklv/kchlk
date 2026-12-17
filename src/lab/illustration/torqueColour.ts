// Illustrative colours for the external moment of the dumbbell.
export function torqueColour(ratio: number) {
  const t = Math.max(0, Math.min(1, ratio));
  const start = t < 0.5 ? [255, 159, 106] : [246, 112, 61];
  const end = t < 0.5 ? [246, 112, 61] : [182, 44, 28];
  const u = t < 0.5 ? t * 2 : t * 2 - 1;
  return (
    "rgb(" +
    start.map((v, i) => Math.round(v + (end[i]! - v) * u)).join(",") +
    ")"
  );
}
