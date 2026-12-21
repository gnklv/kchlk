import type { MuscleId } from "../domain/muscleRoles";

// Schematic surface regions for the athletic standing figure in orthographic
// front and back views. Deep muscles share their regional surface projection.
type Region = { back: boolean; groups: string[]; path: string; scale?: number };
export function loadRegions(woman: boolean): Record<MuscleId, Region> {
  const chest = woman ? 0.79 : 1,
    hip = woman ? 1.1 : 1;
  const trunk = (back: boolean, path: string): Region => ({
    back,
    groups: ["body"],
    path,
    scale: chest,
  });
  const arm = (back: boolean, path: string): Region => ({
    back,
    groups: ["upper-arm"],
    path,
    scale: woman ? 0.84 : 1,
  });
  const thigh = (back: boolean, path: string): Region => ({
    back,
    groups: ["body"],
    path,
    scale: hip,
  });
  const calf = (path: string): Region => ({
    back: true,
    groups: ["shin"],
    path,
    scale: hip,
  });
  const cuff = trunk(
    true,
    "M14 -114 Q34 -123 46 -105 L33 -86 Q17 -89 14 -114Z",
  );
  const abs = trunk(false, "M2 -74 Q11 -77 18 -70 L14 -22 Q11 -9 2 -6Z");
  return {
    pectoralisMajor: trunk(
      false,
      "M2 -105 Q18 -113 31 -110 Q39 -105 47 -102 Q34 -92 36 -79 C26 -69 9 -69 2 -76Z",
    ),
    anteriorDeltoid: arm(
      false,
      "M37 -116 C46 -121 59 -119 60 -104 Q58 -92 53 -83 Q50 -103 37 -116Z",
    ),
    middleDeltoid: arm(
      false,
      "M49 -119 Q71 -121 69 -93 L58 -79 Q64 -105 49 -119Z",
    ),
    posteriorDeltoid: arm(
      true,
      "M35 -112 C51 -131 75 -112 66 -90 L58 -82 Q56 -98 35 -112Z",
    ),
    bicepsBrachii: arm(
      false,
      "M46 -102 C38 -85 40 -61 55 -49 Q67 -79 46 -102Z",
    ),
    brachialis: arm(false, "M60 -83 Q71 -63 58 -46 Q63 -65 60 -83Z"),
    tricepsBrachii: arm(
      true,
      "M40 -102 Q51 -101 57 -84 L65 -90 Q74 -63 57 -43 Q39 -57 40 -102Z",
    ),
    anconeus: arm(true, "M59 -50 L70 -55 L63 -36Z"),
    hipAdductors: thigh(false, "M5 11 L21 13 Q13 46 12 68 Q3 46 5 11Z"),
    hipFlexors: thigh(false, "M12 -14 L31 -10 Q21 2 18 21 L10 7Z"),
    wristFlexors: {
      back: false,
      groups: ["forearm"],
      scale: woman ? 0.94 : 1,
      path: "M51 -44 Q68 -41 69 -1 L65 1 Q53 -13 51 -44Z",
    },
    wristExtensors: {
      back: true,
      groups: ["forearm"],
      scale: woman ? 0.94 : 1,
      path: "M56 -45 Q74 -42 72 -1 L67 1 Q52 -18 56 -45Z",
    },
    brachioradialis: {
      back: false,
      groups: ["forearm"],
      scale: woman ? 0.94 : 1,
      path: "M54 -47 C71 -52 76 -24 71 -2 Q65 -28 54 -47Z",
    },
    serratusAnterior: trunk(
      false,
      "M26 -78 L45 -88 L39 -54 L21 -49 L33 -63 L23 -60 L36 -74Z",
    ),
    rectusAbdominis: abs,
    abdominals: abs,
    obliques: trunk(false, "M21 -64 L37 -72 Q26 -46 33 -26 L15 -12Z"),
    trapezius: trunk(true, "M2 -136 Q10 -123 41 -116 L22 -104 L2 -66Z"),
    middleTrapezius: trunk(true, "M2 -112 L32 -113 L23 -94 L2 -90Z"),
    rhomboids: trunk(true, "M2 -110 L20 -101 L16 -83 L2 -77Z"),
    supraspinatus: trunk(true, "M11 -114 Q26 -121 45 -112 L19 -106Z"),
    remainingCuff: cuff,
    rotatorCuff: cuff,
    teresMajor: trunk(true, "M16 -90 L41 -102 L44 -90 L24 -82Z"),
    latissimusDorsi: trunk(true, "M5 -65 Q25 -79 42 -94 C39 -57 27 -42 6 -23Z"),
    erectorSpinae: trunk(true, "M3 -86 Q20 -58 16 -5 L4 -2Z"),
    gluteusMaximus: thigh(
      true,
      "M4 -16 Q20 -17 37 -4 C49 10 38 32 17 29 Q1 28 4 15Z",
    ),
    gluteusMedius: thigh(true, "M14 -13 Q43 -28 44 11 Q35 -10 14 -13Z"),
    gluteusMinimus: thigh(true, "M23 -7 L43 -13 L42 9Z"),
    tensorFasciaeLatae: thigh(false, "M30 -15 Q50 -3 42 29 L31 4Z"),
    quadriceps: thigh(
      false,
      "M22 7 C36 17 45 37 41 60 Q38 80 34 86 L30 71 Q32 85 26 94 Q11 87 11 72 Q10 63 15 50 L18 64 Q16 34 22 7Z",
    ),
    adductorMagnus: thigh(true, "M5 22 Q24 44 17 78 Q2 53 5 22Z"),
    hamstrings: thigh(
      true,
      "M9 31 Q27 38 39 25 C42 44 39 82 32 94 Q30 74 25 66 Q18 81 17 92 C10 77 7 49 9 31Z",
    ),
    gastrocnemius: calf(
      "M25 112 Q39 111 40 148 L32 159 L26 129 L24 162 C8 152 9 124 25 112Z",
    ),
    soleus: calf("M13 134 Q23 175 40 134 L29 182 L24 182Z"),
  };
}

// Fine internal lines follow the major bundles at this small display size.
export const regionDetails: Partial<Record<MuscleId, string>> = {
  pectoralisMajor:
    "M6 -102 Q17 -97 39 -102 M6 -93 Q20 -90 37 -99 M6 -80 Q27 -83 35 -96",
  tricepsBrachii: "M46 -93 Q44 -73 55 -57 M54 -81 Q62 -73 58 -56",
  bicepsBrachii: "M46 -92 Q53 -78 54 -56 M45 -84 Q43 -69 50 -61",
  gluteusMaximus: "M7 -10 Q21 1 35 6 M7 0 Q20 13 35 14 M8 12 Q15 20 28 23",
  quadriceps: "M25 19 Q31 45 25 85 M31 26 Q40 51 34 70 M16 66 Q17 80 21 83",
  hamstrings: "M15 38 Q13 55 19 70 M34 35 Q28 51 32 70",
  latissimusDorsi:
    "M9 -60 Q28 -69 38 -85 M9 -49 Q21 -53 35 -76 M9 -37 Q21 -46 28 -58",
};
