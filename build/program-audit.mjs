import { createServer } from "vite";
import assert from "node:assert/strict";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: "error",
});
try {
  const load = (path) => server.ssrLoadModule("/src/" + path + ".ts");
  const { catalogIds, manifests } = await load("exercises/library/index");
  if (process.argv.includes("--replacements")) {
    await exportReplacements(load, catalogIds, manifests);
  } else {
    await auditPrograms(load, catalogIds, manifests);
  }
} finally {
  await server.close();
}

async function exportReplacements(load, catalogIds, manifests) {
  const { replacementDecision, draftRule } = await load(
    "programs/domain/catalogPolicy",
  );
  const write = (...values) =>
    console.log(
      values.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    );
  write(
    "From",
    "To",
    "Decision",
    "From family",
    "To family",
    "Shared primary",
    "Lost primary",
    "Added primary",
    "From side",
    "To side",
    "From load",
    "To load",
    "Required gear and supports",
    "Target review",
    "Draft objective",
  );
  for (const from of catalogIds) {
    const a = manifests[from];
    for (const to of catalogIds) {
      const b = manifests[to];
      const source = a.roles.primary,
        target = b.roles.primary;
      write(
        from,
        to,
        replacementDecision(from, to),
        a.family,
        b.family,
        source.filter((m) => target.includes(m)).join(" "),
        source.filter((m) => !target.includes(m)).join(" "),
        target.filter((m) => !source.includes(m)).join(" "),
        a.sideBasis ?? "both",
        b.sideBasis ?? "both",
        a.load,
        b.load,
        [...new Set([b.gear, ...b.supports])].join(" "),
        b.review,
        draftRule(to)?.objective ?? "",
      );
    }
  }
}

