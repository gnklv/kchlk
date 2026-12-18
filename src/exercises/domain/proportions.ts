// Art direction for the two lab silhouettes, in model units.
export function getFigureProportions(woman: boolean) {
  return woman
    ? {
        shoulderOffset: 37,
        benchChestDepth: 42.3,
        armRadius: 12.5,
        waist: 29,
        hipOffset: 24,
        thighRadius: 27,
      }
    : {
        shoulderOffset: 46,
        benchChestDepth: 34.7,
        armRadius: 15,
        waist: 34,
        hipOffset: 21,
        thighRadius: 25,
      };
}
