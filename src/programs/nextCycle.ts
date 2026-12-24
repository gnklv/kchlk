import { estimateDay } from "./firstWeek";
import {
  blockSignal,
  chooseAdjustment,
  volumeTrend,
  type BlockSignal,
} from "./blockAdaptation";
import type { TrainingPreferences } from "../profile/profile";
import {
  suggestVariation,
  variationHistory,
  variedSlot,
  type Variation,
} from "./domain/variation";
import { painFlags } from "../training/painFlags";
import { needsStation } from "../training/results";
import {
  blockStatus,
  blockLog,
  reducedSlots,
  unchangedPerformance,
} from "./domain/trainingBlock";
import {
  starterHistory,
  volumeEvidence,
  type VolumeEvidence,
} from "./domain/personalization";
import {
  guidanceBlock,
  nextMinimum,
  progressionStep,
  reassessDays,
} from "../training/progression";
import { localDate, shiftDate } from "./domain/calendar";
import type { ExerciseId } from "../exercises/library";
import type { Session } from "../training/log";
import {
  equalDose,
  mismatch,
  samples,
  type Sample,
} from "../training/exerciseHistory";
import type {
  ProgramState,
  ProgramSlot,
  Occurrence,
  ProgramInput,
} from "./domain/programState";

type Reason =
  | "addSet"
  | "reduce"
  | "hold"
  | "sameDay"
  | "stale"
  | "check"
  | "raise"
  | "rest"
  | "pain"
  | "feedback"
  | "missing"
  | "first"
  | "changed"
  | "unsupported"
  | "keep"
  | "partial"
  | "skipped"
  | "station";
type Review = {
  slot: ProgramSlot;
  reason: Reason;
  current?: Sample;
  prior?: Sample;
  evidence?: VolumeEvidence;
  plateau?: string[];
  signal?: BlockSignal;
  persistentDrop?: boolean;
  restTrade?: boolean;
  reviewRest?: boolean;
};

function assess(
  slot: ProgramSlot,
  day: Occurrence | undefined,
  previous: Occurrence | undefined,
  history: Sample[],
  today: string,
  flagged: boolean,
  completed: ReadonlySet<string>,
  log: ReturnType<typeof blockLog>,
  gymId?: string,
): Review {
  const current = history.find(
    (h) =>
      h.sessionId &&
      h.sessionId === day?.sessionId &&
      h.slot?.slotId === slot.slotId,
  );
  const prior = history.find(
    (h) =>
      h.sessionId &&
      h.sessionId === previous?.sessionId &&
      h.slot?.slotId === slot.slotId,
  );
  function reason(): Reason {
    if (day?.status === "skipped") return "skipped";
    if (flagged) return "pain";
    const blocked = current
      ? guidanceBlock(today, history, current, prior)
      : undefined;
    if (
      blocked === "pain" ||
      blocked === "priorPain" ||
      (!current && (prior?.pain || history[0]?.pain))
    )
      return "pain";
    if (day?.status === "partial") return "partial";
    if (!current || day?.status !== "completed") return "missing";
    if (!slot.min || !slot.max) return "unsupported";
    if (!prior || previous?.status !== "completed") return "first";
    if (blocked) return blocked;
    if (needsStation(slot.exerciseId) && current.gymId !== gymId)
      return "station";
    const diff = mismatch(current, prior);
    if (diff === "station") return "station";
    if (
      diff ||
      current.cycle !== day.cycle ||
      prior.cycle !== previous.cycle ||
      !equalDose(slot, current.slot) ||
      !current.knownBasis ||
      !prior.knownBasis ||
      current.slot?.load !== slot.load ||
      prior.slot?.load !== slot.load ||
      current.slot.sideBasis !== slot.sideBasis ||
      prior.slot.sideBasis !== slot.sideBasis
    )
      return "changed";
    return progressionStep(slot, current, prior);
  }
  const action = reason();
  // Other scheduled occurrences have their own targets. Keep unplanned
  // entries and invalid observations as barriers, and check pain globally.
  const track = history.filter(
    (h) =>
      !h.slot ||
      h.slot.slotId === slot.slotId ||
      !h.sessionId ||
      !completed.has(h.sessionId) ||
      h.pain ||
      h.problem ||
      !h.knownBasis,
  );

  const older = track[2];
  const persistentDrop =
    action === "rest" &&
    !!prior &&
    track[0] === current &&
    track[1] === prior &&
    !!older?.sessionId &&
    completed.has(older.sessionId) &&
    older.knownBasis &&
    !older.problem &&
    !older.pain &&
    older.slot?.exerciseId === slot.exerciseId &&
    older.slot.load === slot.load &&
    older.slot.sideBasis === slot.sideBasis &&
    localDate(new Date(older.time)) > shiftDate(today, -reassessDays) &&
    !guidanceBlock(today, history, prior, older) &&
    !mismatch(prior, older) &&
    progressionStep(slot, prior, older) === "rest";
  const evidence =
    action === "keep" && track[0] === current && track[1] === prior
      ? volumeEvidence(slot, current, prior, today)
      : undefined;
  return {
    slot,
    persistentDrop,
    signal:
      log && action === "keep" && track[0] === current && track[1] === prior
        ? blockSignal(slot, track, log, today)
        : undefined,
    plateau:
      action === "keep" &&
      !evidence &&
      track[0] === current &&
      track[1] === prior
        ? unchangedPerformance(slot, track, today)
        : undefined,
    reason: evidence ? "reduce" : action,
    current,
    prior,
    evidence,
  };
}

