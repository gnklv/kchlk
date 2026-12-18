import { expect, it } from "vitest";
import { createTorso } from "../domain/body";
import { createProjection } from "./projection";
import { hairView } from "./hair";

it.each([0, 55, 90, 140, 180])(
  "keeps the hair axis on the skull at %i degrees",
  (azimuthDeg) => {
    const project = createProjection({ azimuthDeg, elevationDeg: 7 });
    for (const pitch of [0, 0.35, 0.72]) {
      const head = createTorso([0, 142, 3], pitch, 0);
      const { anchor, tilt, verticalScale, depthScale } = hairView(
        project,
        head,
      );
      const crown = project(head.point(0, 55, 0));
      expect(anchor.x + 30 * verticalScale * Math.sin(tilt)).toBeCloseTo(
        crown.x,
      );
      expect(anchor.y - 30 * verticalScale * Math.cos(tilt)).toBeCloseTo(
        crown.y,
      );
      expect(anchor.depth + 30 * depthScale).toBeCloseTo(crown.depth);
    }
  },
);
