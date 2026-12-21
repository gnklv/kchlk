// Product thresholds, not a physiological assessment.
export const feedbackPolicy = {
  highEffort: 8,
  lowReadiness: 2,
  days: 28,
} as const;

export function lowReadiness(value?: number) {
  return value !== undefined && value <= feedbackPolicy.lowReadiness;
}
export function highEffort(value?: number) {
  return value !== undefined && value >= feedbackPolicy.highEffort;
}
type Feedback = { readiness?: number; exertion?: number };
export function hasStrain(row: Feedback) {
  return lowReadiness(row.readiness) || highEffort(row.exertion);
}

// Two comparable exposures must confirm the same signal.
export function repeatedStrain(a: Feedback, b: Feedback) {
  return {
    hard: highEffort(a.exertion) && highEffort(b.exertion),
    low: lowReadiness(a.readiness) && lowReadiness(b.readiness),
  };
}