export function nextCycle(
  state: ProgramState,
  sessions: Session[],
  today = localDate(new Date()),
  gymId?: string,
  preferences?: TrainingPreferences,
) {
  const active = state.versions.at(-1);
  const cycle = state.occurrences.at(-1)?.cycle;
  if (
    !active ||
    !cycle ||
    state.occurrences.some(
      (o) => o.status === "running" || o.status === "scheduled",
    )
  )
    return;
  const revisions = new Set(
    state.versions
      .filter((v) => v.programId === active.programId)
      .map((v) => v.revisionId),
  );
  const completed = new Set(
    state.occurrences.flatMap((o) =>
      revisions.has(o.revisionId) && o.status === "completed" && o.sessionId
        ? [o.sessionId]
        : [],
    ),
  );
  const recent = state.occurrences.filter(
    (o) =>
      revisions.has(o.revisionId) &&
      o.status !== "superseded" &&
      o.cycle >= cycle - 1,
  );
  const flags = painFlags(sessions);
  const log = blockLog(state, sessions, today);
  const cache = new Map<ExerciseId, Sample[]>();
  const days = active.days.map((day) => {
    const find = (n: number) =>
      recent.find((o) => o.cycle === n && o.dayId === day.dayId);
    const now = find(cycle),
      before = find(cycle - 1);
    return {
      dayId: day.dayId,
      rows: day.slots.map((slot) => {
        const id = slot.exerciseId;
        const history =
          cache.get(id) ?? samples({ programs: state, sessions }, id);
        cache.set(id, history);
        return assess(
          slot,
          now,
          before,
          history,
          today,
          flags.has(id),
          completed,
          log,
          gymId,
        );
      }),
    };
  });
  const rows = days.flatMap((day) => day.rows);
  const reductions = rows.filter((r) => r.reason === "reduce");
  const deload =
    !active.deload &&
    rows.every((r) =>
      ["reduce", "hold", "raise", "keep", "rest", "check"].includes(r.reason),
    ) &&
    new Set(reductions.map((r) => r.slot.exerciseId)).size >= 2 &&
    new Set(reductions.map((r) => r.evidence?.[1]?.date)).size >= 2 &&
    new Set(reductions.map((r) => r.evidence?.[0]?.date)).size >= 2
      ? reductions.map((r) => r.slot.slotId)
      : [];
  const volume = volumeTrend(active, state.versions);
  const candidate = log && chooseAdjustment(active, days, log, preferences);
  const adjustment =
    candidate?.signal?.reason === "addSet" &&
    (volume.addedInBlock || volume.atLimit)
      ? undefined
      : candidate;
  if (
    preferences &&
    !active.deload &&
    !reductions.length &&
    !adjustment &&
    rows.every((r) => ["keep", "raise", "rest", "check"].includes(r.reason))
  ) {
    for (const [i, day] of days.entries()) {
      offerRestTrade(day.rows, preferences.minutes, volume.dayChange[i]!);
    }
  }
  if (adjustment?.signal) {
    adjustment.reason = adjustment.signal.reason;
    adjustment.plateau = undefined;
  }
  const baseline = active.deload
    ? state.versions.find((v) => v.revisionId === active.parentId)
    : undefined;
  return {
    active,
    minuteLimit: preferences?.minutes,
    volume,
    cycle,
    days,
    deload,
    baseline,
    blockResults: log?.totals,
    blockWeeks: log?.periods,
    adjustment: adjustment?.signal && {
      ...adjustment.signal,
      slot: adjustment.slot,
      day: days.findIndex((day) => day.rows.includes(adjustment)) + 1,
    },
  };
}

