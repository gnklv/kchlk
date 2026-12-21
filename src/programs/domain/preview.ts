import type { PlanningObjective } from "../../exercises/library/manifest";
import { families, introduction, policy, prescribe } from "./introduction";
import type {
  Blocker,
  Capability,
  Issue,
  PlannedDay,
  PlannedSlot,
  Preview,
  Request,
} from "./model";

function issue(location: string, cause: Blocker): Issue {
  return { location, cause, ruleVersion: policy.version };
}

type Option = { slot: PlannedSlot; unknown: Capability[]; seconds: number };

function optionsFor(
  request: Request,
  dayId: string,
  objective: PlanningObjective,
) {
  const location = dayId + "." + objective;
  const options: Option[] = [];
  const rejected: Issue[] = [];
  let pending = false;
  for (const candidate of request.catalog) {
    const { id, requirements, approvedFor, playable, family } = candidate;
    if (
      family !== families[objective] ||
      (approvedFor && !approvedFor.includes(objective))
    )
      continue;
    // The family alone cannot establish a specific intent, such as a flat press.
    if (!approvedFor) {
      pending = true;
      continue;
    }
    const sets = prescribe(objective, candidate);
    const missing = requirements.filter(
      (key) => request.inventory[key] === "absent",
    );
    if (request.excluded?.includes(id))
      rejected.push(issue(location, { code: "excluded", exerciseId: id }));
    else if (!playable)
      rejected.push(issue(location, { code: "unplayable", exerciseId: id }));
    else if (!sets)
      rejected.push(
        issue(location, { code: "unsupported-log", exerciseId: id }),
      );
    else if (missing.length)
      rejected.push(
        issue(location, { code: "missing-setup", exerciseId: id, missing }),
      );
    else
      options.push({
        slot: {
          slotId: location,
          objective,
          exerciseId: id,
          revision: candidate.revision,
          load: candidate.load,
          sideBasis: candidate.sideBasis,
          sets,
          requirements: [...requirements],
          reason: request.comparableHistory?.includes(id)
            ? "comparable-history"
            : "setup-fit",
        },
        unknown: requirements.filter(
          (key) => request.inventory[key] !== "available",
        ),
        seconds: sets.reduce(
          (sum, set) => sum + policy.attempt + set.restAfterSeconds,
          0,
        ),
      });
  }
  if (!options.length && !rejected.length)
    rejected.push(
      issue(location, {
        code: pending ? "unreviewed" : "no-compatible-variant",
      }),
    );
  return { options, rejected };
}

function choose(options: Option[], previous: readonly Capability[]) {
  const changes = (o: Option) =>
    o.slot.requirements.filter((key) => !previous.includes(key)).length;
  // Stable sort preserves the initial exercise ID order for equal scores.
  return options.sort(
    (a, b) =>
      a.unknown.length - b.unknown.length ||
      Number(b.slot.reason === "comparable-history") -
        Number(a.slot.reason === "comparable-history") ||
      changes(a) - changes(b),
  )[0]!;
}

function planDay(
  request: Request,
  day: (typeof introduction.days)[number],
  blocked: Issue[],
  questions: Map<Capability, Issue>,
): PlannedDay | undefined {
  const groups = day.objectives.map((objective) =>
    optionsFor(request, day.id, objective),
  );
  const empty = groups.filter((group) => !group.options.length);
  for (const group of empty) blocked.push(...group.rejected);
  const availableSeconds = request.preferences.minutes * 60;
  const overhead = policy.preparation + policy.transition * (groups.length - 1);
  const minimum = (options: Option[]) =>
    Math.min(...options.map((o) => o.seconds));
  const confirmed = groups.map((group) =>
    group.options.filter((o) => !o.unknown.length),
  );
  const confirmedCost = confirmed.reduce(
    (sum, options) => sum + minimum(options),
    overhead,
  );
  // Checking complete confirmed days first avoids asking about a preferred but unnecessary station.
  const choices =
    confirmedCost <= availableSeconds
      ? confirmed
      : groups.map((g) => g.options);
  // Missing slots still require at least the bilateral attempt and rest allowance.
  const floor = policy.sets * policy.attempt + (policy.sets - 1) * policy.rest;
  const requiredSeconds = choices.reduce(
    (sum, options) => sum + (options.length ? minimum(options) : floor),
    overhead,
  );

  if (requiredSeconds > availableSeconds) {
    blocked.push(
      issue(day.id, { code: "time-limit", availableSeconds, requiredSeconds }),
    );
    return;
  }
  if (empty.length) return;
  // Costs are additive in A. Reserving the cheapest suffix guarantees feasibility without a search tree.
  let reserved = requiredSeconds - overhead;
  let estimatedSeconds = overhead;
  const slots: PlannedSlot[] = [];
  for (const options of choices) {
    reserved -= minimum(options);
    const fitting = options.filter(
      (option) =>
        estimatedSeconds + option.seconds + reserved <= availableSeconds,
    );
    const { slot, unknown, seconds } = choose(
      fitting,
      slots.at(-1)?.requirements ?? [],
    );
    slots.push(slot);
    estimatedSeconds += seconds;
    for (const capability of unknown)
      if (!questions.has(capability))
        questions.set(
          capability,
          issue(slot.slotId, {
            code: "confirm-capability",
            capability,
            exerciseId: slot.exerciseId,
          }),
        );
  }
  return { dayId: day.id, slots, estimatedSeconds };
}

export function previewProgram(request: Request): Preview {
  const { days, level, goal, priority, minutes } = request.preferences;
  if (
    days !== 2 ||
    level !== "beginner" ||
    goal !== "muscle" ||
    priority !== "balanced" ||
    !Number.isSafeInteger(minutes) ||
    minutes <= 0
  )
    return {
      kind: "blocked",
      issues: [issue("week", { code: "unsupported-schedule" })],
    };
  const ordered = {
    ...request,
    catalog: [...request.catalog].sort((a, b) =>
      a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
    ),
  };
  const blocked: Issue[] = [],
    questions = new Map<Capability, Issue>();
  const weekDays: PlannedDay[] = [];
  for (const day of introduction.days) {
    const planned = planDay(ordered, day, blocked, questions);
    if (planned) weekDays.push(planned);
  }
  const [firstBlock, ...others] = blocked;
  if (firstBlock) return { kind: "blocked", issues: [firstBlock, ...others] };
  const [first, ...rest] = questions.values();
  if (first) return { kind: "needs-input", issues: [first, ...rest] };
  return {
    kind: "ready",
    week: {
      templateId: introduction.id,
      templateVersion: introduction.version,
      ruleVersion: policy.version,
      days: weekDays,
    },
    warnings: [],
  };
}
