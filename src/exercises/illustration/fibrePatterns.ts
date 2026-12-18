// Across a muscle, negative offsets are medial and positive offsets lateral.
// Rows 0–8 run from the proximal end towards the insertion.
export type FibrePattern =
  | { kind: "biceps" }
  | { kind: "glute"; sign: 1 | -1 }
  | { kind: "middleDeltoid"; sign: 1 | -1 }
  | { kind: "latissimus"; sign: 1 | -1 }
  | { kind: "longitudinal"; sign: 1 | -1 }
  | { kind: "quadriceps"; sign: 1 | -1; deep: boolean; stretchRatio: number };

type Ribbon = (
  start: number,
  end: number,
  width: number,
  first: number,
  last: number,
  lengthScale?: number,
) => string;

export function fibrePattern(pattern: FibrePattern, ribbon: Ribbon) {
  const divisions: string[] = [];
  const fibres: string[] = [];
  let deepArea = "";
  if (pattern.kind === "biceps") {
    // The long and short heads merge towards the elbow.
    divisions.push(ribbon(-0.22, 0.04, 0.155, 0, 6));
    fibres.push(
      ribbon(-0.72, -0.43, 0.078, 1, 7),
      ribbon(-0.42, -0.19, 0.06, 0, 7),
      ribbon(0.14, 0.21, 0.077, 0, 8),
      ribbon(0.58, 0.41, 0.072, 1, 7),
    );
  } else if (pattern.kind === "middleDeltoid") {
    // Short oblique bundles converge in pairs along the internal tendons.
    for (const side of [-1, 1]) {
      fibres.push(
        ribbon(side * 0.88, side * 0.47, 0.1, 1, 5),
        ribbon(side * 0.1, side * 0.47, 0.1, 1, 5),
        ribbon(side * 0.8, side * 0.16, 0.11, 4, 8),
      );
    }
  } else if (pattern.kind === "latissimus") {
    // Inferior fibres climb steeply, upper thoracic fibres run more
    // transversely. Both converge at the posterior axillary fold.
    fibres.push(
      ribbon(0.62, 0.54, 0.09, 0, 8),
      ribbon(0.15, 0.29, 0.085, 0, 8),
      ribbon(-0.58, 0.09, 0.082, 1, 8),
      ribbon(-0.85, -0.08, 0.09, 3, 8),
      ribbon(-0.91, -0.34, 0.09, 5, 8),
    );
  } else if (pattern.kind === "quadriceps") {
    const centre = -0.17;
    // The vasti approach the patella obliquely on either side.
    divisions.push(
      ribbon(-0.6, -0.45, 0.13, 0, 8),
      ribbon(0.27, 0.15, 0.13, 0, 8),
    );
    for (const row of [1, 3, 5]) {
      fibres.push(
        ribbon(-0.92, -0.56, 0.075, row, row + 3),
        ribbon(0.92, 0.26, 0.07, row - 1, row + 3),
      );
    }
    if (pattern.deep) {
      deepArea = ribbon(centre, centre, 0.72, 0, 8);
      for (const offset of [-0.39, -0.17, 0.05])
        fibres.push(ribbon(offset, offset + 0.04, 0.065, 1, 8));
    } else {
      // Short paired strokes follow the bipennate rectus femoris.
      for (const row of [0, 2, 4]) {
        fibres.push(
          ribbon(centre, -0.46, 0.067, row, row + 3, pattern.stretchRatio),
          ribbon(centre, 0.11, 0.067, row, row + 3, pattern.stretchRatio),
        );
      }
    }
  } else {
    for (const offset of [-0.7, -0.32, 0.08, 0.47, 0.8]) {
      fibres.push(ribbon(offset, offset * 0.72, 0.068, 1, 8));
    }
  }
  return { fibres, divisions, deepArea };
}
