function simplify(xs: number[], ys: number[]) {
  // Preserve the four corners of tiny islands, but suppress larger staircases.
  const tolerance = xs.length <= 12 ? 0.64 : 0.52;
  const last = xs.length - 1;
  const kept = [0];
  // Split a closed ring at its most distant vertex, then apply
  // Douglas-Peucker independently to the two arcs.
  function arc(start: number, end: number) {
    const x = xs[start]!,
      y = ys[start]!;
    const dx = xs[end]! - x,
      dy = ys[end]! - y;
    const length2 = dx * dx + dy * dy;
    let worst = tolerance * tolerance,
      split = -1;
    for (let i = start + 1; i < end; i++) {
      const px = xs[i]! - x,
        py = ys[i]! - y;
      const along = px * dx + py * dy;
      const t = along <= 0 ? 0 : along >= length2 ? 1 : along / length2;
      const ax = px - t * dx,
        ay = py - t * dy;
      const error = ax * ax + ay * ay;
      if (error > worst) {
        worst = error;
        split = i;
      }
    }
    if (split === -1) {
      kept.push(end);
      return;
    }
    arc(start, split);
    arc(split, end);
  }
  arc(0, last);
  kept.pop();
  return kept.length < 3 ? Array.from({ length: last }, (_, i) => i) : kept;
}

// Average along the closed boundary before fitting curves. Sampling every
// unit edge gives long, barely tilted runs the same weight as steep slopes.
function smoothBoundary(xs: number[], ys: number[], scale: number) {
  const count = xs.length - 1;
  if (count < 16) return;
  const radius = Math.min(Math.round(3 * scale), Math.floor(count / 6));
  for (const values of [xs, ys]) {
    const src = values.slice(0, count);
    for (let i = 0; i < count; i++) {
      let sum = src[i]! * (radius + 1);
      for (let k = 1; k <= radius; k++)
        sum +=
          (src[(i - k + count) % count]! + src[(i + k) % count]!) *
          (radius + 1 - k);
      values[i] = sum / (radius + 1) ** 2;
    }
    values[count] = values[0]!;
  }
}

function path(
  xs: number[],
  ys: number[],
  scale: number,
  minX: number,
  minY: number,
) {
  // Keep the exact four corners of axis-aligned rectangles.
  let turns = 0;
  for (let i = 1; i < xs.length - 1; i++) {
    if (xs[i - 1] === xs[i + 1] || ys[i - 1] === ys[i + 1]) continue;
    if (++turns > 4) break;
  }
  const corners = turns <= 4;
  if (!corners) smoothBoundary(xs, ys, scale);
  const ids = simplify(xs, ys);
  // Limit rounding on long straight edges. A midpoint-only spline would
  // turn an entire rectangle into an oval.
  const point = (x: number, y: number) =>
    Math.round((minX + x / scale) * 1000) / 1000 +
    " " +
    Math.round((minY + y / scale) * 1000) / 1000;
  let d = "",
    previous = "";
  for (let i = 0; i < ids.length; i++) {
    const k = ids[i]!,
      prev = ids[(i + ids.length - 1) % ids.length]!,
      next = ids[(i + 1) % ids.length]!;
    const x = xs[k]!,
      y = ys[k]!;
    function toward(j: number) {
      const dx = xs[j]! - x,
        dy = ys[j]! - y;
      const t = Math.min(
        0.5,
        (corners ? 1.5 : 5 * scale) / Math.sqrt(dx * dx + dy * dy),
      );
      return point(x + dx * t, y + dy * t);
    }
    const before = toward(prev);
    if (before !== previous) d += (i ? "L" : "M") + before;
    previous = toward(next);
    d += "Q" + point(x, y) + " " + previous;
  }
  return d + "Z";
}

export function trace(
  labels: Uint8Array,
  width: number,
  height: number,
  scale: number,
  minX: number,
  minY: number,
  minimumPerimeter = 0,
  boundary?: (
    region: number,
    x: readonly number[],
    y: readonly number[],
  ) => void,
): Map<number, string> {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 0 ||
    height < 0 ||
    labels.length !== width * height ||
    !(scale > 0) ||
    !Number.isFinite(scale)
  )
    throw new RangeError("Invalid label buffer or scale");
  const paths = new Map<number, string>();
  if (!labels.length) return paths;
  // A zero rim avoids branches and accidental row wrapping during walks.
  const stride = width + 2;
  const pixels = new Uint8Array(stride * (height + 2));
  const visited = new Uint8Array(pixels.length);
  for (let y = 0; y < height; y++)
    pixels.set(
      labels.subarray(y * width, (y + 1) * width),
      (y + 1) * stride + 1,
    );

  // Every boundary, including a hole, contains at least one eastward edge.
  // Keep the region to the right, sampling every edge on the pixel grid.
  const step = [1, stride, -1, -stride],
    dx = [1, 0, -1, 0],
    dy = [0, 1, 0, -1];
  for (let row = 1; row <= height; row++) {
    const end = row * stride + width;
    for (let start = row * stride + 1; start <= end; start++) {
      const color = pixels[start]!;
      if (!color || pixels[start - stride] === color || visited[start])
        continue;
      let pixel = start,
        dir = 0,
        x = start - row * stride - 1,
        y = row - 1;
      const xs = [x],
        ys = [y];
      do {
        if (dir === 0) visited[pixel] = 1;
        x += dx[dir]!;
        y += dy[dir]!;
        const forward = pixel + step[dir]!;
        if (pixels[forward] !== color) {
          // Prefer a right turn at a diagonal contact (4-connected fill).
          dir = (dir + 1) & 3;
        } else {
          const left = (dir + 3) & 3;
          const diagonal = forward + step[left]!;
          if (pixels[diagonal] !== color) {
            pixel = forward;
            xs.push(x);
            ys.push(y);
            continue;
          }
          pixel = diagonal;
          dir = left;
        }
        xs.push(x);
        ys.push(y);
      } while (pixel !== start || dir !== 0);
      if (xs[xs.length - 1] !== xs[0] || ys[ys.length - 1] !== ys[0]) {
        xs.push(xs[0]!);
        ys.push(ys[0]!);
      }
      if (xs.length - 1 < minimumPerimeter * scale) continue;
      boundary?.(color, xs, ys);
      paths.set(
        color,
        (paths.get(color) ?? "") + path(xs, ys, scale, minX, minY),
      );
    }
  }
  return paths;
}
