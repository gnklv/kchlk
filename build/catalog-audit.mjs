import { createServer } from "vite";

// A read-only export for review. Do not import this runner from the app.
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: "error",
});
try {
  const { catalogIds, manifests } = await server.ssrLoadModule(
    "/src/exercises/library/index.ts",
  );
  const { replacementDecision, reviewTargets, expanded, planningAllowed } =
    await server.ssrLoadModule("/src/programs/domain/catalogPolicy.ts");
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
    "Proposed slot for new target",
    "New target planning enabled",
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
        reviewTargets[to] ?? "",
        expanded(to) ? planningAllowed(to) : "",
      );
    }
  }
} finally {
  await server.close();
}
