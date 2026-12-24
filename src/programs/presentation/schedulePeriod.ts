import { blockStatus, type TrainingBlock } from "../domain/trainingBlock";

export function schedulePeriod(
  block: TrainingBlock | undefined,
  today: string,
) {
  if (!block) return;
  const { start, end, weeks, finished } = blockStatus(block, today);
  // A new cycle can retain the previous block for historical reports.
  if (finished) return;
  return {
    start,
    end,
    weeks,
    outside: (date: string) => date < start || date > end,
  };
}

export type SchedulePeriod = NonNullable<ReturnType<typeof schedulePeriod>>;