// One explicit trade per day. Prefer a later exercise and keep at least two sets.
function offerRestTrade(rows: Review[], limit: number, dayChange: number) {
  const constrained: Review[] = [];
  let available = dayChange >= 0;
  for (const row of [...rows].reverse()) {
    if (!row.persistentDrop) continue;
    const fits = (proposal: ProgramSlot) =>
      estimateDay(rows.map((r) => (r === row ? proposal : r.slot)))!.minutes <=
      limit;
    const longer = proposedSlot(row);
    if (fits(longer)) continue;
    constrained.push(row);
    if (
      available &&
      row.slot.sets >= 3 &&
      fits({ ...longer, sets: row.slot.sets - 1 })
    ) {
      row.restTrade = true;
      available = false;
    }
  }
  // Allow combining the trade with other rest changes. Without a fitting trade,
  // show a manual review instead of an impossible checkbox on every cycle.
  if (!rows.some((r) => r.restTrade))
    for (const row of constrained) row.reviewRest = true;
}

export function proposedSlot({
  slot,
  reason,
  restTrade,
  reviewRest,
  current,
  prior,
}: Review): ProgramSlot {
  if (reason === "addSet") return { ...slot, sets: slot.sets + 1 };
  if (reason === "reduce") return { ...slot, sets: slot.sets - 1 };
  if (reason === "raise" && current && prior)
    return { ...slot, min: nextMinimum(slot, current, prior) };
  if (reason === "rest" && !reviewRest)
    return {
      ...slot,
      sets: slot.sets - (restTrade ? 1 : 0),
      restSeconds: Math.min(180, slot.restSeconds + 30),
    };
  return { ...slot };
}

function requestedInput(
  review: NonNullable<ReturnType<typeof nextCycle>>,
  accepted: readonly string[],
  variation?: Variation,
): ProgramInput {
  return {
    name: review.active.name,
    days: review.days.map((day, i) => ({
      dayId: day.dayId,
      slots: day.rows.map((row, j) =>
        variation &&
        variation.day === i &&
        variation.index === j &&
        row.slot.exerciseId === variation.from
          ? variedSlot(row.slot, variation.to)
          : accepted.includes(row.slot.slotId)
            ? proposedSlot(row)
            : { ...row.slot },
      ),
    })),
  };
}

type CycleReview = NonNullable<ReturnType<typeof nextCycle>>;

