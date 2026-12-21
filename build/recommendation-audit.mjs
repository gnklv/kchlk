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
  const { emptyProfile, validProfile } = await load("profile/profile");
  const { starterOptions, starterMatch } = await load(
    "programs/starterPrograms",
  );
  const { starters } = await load("programs/starterCatalog");
  const { cycleSelection, cycleVariation, nextCycle, matchesDeload } =
    await load("programs/nextCycle");
  const { applyProgram } = await load("programs/domain/program");
  const { suggestDates, recoveryNotice } = await load(
    "programs/domain/autoSchedule",
  );
  const { shiftDate, localDate } = await load("programs/domain/calendar");
  const { blockStatus } = await load("programs/domain/trainingBlock");
  const { estimateDay } = await load("programs/firstWeek");
  const { mainMovement } = await load("programs/domain/variation");
  const { finish, emptyJournal, validJournal, repsOnly } =
    await load("training/log");
  const { needsStation } = await load("training/results");
  const { progress } = await load("training/progress");
  const { painFlags } = await load("training/painFlags");
  const { parseBackup } = await load("platform/storage/backup");
  const base = emptyProfile().training;
  const db = ["dumbbell"];
  // Named choices ensure coverage even for menus that never rank first.
  const profiles = [
    ["new", "foundation", 2, 4, { minutes: 45 }],
    ["balanced", "full", 3, 6, { level: "regular" }],
    ["glutes", "glutes", 3, 8, { level: "regular", priority: "glutes" }],
    [
      "strength",
      "bench",
      4,
      6,
      { level: "regular", priority: "chest", goal: "strength", minutes: 90 },
    ],
    ["return", "pair", 2, 4, { gear: db, level: "returning", minutes: 30 }],
    ["short", "express", 3, 4, { gear: db, level: "regular", minutes: 30 }],
    [
      "split",
      "split",
      4,
      8,
      { gear: db, level: "regular", priority: "arms", minutes: 45 },
    ],
    [
      "bar",
      "barbell",
      3,
      6,
      { gear: ["bar"], level: "regular", goal: "strength" },
    ],
    [
      "machines",
      "stations",
      2,
      4,
      { gear: ["machine"], goal: "maintenance", minutes: 45 },
    ],
    [
      "pull-low",
      null,
      2,
      4,
      {
        gear: ["dumbbell", "bodyweight", "pullUpBar"],
        capacity: { pronatedPullUp: 2, forearmPlank: 10 },
        priority: "back",
      },
    ],
    [
      "pull-ready",
      null,
      2,
      4,
      {
        gear: ["dumbbell", "bodyweight", "pullUpBar"],
        capacity: { pronatedPullUp: 10, forearmPlank: 10 },
        priority: "back",
      },
    ],
    [
      "assisted",
      "foundation",
      2,
      6,
      {
        gear: ["dumbbell", "bodyweight", "machine"],
        capacity: { pronatedPullUp: 0 },
        priority: "back",
      },
    ],
    ["tight", null, 3, 8, { minutes: 30, level: "regular", priority: "arms" }],
    ["limited", null, 3, 4, { gear: ["machine"], priority: "legs" }],
    ["floor", null, 2, 4, { gear: ["bodyweight"], capacity: { pushUp: 12 } }],
  ];
  const scenarios = [
    "steady",
    "progress",
    "strain",
    "alternating",
    "conflict",
    "disruption",
    "lateDrop",
  ];
  const start = "2025-01-06";
  const stamp = (date) => new Date(date + "T12:00:00").getTime();
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const weekdays = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };
  const broad = process.argv.includes("--population");
  const weeks = broad ? 26 : 24;
  const population = [];
  if (broad) {
    const { goals, levels, priorities, durations } =
      await load("profile/profile");
    const kits = [
      base.gear,
      db,
      ["machine"],
      ["bodyweight"],
      ["bar"],
      ["dumbbell", "bodyweight", "pullUpBar"],
    ];
    for (const [kit, gear] of kits.entries())
      for (const [g, goal] of goals.entries())
        for (const [l, level] of levels.entries())
          for (const days of [2, 3, 4])
            for (const [m, minutes] of durations.entries()) {
              const key = population.length;
              const priority =
                priorities[
                  (kit + g * 3 + l * 5 + days + m) % priorities.length
                ];
              const capacity = {
                pushUp: 12,
                pronatedPullUp: [0, 2, 10][(g + days + m) % 3],
                forearmPlank: 20,
              };
              population.push([
                "case-" + key,
                null,
                days,
                [4, 6, 8][(g + l + days + m + kit) % 3],
                { goal, level, priority, gear, minutes, capacity },
              ]);
            }
  }
  const selection = [],
    runs = [];
  function policy(review, variation, accept, renew) {
    const { active, cycle, baseline } = review;
    const rows = review.days.flatMap((d) => d.rows);
    const reductions = rows.filter((r) => r.reason === "reduce");
    const requested =
      accept && !baseline
        ? reductions.length
          ? reductions
          : rows.filter(
              (r) =>
                !r.reviewRest && ["raise", "rest", "addSet"].includes(r.reason),
            )
        : [];
    const requestedSwap =
      accept && !baseline && !reductions.length ? variation : undefined;
    const fit = cycleSelection(
      review,
      requested.map((r) => r.slot.slotId),
      requestedSwap,
    );
    const { ids, swap } = fit;
    const selected = requested.filter((r) => ids.includes(r.slot.slotId));
    const deferred = requested
      .filter((r) => fit.deferred.has(r.slot.slotId))
      .map((r) => r.reason);
    if (requestedSwap && !swap) deferred.push("swap");
    const restore = accept && !!baseline;
    if (!ids.length && !swap && !restore && !renew)
      return {
        command: { kind: "repeat", revisionId: active.revisionId },
        selected,
        deferred,
      };
    const input = restore
      ? { name: baseline.name, days: baseline.days }
      : fit.input;
    const deload = !!selected.length && !!reductions.length;
    if (deload) assert.ok(matchesDeload(review, input, ids));
    if (renew) input.blockWeeks = active.block.weeks;
    return {
      command: {
        kind: "advance",
        baseId: active.revisionId,
        cycle,
        input,
        ...(deload ? { deload: true } : {}),
      },
      selected,
      deferred,
      swap,
      restore,
    };
  }
  function replay(profile, name, plan, blockWeeks, scenario, accept) {
    const p = profile.training;
    let j = emptyJournal(),
      seq = 0;
    const run = (command, date) => {
      j = applyProgram(j, command, () => String(++seq), stamp(date));
      assert.ok(j, name + " " + scenario + " " + date + " " + command.kind);
    };
    const initial = plan.days.map(({ slots }) => ({ slots }));
    run(
      { kind: "save", input: { name: plan.id, days: initial, blockWeeks } },
      start,
    );
    const original = structuredClone(j.programs.versions[0]);
    const trace = [];
    const previousSwap = new Map();
    const increasedBlocks = new Set();
    const offsets = weekdays[p.days];
    for (let w = 1; w <= weeks; w++) {
      if (scenario === "disruption" && w >= 10 && w <= 13) continue;
      const monday = shiftDate(start, (w - 1) * 7);
      const active = j.programs.versions.at(-1);
      const pending = j.programs.occurrences.filter(
        (o) => o.status === "scheduled",
      );
      assert.equal(pending.length, p.days);
      const estimates = active.days.map((d) => estimateDay(d.slots));
      const options = {
        weekdays: offsets,
        nextWeek: false,
        replaceDates: false,
      };
      const preview = suggestDates(j.programs, j.sessions, monday, options);
      assert.equal(preview.length, p.days);
      // Dates are a forecast. Execute on fixed weekdays to keep paired exposures aligned.
      run(
        {
          kind: "autoSchedule",
          options,
          preview,
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        monday,
      );
      const event = {
        w,
        minutes: estimates.map((e) => e.minutes),
        attempts: sum(estimates.map((e) => e.attempts)),
        spill: preview.at(-1).date > shiftDate(monday, 6),
        deload: !!active.deload,
        offers: {},
        taken: [],
        overBudget: estimates.filter((e) => e.minutes > p.minutes).length,
        warnings: 0,
        lateWarnings: 0,
        compared: 0,
        mismatches: [],
        badContext: 0,
        liveProbes: 0,
        liveRecovery: 0,
        liveReadiness: 0,
      };
      const disrupted = scenario === "disruption";
      const hard =
        scenario === "strain" && [3, 4, 5, 11, 12, 19, 20].includes(w);
      const mixed = scenario === "conflict";
      const period = (w - 1) % blockWeeks;
      const alternating = scenario === "alternating" && period < 3;
      const low = hard || mixed || (alternating && period === 2);
      const strenuous = hard || mixed || (alternating && period === 0);
      for (const [day, o] of pending.entries()) {
        const date = shiftDate(monday, offsets[day]);
        if (disrupted && w === 6 && day === 0) {
          run({ kind: "skip", occurrenceId: o.id }, date);
          continue;
        }
        const notice = recoveryNotice(j.programs, j.sessions, date, o.id);
        if (notice) {
          event.warnings++;
          if (preview[day].date === date) event.lateWarnings++;
        }
        run({ kind: "start", occurrenceId: o.id }, date);
        j.readiness = low ? 2 : 4;
        for (const [i, e] of j.draft.entries()) {
          const slot = initial[day].slots[i];
          if (needsStation(e.id)) e.station = disrupted && w >= 17 ? "B" : "A";
          const live = progress(j, e.id, e, date);
          if (live?.action === "recovery") event.liveRecovery++;
          if (live?.action === "readiness") event.liveReadiness++;
          // Probe a low-readiness draft and an early return independently.
          // Both are read-only and leave the paired workloads unchanged.
          if (live?.action === "raise" || live?.action === "check") {
            const tired = progress({ ...j, readiness: 2 }, e.id, e, date);
            const early = progress(
              j,
              e.id,
              e,
              shiftDate(localDate(new Date(live.last.time)), 1),
            );
            assert.equal(tired.action, "readiness");
            assert.equal(early.action, "recovery");
            assert.equal(tired.baseline, undefined);
            assert.equal(early.baseline, undefined);
            event.liveProbes++;
          }
          if (low) assert.ok(!["raise", "check"].includes(live?.action));
          for (const [k, s] of e.sets.entries()) {
            s.done = true;
            if (!disrupted || w !== 8) s.pain = false;
            const ceiling = (scenario === "progress" || mixed) && w >= 19;
            const gain =
              scenario === "progress" || mixed || disrupted
                ? Math.min(3, Math.floor((w - 1) / 4))
                : 0;
            if (s.seconds !== undefined) {
              s.seconds = String(
                ceiling ? slot.max : Math.min(slot.max, slot.min + gain * 2),
              );
              continue;
            }
            const drop = scenario === "lateDrop" && w >= 4 && k > 0 && !s.side;
            s.weight = repsOnly(e.id) ? "" : "20";
            s.reps = String(
              drop
                ? slot.min - 1
                : ceiling
                  ? slot.max
                  : Math.min(slot.max, slot.min + gain),
            );
            s.rir =
              hard || drop || alternating
                ? 0
                : slot.targetRir + (scenario === "steady" ? 1 : 0);
          }
        }
        if (disrupted && w === 4 && day === 0) j.draft[0].sets[0].pain = true;
        if (disrupted && w === 18 && day === 0)
          j.draft.at(-1).sets.at(-1).done = false;
        assert.ok(finish(j, stamp(date)));
        j.sessions[0].exertion = strenuous ? 9 : 6;
      }
      // Both arms review and renew on the same calendar Mondays.
      const today = shiftDate(monday, 7);
      const review = nextCycle(j.programs, j.sessions, today, undefined, p);
      assert.ok(review);
      event.restTrades = 0;
      event.reviewRest = review.days.filter((d) =>
        d.rows.some((r) => r.reviewRest),
      ).length;
      if (scenario === "steady")
        assert.ok(event.attempts <= (trace[0]?.attempts ?? event.attempts) + 2);
      const variation = cycleVariation(
        review,
        p,
        j.programs,
        j.sessions,
        today,
        new Set(),
      );
      const rows = review.days.flatMap((d) => d.rows);
      const flags = painFlags(j.sessions);
      // History displays the latest slot per ID. Compare only when both surfaces
      // reference the same session and slot, and only actions shared by both.
      const seen = new Set();
      for (const { slot, current, reason } of [...rows].reverse()) {
        const id = slot.exerciseId;
        if (!current || seen.has(id)) continue;
        const info = progress(j, id, undefined, today);
        if (
          info?.last.sessionId !== current.sessionId ||
          info.slot?.slotId !== slot.slotId
        )
          continue;
        seen.add(id);
        event.compared++;
        const shared = ["raise", "rest", "check", "hold"];
        if (
          (shared.includes(reason) || shared.includes(info.action)) &&
          info.action !== reason
        )
          event.mismatches.push([id, reason, info.action]);
      }
      for (const { reason, slot, current, prior } of rows) {
        event.offers[reason] = (event.offers[reason] ?? 0) + 1;
        if (flags.has(slot.exerciseId))
          assert.ok(["pain", "skipped"].includes(reason));
        if (!["raise", "check", "addSet", "reduce", "rest"].includes(reason))
          continue;
        assert.ok(current && prior && !current.problem && !prior.problem);
        assert.ok(
          [current, prior].every((x) => x.sets.every((s) => s.pain === false)),
        );
        assert.equal(current.station, prior.station);
        if (
          ["raise", "check", "addSet"].includes(reason) &&
          prior.exertion >= 8 &&
          prior.readiness <= 2 &&
          current.exertion >= 8 &&
          current.readiness <= 2
        )
          event.badContext++;
      }
      assert.equal(event.badContext, 0, name + " " + scenario + " " + w);
      assert.deepEqual(event.mismatches, []);
      if (variation) {
        const key = variation.day + "/" + variation.index;
        const history = previousSwap.get(key) ?? [];
        if (history.length && active.block) {
          assert.notEqual(
            history[0].blockStart,
            active.block.start,
            name + " " + scenario + " week " + w,
          );
        }
        assert.ok(
          !history.some((change) => change.from === variation.to),
          name + " " + scenario + " week " + w + " " + key,
        );
        event.offerSwap = [variation.from, variation.to];
        assert.ok(!mainMovement(variation.from, variation.index));
        assert.ok(!flags.has(variation.to));
      }
      if (review.adjustment) event.block = review.adjustment.reason;
      if (review.deload.length) event.group = review.deload.length;
      if (event.offers.addSet) {
        assert.equal(event.offers.addSet, 1);
        assert.equal(p.level, "regular");
        assert.equal(p.goal, "muscle");
      }
      if (disrupted && w === 14)
        assert.ok(rows.every((r) => r.reason === "stale"));
      if (disrupted && w === 8)
        assert.ok(
          !rows.some((r) => ["raise", "check", "addSet"].includes(r.reason)),
        );
      if (disrupted && w === 17)
        assert.ok(
          rows
            .filter((r) => needsStation(r.slot.exerciseId))
            .every((r) => r.reason === "station"),
        );
      if (disrupted && w === 18)
        assert.ok(review.days[0].rows.every((r) => r.reason === "partial"));
      if (disrupted && w === 6)
        assert.ok(review.days[0].rows.every((r) => r.reason === "skipped"));
      if (w < weeks) {
        const { command, selected, swap, restore, deferred } = policy(
          review,
          variation,
          accept,
          blockStatus(active.block, today).finished,
        );
        event.deferred = deferred;
        event.restTrades = selected.filter((r) => r.restTrade).length;
        for (const day of review.days)
          assert.ok(day.rows.filter((r) => r.restTrade).length <= 1);
        if (selected.some((r) => r.reason === "addSet")) {
          assert.ok(!increasedBlocks.has(active.block.start));
          increasedBlocks.add(active.block.start);
        }
        event.taken = selected.map((r) => r.reason);
        if (swap) {
          event.swap = event.offerSwap;
          event.position = [swap.day, swap.index];
          const key = event.position.join("/");
          const history = previousSwap.get(key) ?? [];
          const last = history[0];
          if (last?.from === swap.to) event.reversalAfter = w - last.w;
          previousSwap.set(
            key,
            [{ from: swap.from, w, blockStart: today }, ...history].slice(0, 2),
          );
        }
        if (restore) event.restore = true;
        run(command, today);
        const next = j.programs.versions.at(-1);
        for (const [i, day] of next.days.entries()) {
          assert.ok(
            estimateDay(day.slots).minutes <=
              Math.max(p.minutes, event.minutes[i]),
            name + " " + scenario + " week " + w,
          );
        }
        for (const r of selected.filter((r) => r.restTrade)) {
          const applied = next.days
            .flatMap((d) => d.slots)
            .find((s) => s.slotId === r.slot.slotId);
          assert.ok(
            applied.sets >= 2 &&
              applied.sets === r.slot.sets - 1 &&
              applied.restSeconds > r.slot.restSeconds,
          );
        }
        if (swap)
          assert.notEqual(
            next.days[swap.day].slots[swap.index].slotId,
            active.days[swap.day].slots[swap.index].slotId,
          );
        if (restore) assert.deepEqual(next.days, review.baseline.days);
        if (!accept) assert.deepEqual(next.days, original.days);
      }
      trace.push(event);
    }
    assert.deepEqual(j.programs.versions[0], original);
    assert.ok(validJournal(j));
    const backup = {
      format: "kchlk",
      version: 1,
      createdAt: stamp(shiftDate(start, 7 * weeks)),
      theme: "system",
      locale: "ru",
      revision: 1,
      profileRevision: 1,
      profile,
      journal: j,
    };
    const restored = parseBackup(JSON.stringify(backup));
    assert.deepEqual(restored.journal, JSON.parse(JSON.stringify(j)));
    assert.equal(
      j.sessions.length,
      trace.length * p.days - (scenario === "disruption" ? 1 : 0),
    );
    assert.equal(
      trace.filter((t) => t.deload).length,
      trace.filter((t) => t.restore).length + Number(trace.at(-1).deload),
    );
    return {
      name,
      scenario,
      accept,
      sessions: j.sessions.length,
      revisions: j.programs.versions.length,
      trace,
    };
  }

  for (const [name, requested, days, blockWeeks, input] of broad
    ? population
    : profiles) {
    const profile = {
      ...emptyProfile(),
      sex: selection.length % 2 ? "male" : "female",
      training: { ...base, days, ...input },
    };
    assert.ok(validProfile(profile));
    const rank = (p) =>
      starterOptions({ ...p, edition: "auto" }, [], [], undefined, start);
    const menu = rank(profile.training);
    const cards = menu.filter((p) => !p.distance);
    const match = starterMatch(profile.training, menu, rank);
    const eligible = cards.filter(
      (c) => !c.blocked && c.minutes <= profile.training.minutes,
    );
    assert.equal(match?.kind === "exact", !!eligible.length);
    if (eligible.length) {
      assert.equal(cards[0], eligible[0]);
      assert.equal(
        eligible[0].conflicts,
        Math.min(...eligible.map((c) => c.conflicts)),
      );
    }
    if (match) {
      assert.ok(
        !match.plan.blocked &&
          match.plan.days.length === match.preferences.days,
      );
      assert.ok(
        match.plan.gear.every((g) => match.preferences.gear.includes(g)),
      );
      const changes =
        Number(match.plan.minutes > profile.training.minutes) +
        Number(match.plan.days.length !== days) +
        Number(!!match.gear);
      assert.equal(
        changes,
        match.kind === "exact" ? 0 : match.kind === "combined" ? 2 : 1,
      );
    }
    if (eligible.length) {
      const best = eligible[0];
      const peers = eligible.filter((c) => c.conflicts === best.conflicts);
      assert.ok(!peers.some((c) => c.emphasis && !best.emphasis));
      assert.ok(
        !peers.some(
          (c) =>
            c.emphasis === best.emphasis &&
            c.specificStrength &&
            !best.specificStrength,
        ),
      );
    }
    const first = cards.find((p) => !p.blocked);
    const plan = broad
      ? match?.kind === "exact"
        ? match.plan
        : undefined
      : requested
        ? cards.find((p) => p.id === requested)
        : first;
    const ok = plan && !plan.blocked;
    selection.push({
      name,
      requested,
      blockWeeks,
      profile,
      match: match?.kind ?? "none",
      alternative:
        match && match.kind !== "exact"
          ? {
              id: match.plan.id,
              days: match.plan.days.length,
              minutes: match.plan.minutes,
              gear: match.gear,
            }
          : undefined,
      eligible: eligible.length,
      focusMiss:
        eligible.some(
          (c) => c.emphasis && c.conflicts === eligible[0].conflicts,
        ) && !eligible[0].emphasis,
      first: first?.id,
      choice: ok ? plan.id : null,
      minutes: plan?.minutes,
      exercises: ok
        ? plan.days.map((day) => day.slots.map((s) => s.exerciseId))
        : [],
    });
    if (requested) assert.ok(ok, name);
    if (!ok) continue;
    if (name === "pull-low")
      assert.ok(!selection.at(-1).exercises.flat().includes("pronatedPullUp"));
    if (name === "pull-ready")
      assert.ok(selection.at(-1).exercises.flat().includes("pronatedPullUp"));
    if (name === "assisted")
      assert.ok(
        selection.at(-1).exercises.flat().includes("assistedNeutralPullUp"),
      );
    for (const scenario of broad
      ? [scenarios[(selection.length - 1) % scenarios.length]]
      : scenarios) {
      for (const accept of [false, true])
        runs.push(replay(profile, name, plan, blockWeeks, scenario, accept));
    }
  }
  if (!broad)
    assert.equal(
      new Set(selection.map((x) => x.choice).filter(Boolean)).size,
      starters.length,
    );
  const totals = (paths) => {
    const events = paths.flatMap((r) => r.trace);
    const count = (key) => sum(events.map((e) => Number(e[key] ?? 0)));
    const frequencies = (items) =>
      Object.fromEntries(
        [...new Set(items)]
          .sort()
          .map((k) => [k, items.filter((i) => i === k).length]),
      );
    return {
      runs: paths.length,
      sessions: sum(paths.map((r) => r.sessions)),
      reviews: events.length,
      attempts: count("attempts"),
      minutes: sum(events.flatMap((e) => e.minutes)),
      overBudget: count("overBudget"),
      warnings: count("warnings"),
      lateWarnings: count("lateWarnings"),
      spill: count("spill"),
      compared: count("compared"),
      mismatches: sum(events.map((e) => e.mismatches.length)),
      reasons: Object.fromEntries(
        [...new Set(events.flatMap((e) => Object.keys(e.offers)))]
          .sort()
          .map((reason) => [
            reason,
            sum(events.map((e) => e.offers[reason] ?? 0)),
          ]),
      ),
      reversalWeeks: frequencies(
        events.flatMap((e) => (e.reversalAfter ? [e.reversalAfter] : [])),
      ),
      restTrades: count("restTrades"),
      reviewRest: count("reviewRest"),
      deferred: frequencies(events.flatMap((e) => e.deferred ?? [])),
      changes: frequencies(events.flatMap((e) => e.taken)),
      block: frequencies(events.flatMap((e) => (e.block ? [e.block] : []))),
      deload: count("deload"),
      restores: count("restore"),
      swaps: events.filter((e) => e.swap).length,
      badContext: count("badContext"),
      liveProbes: count("liveProbes"),
      liveRecovery: count("liveRecovery"),
      liveReadiness: count("liveReadiness"),
    };
  };
  const summary = Object.fromEntries(
    scenarios.map((key) => {
      const paths = runs.filter((r) => r.scenario === key);
      return [
        key,
        {
          repeat: totals(paths.filter((r) => !r.accept)),
          accept: totals(paths.filter((r) => r.accept)),
        },
      ];
    }),
  );
  const covered = new Set([
    ...selection.flatMap((x) => x.exercises.flat()),
    ...runs.flatMap((r) => r.trace.flatMap((e) => (e.swap ? [e.swap[1]] : []))),
  ]);
  const pairs = runs
    .filter((r) => r.accept)
    .map((r) => {
      const control = runs.find(
        (x) => x.name === r.name && x.scenario === r.scenario && !x.accept,
      );
      assert.equal(control.sessions, r.sessions);
      assert.deepEqual(
        control.trace.map((t) => t.w),
        r.trace.map((t) => t.w),
      );
      const a = totals([r]),
        b = totals([control]);
      return {
        name: r.name,
        scenario: r.scenario,
        addedMinutes: a.minutes - b.minutes,
        addedAttempts: a.attempts - b.attempts,
        longest: Math.max(...r.trace.flatMap((e) => e.minutes)),
        overBudget: a.overBudget,
        changes: a.changes,
        swaps: a.swaps,
        reversalWeeks: a.reversalWeeks,
      };
    });
  const output = {
    weeks,
    ranking: Object.fromEntries(
      ["exact", "frequency", "gear", "time", "combined", "none"].map((k) => [
        k,
        selection.filter((s) => s.match === k).length,
      ]),
    ),
    distinctExercises: covered.size,
    totals: totals(runs),
    summary,
    selection,
    pairs,
  };
  console.log(
    JSON.stringify(
      process.argv.includes("--trace") ? { ...output, runs } : output,
      null,
      2,
    ),
  );
} finally {
  await server.close();
}
