import type { Capability, Issue, Preview, Request } from "./model";
import { templateFor } from "./templates";
import { policy } from "./prescription";
import { collectOptions, issue } from "./selection";
import { search } from "./search";
import { assembleWeek } from "./volume";

export function previewProgram(request: Request, nodeLimit = 10000): Preview {
  const template = templateFor(request.preferences);
  if (!template)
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
  const { groups, blocked } = collectOptions(template, ordered);
  const [first, ...others] = blocked;
  if (first) return { kind: "blocked", issues: [first, ...others] };

  const seconds = request.preferences.minutes * 60;
  const limit =
    Number.isSafeInteger(nodeLimit) && nodeLimit > 0 ? nodeLimit : 0;
  const budget = { remaining: limit };
  const confirmed = groups.map((group) => ({
    ...group,
    options: group.options.filter((o) => !o.unknown.length),
  }));
  // Never ask for an unconfirmed setup when a complete confirmed week fits.
  let selected = search(template, confirmed, seconds, budget, request.recent);
  if (
    !selected &&
    groups.some(
      (group, i) => group.options.length !== confirmed[i]!.options.length,
    )
  )
    selected = search(template, groups, seconds, budget, request.recent);
  if (selected === "limit")
    return {
      kind: "blocked",
      issues: [
        issue("week", {
          code: "search-limit",
          nodes: limit,
        }),
      ],
    };
  // All required slots are independently feasible. Only the weekly target can still fail.
  if (!selected)
    return {
      kind: "blocked",
      issues: [
        issue(
          "week",
          template.target
            ? {
                code: "weekly-volume",
                muscle: template.target.muscle,
                directByDay: [...template.target.directByDay],
              }
            : { code: "no-compatible-variant" },
        ),
      ],
    };
  const questions = new Map<Capability, Issue>();
  for (const { slot, unknown } of selected.flat())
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
  const [question, ...rest] = questions.values();
  if (question) return { kind: "needs-input", issues: [question, ...rest] };
  return {
    kind: "ready",
    week: assembleWeek(template, selected, policy.version),
    warnings: [],
  };
}
