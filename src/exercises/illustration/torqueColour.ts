// Illustrative colours for the external moment of the weight.
export function torqueColour(ratio: number) {
  const t = Math.max(0, Math.min(1, ratio));
  const start = t < 0.5 ? [235, 155, 112] : [220, 119, 82];
  const end = t < 0.5 ? [220, 119, 82] : [190, 76, 56];
  const u = t < 0.5 ? t * 2 : t * 2 - 1;
  return (
    "rgb(" +
    start.map((v, i) => Math.round(v + (end[i]! - v) * u)).join(",") +
    ")"
  );
}
