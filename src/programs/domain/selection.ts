import { assessCapacity, capacityFits, holdMinimum } from "./capacity";
import { matchesObjective } from "./selectionPolicy";
import { verifiedCandidate } from "./catalogPolicy";
import { exerciseSeconds, timing } from "./timing";
import type { SetContributions } from "../../exercises/library/manifest";
import type { Request, Capability, Issue, Blocker, PlannedSlot } from "./model";
import type { SlotSpec, Template } from "./templates";
import { contributions, dayId } from "./volume";
import { families, policy, prescribe } from "./prescription";

export function issue(location: string, cause: Blocker): Issue {
  return { location, cause, ruleVersion: policy.version };
}
export type Option = {
  slot: PlannedSlot;
  unknown: Capability[];
  seconds: number;
  setsPerSide: number;
  mapping?: SetContributions;
};
export type Group = {
  day: number;
  index: number;
  spec: SlotSpec;
  options: Option[];
};

function candidates(
  request: Request,
  day: number,
  spec: SlotSpec,
  rest: number,
  hasNext: boolean,
) {
  const { objective, required } = spec;
  const location = dayId(day) + "." + objective;
  const options: Option[] = [];
  const rejected: Issue[] = [];
  let pending = false;
  for (const raw of request.catalog) {
    if (required && raw.id !== required) continue;
    const candidate = verifiedCandidate(raw, objective);
    if (!candidate) continue;
    const { id, requirements, approvedFor, playable, family } = candidate;
    if (
      family !== families[objective] ||
      (approvedFor && !approvedFor.includes(objective))
    )
      continue;
    if (!approvedFor && candidate.draftFor !== objective) {
      pending = true;
      continue;
    }
    const capacity = request.preferences.capacity;
    const min = holdMinimum(id, spec.range[0], capacity);
    const sets = matchesObjective(id, objective)
      ? prescribe(
          { ...spec, range: [min, spec.range[1]] },
          candidate,
          rest,
          hasNext,
        )
      : undefined;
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
    else if (
      !capacityFits(
        assessCapacity({ exerciseId: id, min, sets: spec.sets }, capacity),
      )
    )
      rejected.push(issue(location, { code: "capacity", exerciseId: id }));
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
          reason: required
            ? "required-lift"
            : request.comparableHistory?.includes(id)
              ? "comparable-history"
              : spec.preferred === id
                ? "template-preference"
                : "setup-fit",
        },
        unknown: requirements.filter(
          (key) => request.inventory[key] !== "available",
        ),
        seconds: exerciseSeconds(
          sets.length,
          rest,
          sets[0]!.target.unit === "seconds" ? spec.range[1] : 0,
          hasNext,
        ),
        setsPerSide: spec.sets,
        mapping: contributions(candidate.volume),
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

export function collectOptions(template: Template, request: Request) {
  const groups: Group[] = [];
  const blocked: Issue[] = [];
  const availableSeconds = request.preferences.minutes * 60;
  template.days.forEach((slots, day) => {
    let requiredSeconds: number = timing.preparation;
    slots.forEach((spec, index) => {
      const hasNext = index < slots.length - 1;
      const { options, rejected } = candidates(
        request,
        day,
        spec,
        template.rest,
        hasNext,
      );
      if (!options.length) blocked.push(...rejected);
      groups.push({ day, index, spec, options });
      // Even an unavailable slot needs at least its bilateral sets and rest.
      requiredSeconds += options.length
        ? Math.min(...options.map((o) => o.seconds))
        : exerciseSeconds(
            spec.sets,
            template.rest,
            spec.objective === "frontPlank" || spec.objective === "sidePlank"
              ? spec.range[1]
              : 0,
            hasNext,
          );
    });
    if (requiredSeconds > availableSeconds)
      blocked.push(
        issue(dayId(day), {
          code: "time-limit",
          availableSeconds,
          requiredSeconds,
        }),
      );
  });
  return { groups, blocked };
}
