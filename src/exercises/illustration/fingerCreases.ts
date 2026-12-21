// Trace only shared edges, keeping the palm and the outer silhouette unlined.
// Each clockwise edge has the neighbouring pixel on its left.
export function fingerCreases(
  xs: readonly number[],
  ys: readonly number[],
  scale: number,
  minX: number,
  minY: number,
  shared: (x: number, y: number) => boolean,
) {
  const n = xs.length - 1;
  const edges = xs.slice(0, n).map((x, i) => {
    const y = ys[i]!,
      dx = xs[i + 1]! - x,
      dy = ys[i + 1]! - y;
    return shared(Math.floor(x + (dx + dy) / 2), Math.floor(y + (dy - dx) / 2));
  });
  const start = edges.indexOf(false);
  if (start < 0) return "";
  let path = "",
    run = 0;
  for (let step = 1; step <= n; step++) {
    const index = (start + step) % n;
    if (edges[index]) {
      run++;
      continue;
    }
    if (run >= 3 * scale) {
      // Inset the ends and average the pixel staircase into one soft curve.
      function point(t: number) {
        const k = (index - Math.round(run * t) + n) % n;
        const avg = (a: readonly number[]) =>
          (a[(k + n - 1) % n]! + 2 * a[k]! + a[(k + 1) % n]!) / (4 * scale);
        return [minX + avg(xs), minY + avg(ys)].join(" ");
      }
      path +=
        "M" +
        point(0.12) +
        "C" +
        point(0.35) +
        " " +
        point(0.65) +
        " " +
        point(0.88);
    }
    run = 0;
  }
  return path;
}