async function auditPrograms(load, catalogIds, manifests) {
  const { goals, levels, priorities, equipment, durations, emptyProfile } =
    await load("profile/profile");
  const { starterOptions, starterPreview } = await load(
    "programs/starterPrograms",
  );
  const { replacementPool } = await load("programs/domain/replacements");
  const { planningCatalog } = await load("programs/adapters/catalog");
  const { collectOptions } = await load("programs/domain/selection");
  const { templateFor } = await load("programs/domain/templates");
  const { previewTrainingProgram } = await load(
    "programs/previewTrainingProgram",
  );
  const { basis } = await load("training/results");
  const { validInput } = await load("programs/domain/program");
  const mode = { edition: "auto" };
  const defaults = { ...emptyProfile().training, ...mode, minutes: 90 };
  const inventories = {
    full: equipment,
    dumbbells: ["dumbbell"],
    bar: ["bar"],
    machines: ["machine"],
    stations: ["machine", "cable"],
    bodyweight: ["bodyweight"],
    noBench: equipment,
  };
  const report = Object.fromEntries(
    catalogIds.map((id) => [
      id,
      {
        swaps: replacementPool(id).length,
        variation: false,
        objective: false,
        weekly: false,
        base: 0,
        first: 0,
        top3: 0,
        extra: 0,
        history: false,
        historyTop3: false,
      },
    ]),
  );
  const catalog = planningCatalog();
  const inventory = Object.fromEntries(
    catalog.flatMap((c) => c.requirements).map((k) => [k, "available"]),
  );
  const weekly = [];
  for (const c of catalog) report[c.id].objective = !!c.draftFor;
  for (const [days, level, priority, goal] of [
    [2, "beginner", "balanced", "muscle"],
    [3, "regular", "glutes", "muscle"],
    [4, "regular", "chest", "strength"],
  ]) {
    const preferences = { ...defaults, days, level, priority, goal };
    const { groups } = collectOptions(templateFor(preferences), {
      preferences,
      catalog,
      inventory,
    });
    const ids = new Set(
      groups.flatMap((g) => g.options.map((o) => o.slot.exerciseId)),
    );
    for (const id of ids) report[id].weekly = true;
    const picked = new Set();
    for (const id of ids) {
      const result = previewTrainingProgram({
        preferences,
        inventory,
        comparableHistory: [id],
      });
      assert.equal(result.kind, "ready");
      if (
        result.week.days.some((d) => d.slots.some((s) => s.exerciseId === id))
      )
        picked.add(id);
    }
    weekly.push({ days, eligible: ids.size, picked: [...picked] });
  }
  const { weeklyLoad } = await load("programs/domain/weeklyLoad");
  const checks = {
    cards: 0,
    variationOffers: 0,
    withMultiple: 0,
    existingOverlap: 0,
    addedOverlap: 0,
    duplicatePicks: 0,
  };
  const matrix = {};
  const focus = {};
  const example = {};
  for (const [name, gear] of Object.entries(inventories)) {
    const unavailable =
      name === "noBench" ? ["flatBench", "inclineBench", "uprightBench"] : [];
    const stats = (matrix[name] = {});
    for (const goal of goals)
      for (const level of levels)
        for (const priority of priorities)
          for (const minutes of durations) {
            const p = { goal, level, priority, minutes, gear, ...mode };
            // Frequency only affects sorting between cards with different day counts.
            const cards = starterOptions({ ...p, days: 3 }, [], unavailable);
            assert.equal(cards.length, 9);
            for (const days of [2, 3, 4]) {
              const stat = (stats[days] ??= {
                profiles: 0,
                blocked: 0,
                over: 0,
                fit: 0,
              });
              stat.profiles++;
              const available = cards.filter(
                (c) => !c.blocked && c.days.length === days,
              );
              if (!available.length) {
                stat.blocked++;
                continue;
              }
              const fit = available.filter((c) => c.minutes <= minutes);
              if (!fit.length) {
                stat.over++;
                continue;
              }
              stat.fit++;
              for (const card of fit) {
                const chosen = card === fit[0];
                const base = starterPreview(card, []);
                const additions = Object.fromEntries(
                  card.days.map((day, i) => [
                    i,
                    day.extras.find((e) => e.suggested)?.slot.exerciseId,
                  ]),
                );
                const augmented = starterPreview(card, [], additions);
                assert.ok(validInput({ name: card.id, days: augmented }));
                checks.cards++;
                const picks = Object.values(additions).filter(Boolean);
                if (picks.length >= 2) checks.withMultiple++;
                if (picks.length !== new Set(picks).size)
                  checks.duplicatePicks++;
                const before = weeklyLoad(base);
                const after = weeklyLoad(augmented);
                if (before.conflicts.length) checks.existingOverlap++;
                if (
                  [...after.rows].some(([m, row]) =>
                    row.conflicts.some(
                      (i) => !before.rows.get(m)?.conflicts.includes(i),
                    ),
                  )
                )
                  checks.addedOverlap++;
                const sets = (schedule, muscle) =>
                  schedule.map((day) =>
                    day.slots.reduce(
                      (sum, s) =>
                        sum +
                        (manifests[s.exerciseId].roles.primary.includes(muscle)
                          ? s.sets
                          : 0),
                      0,
                    ),
                  );
                if (
                  name === "full" &&
                  goal === "strength" &&
                  level === "regular" &&
                  priority === "chest" &&
                  minutes === 60 &&
                  card.id === "bench"
                )
                  Object.assign(example, {
                    additions,
                    base: sets(base, "pectoralisMajor"),
                    augmented: sets(augmented, "pectoralisMajor"),
                  });
                if (chosen && name === "full") {
                  const f = (focus[priority] ??= {
                    cases: 0,
                    noTag: 0,
                    noPress: 0,
                    repeatedExtra: 0,
                    multiple: 0,
                    maxPrimarySets: 0,
                    maxWithExtras: 0,
                  });
                  f.cases++;
                  if (priority !== "balanced" && !card.matches) f.noTag++;
                  if (!card.coverage.press) f.noPress++;
                  const ids = Object.values(additions).filter(Boolean);
                  if (ids.length >= 2) f.multiple++;
                  if (new Set(ids).size < ids.length) f.repeatedExtra++;
                  for (const muscle of new Set(
                    augmented.flatMap((d) =>
                      d.slots.flatMap(
                        (s) => manifests[s.exerciseId].roles.primary,
                      ),
                    ),
                  )) {
                    f.maxPrimarySets = Math.max(
                      f.maxPrimarySets,
                      sets(base, muscle).reduce((a, b) => a + b),
                    );
                    f.maxWithExtras = Math.max(
                      f.maxWithExtras,
                      sets(augmented, muscle).reduce((a, b) => a + b),
                    );
                  }
                }
                for (const [i, day] of card.days.entries()) {
                  const used = day.slots.map((s) => s.exerciseId);
                  assert.equal(new Set(used).size, used.length);
                  assert.ok(augmented[i].minutes <= minutes);
                  function check(id) {
                    const m = manifests[id];
                    assert.ok(
                      gear.includes(m.gear) &&
                        !m.supports.some((k) => unavailable.includes(k)),
                      id,
                    );
                  }
                  for (const id of used) {
                    check(id);
                    report[id].base++;
                    if (chosen) report[id].first++;
                  }
                  for (const [rank, row] of day.extras.entries()) {
                    const id = row.slot.exerciseId;
                    check(id);
                    assert.ok(!used.includes(id) && row.minutes <= minutes);
                    report[id].extra++;
                    if (rank < 3 && row.suggested) report[id].top3++;
                  }
                }
              }
            }
          }
  }
  for (const id of catalogIds) {
    const m = manifests[id];
    const result =
      m.load === "duration"
        ? { seconds: 20 }
        : m.load === "assistance"
          ? { assistanceKg: 10, reps: 10 }
          : { weight: m.load === "bodyweight" ? 0 : 10, reps: 10 };
    const sessions = [1, 2].map((n) => ({
      id: String(n),
      finishedAt: new Date(2025, 0, n, 12).getTime(),
      entries: [
        {
          id,
          entryId: id + n,
          basis: basis(id),
          station: "A",
          sets: (m.sideBasis ? ["left", "right"] : [undefined]).map(
            (side, i) => ({ ...result, side, setId: id + n + i, pain: false }),
          ),
        },
      ],
    }));
    const cards = starterOptions(
      defaults,
      sessions,
      [],
      undefined,
      "2025-01-03",
    );
    for (const card of cards) {
      const v = card.variation;
      if (!v) continue;
      checks.variationOffers++;
      report[id].variation = true;
      assert.equal(v.from, id);
      assert.ok(!card.blocked && v.index > 0);
      const base = starterPreview(card, []);
      const varied = starterPreview(card, [], {}, true);
      assert.ok(validInput({ name: card.id, days: varied }));
      assert.ok(!base.some((d) => d.slots.some((s) => s.exerciseId === v.to)));
      assert.equal(base[v.day].slots[v.index].exerciseId, id);
      assert.deepEqual(
        [...m.roles.primary].sort(),
        [...manifests[v.to].roles.primary].sort(),
      );
      base[v.day].slots[v.index].exerciseId = v.to;
      assert.deepEqual(varied, base);
    }
    const days = cards.filter((c) => !c.blocked).flatMap((c) => c.days);
    if (id === "inclineDumbbellBenchPress")
      example.incline = cards
        .filter(
          (c) =>
            !c.blocked &&
            c.days.some((d) => d.slots.some((s) => s.exerciseId === id)),
        )
        .map((c) => c.id);
    report[id].history = days.some((day) =>
      day.slots.some((s) => s.exerciseId === id),
    );
    report[id].historyTop3 = days.some((day) =>
      day.extras
        .filter((e) => e.suggested)
        .slice(0, 3)
        .some((e) => e.slot.exerciseId === id),
    );
    sessions[1].entries[0].sets[0].pain = true;
    for (const card of starterOptions(
      defaults,
      sessions,
      [],
      undefined,
      "2025-01-03",
    ).filter((c) => !c.blocked))
      for (const day of card.days)
        assert.ok(
          !day.slots.some((s) => s.exerciseId === id) &&
            !day.extras.some((e) => e.slot.exerciseId === id),
          id,
        );
  }
  const cases = starterOptions(defaults, []);
  example.dumbbellTop = cases
    .find((p) => p.id === "pair")
    .days[0].extras.filter((e) => e.suggested)
    .slice(0, 3)
    .map((e) => e.slot.exerciseId);
  example.beginnerArms = starterOptions({ ...defaults, priority: "arms" }, [])
    .find((p) => p.id === "bench")
    .days[0].extras.find((e) => e.suggested)?.slot;
  assert.ok(checks.variationOffers > 0);
  assert.equal(checks.addedOverlap, 0);
  assert.equal(checks.duplicatePicks, 0);
  const counts = Object.fromEntries(
    Object.keys(report[catalogIds[0]]).map((key) => [
      key,
      catalogIds.filter((id) => report[id][key]).length,
    ]),
  );
  console.log(
    JSON.stringify(
      { counts, checks, matrix, focus, example, weekly, report },
      null,
      2,
    ),
  );
}
