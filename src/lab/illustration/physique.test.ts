import { expect, it } from "vitest";
import { athletic, baseline, standingBody, type Physique } from "./physique";
import { standingSolids } from "./standing";
import { createIllustrator } from "./surface";

it.each([true, false])(
  "preserves neutral stance through profile changes, woman=%s",
  (woman) => {
    const body = (physique: Physique) =>
      standingBody({ woman, physique, trail: false });
    const original = standingSolids(woman);
    expect(body(baseline)).toEqual(original);
    const draw = createIllustrator();
    for (const physique of [athletic, { upper: 1.5, waist: 1.5, lower: 1.5 }]) {
      const parts = body(physique);
      const heights = (solids: typeof parts) =>
        solids.flatMap((s) => s.rings.map(([center]) => center[1]));
      expect(heights(parts)).toEqual(heights(original));
      for (const azimuthDeg of [0, 45, 90, 135, 180]) {
        const { paths, masks } = draw(parts, { azimuthDeg, elevationDeg: 0 });
        expect(masks.has("waist")).toBe(true);
        expect(masks.has("torso")).toBe(true);
        for (const { path } of paths) {
          expect(path).not.toMatch(/NaN|Infinity/);
          expect(path.endsWith("Z")).toBe(true);
        }
      }
    }
  },
);
