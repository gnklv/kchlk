import {
  along,
  curl,
  hang,
  leg,
  offset,
  polar,
  rad,
  reach,
  seated,
  sitting,
  type Routine,
  type P,
} from "./rig";
export const arms: Routine = (id, t) => {
  switch (id) {
    case "ropeCablePushdown":
    case "singleArmCablePushdown": {
      const single = id === "singleArmCablePushdown";
      return {
        center: sitting,
        pitch: 0.11,
        focus: "triceps",
        arms: (s, a) => {
          if (single && s === -1) return hang(s, a);
          const elbow = along(a, [0, -1, 0.08], 64);
          const angle = (98 - 90 * t) * rad;
          const grip = along(
            elbow,
            [
              single ? 0 : s * (-0.32 + 0.51 * t),
              -Math.cos(angle),
              Math.sin(angle),
            ],
            73,
          );
          return { elbow, grip, axis: single ? [1, 0, 0] : [0, 1, 0] };
        },
      };
    }
    case "seatedEzBarPreacherCurl":
    case "standingEzBarBicepsCurl":
    case "seatedConcentrationCurl":
    case "reverseEzBarCurl":
    case "standingCableBicepsCurl": {
      const preacher = id === "seatedEzBarPreacherCurl",
        concentration = id === "seatedConcentrationCurl";
      return {
        center: sitting,
        pitch: preacher ? 0.19 : concentration ? 0.78 : 0,
        focus: "curl",
        legs: concentration
          ? (s, h) => leg(h, [s * 96, -101, 84], [s * 0.5, 1, 1])
          : preacher
            ? seated
            : undefined,
        arms: (s, a) => {
          if (concentration && s === -1)
            return reach(a, [-74, 10, 67], [-1, 0, -1]);
          const upper = preacher ? 48 : concentration ? 4 : 8;
          const ez =
            id === "seatedEzBarPreacherCurl" ||
            id === "standingEzBarBicepsCurl" ||
            id === "reverseEzBarCurl";
          return curl(
            a,
            upper,
            upper + 10 + (preacher ? 101 : 116) * t,
            ez
              ? [0.96, s * (id === "reverseEzBarCurl" ? -0.28 : 0.28), 0]
              : [1, 0, 0],
          );
        },
      };
    }
    case "seatedDumbbellWristCurl":
    case "seatedReverseDumbbellWristCurl": {
      // Keep the forearm on the thigh. Only the palm and handle rotate.
      return {
        center: sitting,
        pitch: 0.66,
        legs: seated,
        focus: "wrist",
        arms: (s, a) => {
          const elbow = along(a, [s * 0.02, -1, -0.14], 64);
          const wrist = offset(elbow, 0, 0, 59);
          const reverse = id === "seatedReverseDumbbellWristCurl";
          const grip = polar(wrist, reverse ? 53 + 68 * t : 43 + 85 * t, 14);
          return { elbow, wrist, grip, axis: [1, 0, 0] as P };
        },
      };
    }
    default:
      throw new Error("Unknown arm exercise " + id);
  }
};
