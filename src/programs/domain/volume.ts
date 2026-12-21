import { policy } from "./prescription";
import type { SetContributions } from "../../exercises/library/manifest";
import type { Volume, Week } from "./model";
import type { Template } from "./templates";
import type { Option } from "./selection";

// Only accept a reviewed, unambiguous mapping. One set cannot be both direct and indirect for the same muscle.
export function contributions(mapping?: SetContributions) {
  if (!mapping) return;
  const all = [...mapping.direct, ...mapping.indirect];
  return all.length && new Set(all).size === all.length ? mapping : undefined;
}
function add(volume: Volume, mapping: SetContributions, sets: number) {
  for (const role of ["direct", "indirect"] as const) {
    for (const id of mapping[role]) {
      const counts = (volume[id] ??= { direct: 0, indirect: 0 });
      counts[role] += sets;
    }
  }
}
export function assembleWeek(
  template: Template,
  selection: Option[][],
  ruleVersion: string,
): Week {
  const volume: Volume = {};
  const unmeasuredSlots: string[] = [];
  const days = selection.map((selected, index) => {
    const daily: Volume = {};
    for (const { slot, mapping, setsPerSide } of selected) {
      if (!mapping) {
        unmeasuredSlots.push(slot.slotId);
        continue;
      }
      add(daily, mapping, setsPerSide);
      add(volume, mapping, setsPerSide);
    }
    return {
      dayId: dayId(index),
      volume: daily,
      slots: selected.map((o) => o.slot),
      estimatedSeconds:
        dayOverhead(selected.length) +
        selected.reduce((sum, o) => sum + o.seconds, 0),
    };
  });
  return {
    templateId: template.id,
    templateVersion: template.version,
    ruleVersion,
    days,
    volume,
    unmeasuredSlots,
  };
}

export function dayId(index: number) {
  return String.fromCharCode(65 + index);
}
export function dayOverhead(slots: number) {
  return policy.preparation + (slots - 1) * policy.transition;
}
