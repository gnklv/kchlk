import type { getDumbbellBicepsCurlArm } from "./dumbbellBicepsCurl";

export type BicepsDynamics = {
  lengthRatio: number;
  thicknessRatio: number;
  relativeTorque: number;
  phase: "shortening" | "lengthening" | "top" | "bottom";
};

export function getBicepsDynamics(
  arm: ReturnType<typeof getDumbbellBicepsCurlArm>,
  returning: boolean,
): BicepsDynamics {
  const { elbow, grip, progress } = arm;
  // Artistic shortening with constant illustrative muscle volume.
  const lengthRatio = 1 - 0.24 * progress;

  // Gravity acts along Y. Normalize the dumbbell's moment arm by grip radius.
  const horizontal = Math.hypot(grip[0] - elbow[0], grip[2] - elbow[2]);
  const radius = Math.hypot(horizontal, grip[1] - elbow[1]);
  return {
    lengthRatio,
    thicknessRatio: 1 / Math.sqrt(lengthRatio),
    relativeTorque: horizontal / radius,
    phase:
      progress <= 0
        ? "bottom"
        : progress >= 1
          ? "top"
          : returning
            ? "lengthening"
            : "shortening",
  };
}
