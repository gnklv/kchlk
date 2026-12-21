export const timing = {
  preparation: 480,
  transition: 120,
  attempt: 60,
} as const;

type Next = "set" | "exercise" | "finish";

// Moving to the next station can overlap rest. Only prescribed rest starts a timer.
export function intervalAfter(restSeconds: number, next: Next) {
  const timerSeconds = next === "finish" ? 0 : restSeconds;
  const estimatedSeconds =
    next === "exercise"
      ? Math.max(timing.transition, timerSeconds)
      : timerSeconds;
  return { timerSeconds, estimatedSeconds };
}

export function plannedTimer(
  rest: number,
  index: number,
  attempts: number,
  hasNext: boolean,
) {
  return intervalAfter(
    rest,
    index < attempts - 1 ? "set" : hasNext ? "exercise" : "finish",
  ).timerSeconds;
}

export function exerciseSeconds(
  attempts: number,
  restSeconds: number,
  holdSeconds: number,
  hasNext: boolean,
) {
  const effort = attempts * Math.max(timing.attempt, holdSeconds);
  const between =
    (attempts - 1) * intervalAfter(restSeconds, "set").estimatedSeconds;
  return (
    effort +
    between +
    intervalAfter(restSeconds, hasNext ? "exercise" : "finish").estimatedSeconds
  );
}
