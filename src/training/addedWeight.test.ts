import { expect, it } from "vitest";
import { weightLabel } from "../catalog/catalog";
import { manifests } from "../exercises/library";
import { parseBackup, type Backup } from "../platform/storage/backup";
import { locale } from "../preferences";
import { emptyProfile } from "../profile/profile";
import { loggedLoad } from "../programs/domain/recovery";
import { samples } from "./exerciseHistory";
import { emptyJournal, finish, newEntry, parseSet, validJournal } from "./log";
import { personalRecords } from "./personalRecords";
import { resultLabel } from "./resultLabel";
import { metrics, tracks } from "./trends";

for (const id of [
  "weightedPronatedPullUp",
  "weightedParallelBarDip",
] as const) {
  it("records only the extra load for " + id, () => {
    for (const weight of ["", "0", "0.0", "-5", "5kg"])
      expect(parseSet(id, { weight, reps: "6", done: true })).toBeNull();
    const journal = emptyJournal();
    const entry = newEntry(id, () => crypto.randomUUID());
    journal.draft.push(entry);
    Object.assign(entry.sets[0]!, {
      weight: "7,5",
      reps: "6",
      done: true,
      rir: 1,
    });
    const copy: Backup = {
      format: "kchlk",
      version: 1,
      createdAt: 10,
      revision: 2,
      profileRevision: 1,
      locale: "en",
      theme: "dark",
      profile: { ...emptyProfile(), weights: [{ at: 2, kg: 75 }] },
      journal,
    };
    const restored = parseBackup(JSON.stringify(copy));
    expect(finish(restored.journal, 12)).toBe(true);
    restored.journal.sessions[0]!.id = "session";
    const saved = parseBackup(JSON.stringify(restored)).journal;
    const session = saved.sessions[0]!;
    const record = session.entries[0]!;
    expect(record.basis).toBe("addedWeight/both/1");
    const set = record.sets[0]!;
    expect(set).toMatchObject({ weight: 7.5, reps: 6 });
    expect(set.assistanceKg).toBeUndefined();
    expect(
      personalRecords(saved.sessions).best.find((r) => r.metric === "weight")
        ?.value,
    ).toBe(7.5);
    expect(metrics(tracks(saved).exercise[0]!)).not.toContain("estimate");
    expect(
      loggedLoad(session).get(manifests[id].roles.primary[0]!)?.left,
    ).toMatchObject({ sets: 1, hard: 1 });
    expect(samples(saved, id)).toHaveLength(1);
    for (const other of [
      "pronatedPullUp",
      "assistedNeutralPullUp",
      "parallelBarDip",
      "assistedParallelBarDip",
    ] as const) {
      expect(samples(saved, other)).toHaveLength(0);
      expect(personalRecords(saved.sessions, other).best).toHaveLength(0);
    }
    const initial = locale.value;
    try {
      locale.value = "ru";
      expect(weightLabel(id)).toBe("Доп. вес, кг");
      expect(resultLabel(id, set)).toBe("+7,5 кг × 6");
      locale.value = "en";
      expect(weightLabel(id)).toBe("Added load, kg");
      expect(resultLabel(id, set)).toBe("+7.5 kg × 6");
    } finally {
      locale.value = initial;
    }
    record.sets = [{ setId: "s", weight: 0, reps: 6 }];
    expect(validJournal(saved)).toBe(false);
    record.sets = [{ setId: "s", assistanceKg: 7.5, reps: 6 }];
    expect(validJournal(saved)).toBe(false);
  });
}