// Keep the full request visible until the user explicitly accepts a smaller selection.
export function cycleSelection(
  review: CycleReview,
  accepted: readonly string[],
  variation?: Variation,
) {
  const preview = requestedInput(review, accepted, variation);
  const limit = review.minuteLimit;
  const deferred = new Set<string>();
  let swap = variation;
  const days = preview.days.map(({ slots }, i) => {
    const original = review.days[i]!.rows.map((row) => row.slot);
    const before = estimateDay(original)!.minutes;
    const after = estimateDay(slots)!.minutes;
    // A shorter profile limit must not block a reduction on a longer custom day.
    const ceiling = Math.max(before, limit ?? after);
    if (after <= ceiling) return { before, after, fitted: after };

    // Keep reductions and new minima. Try full rest increases in exercise order,
    // then extra volume and optional swaps. Never trim a prescribed interval.
    const candidates = review.days[i]!.rows.flatMap((row, index) => {
      const replacement =
        variation?.day === i &&
        variation.index === index &&
        variation.from === row.slot.exerciseId;
      if (
        !replacement &&
        (row.restTrade ||
          !accepted.includes(row.slot.slotId) ||
          !["rest", "addSet"].includes(row.reason))
      )
        return [];
      return [
        {
          index,
          replacement,
          priority: replacement ? 2 : row.reason === "rest" ? 0 : 1,
        },
      ];
    });
    const fitted = [...slots];
    for (const { index } of candidates) fitted[index] = original[index]!;
    for (const { index, replacement } of candidates.sort(
      (a, b) => a.priority - b.priority,
    )) {
      fitted[index] = slots[index]!;
      if (estimateDay(fitted)!.minutes <= ceiling) continue;
      fitted[index] = original[index]!;
      if (replacement) swap = undefined;
      else deferred.add(original[index]!.slotId);
    }
    return { before, after, fitted: estimateDay(fitted)!.minutes };
  });
  const ids = accepted.filter((id) => !deferred.has(id));
  const blocked = deferred.size > 0 || swap !== variation;
  return {
    preview,
    days,
    ids,
    swap,
    blocked,
    deferred,
    input: blocked ? requestedInput(review, ids, swap) : preview,
  };
}

export function cycleInput(
  review: CycleReview,
  accepted: readonly string[],
  variation?: Variation,
): ProgramInput {
  return cycleSelection(review, accepted, variation).input;
}

export function canTemporarilyReduce(
  review: NonNullable<ReturnType<typeof nextCycle>>,
  selected: readonly string[],
) {
  const eligible = new Set(
    review.days.flatMap((day) =>
      day.rows.filter((r) => r.reason === "reduce").map((r) => r.slot.slotId),
    ),
  );
  return (
    !review.active.deload &&
    selected.length > 0 &&
    selected.every((id) => eligible.has(id))
  );
}

export function matchesDeload(
  review: NonNullable<ReturnType<typeof nextCycle>>,
  input: ProgramInput,
  selected: readonly string[] = review.deload,
) {
  if (!canTemporarilyReduce(review, selected)) return false;
  const reduced = reducedSlots(review.active, input);
  return (
    !!reduced &&
    reduced.length === selected.length &&
    reduced.every((id) => selected.includes(id))
  );
}

export function cycleVariation(
  review: NonNullable<ReturnType<typeof nextCycle>>,
  preferences: TrainingPreferences,
  state: ProgramState,
  sessions: readonly Session[],
  today: string,
  favorites: Set<ExerciseId>,
) {
  const { active, days } = review;
  if (
    active.deload ||
    review.adjustment ||
    days.some((day) =>
      day.rows.some((row) => row.restTrade || row.reviewRest),
    ) ||
    review.deload.length ||
    days.some((day) =>
      day.rows.some((r) =>
        [
          "pain",
          "hold",
          "reduce",
          "partial",
          "skipped",
          "stale",
          "missing",
        ].includes(r.reason),
      ),
    )
  )
    return;
  if (active.block && !blockStatus(active.block, today).finished) return;
  const recent = starterHistory(sessions, state, today);
  return suggestVariation(
    active.days,
    {
      preferences,
      recent,
      today,
      favorites,
      previousVariants: variationHistory(active, state.versions, today),
    },
    (day, index) => {
      const row = days[day]!.rows[index]!;
      if (row.reason !== "keep") return;
      if (row.plateau) return "plateau";
      if (
        active.block &&
        review.blockResults?.completed &&
        row.current &&
        row.prior &&
        localDate(new Date(row.prior.time)) >= active.block.start &&
        localDate(new Date(row.current.time)) <=
          blockStatus(active.block, today).end
      )
        return "block";
    },
  );
}
