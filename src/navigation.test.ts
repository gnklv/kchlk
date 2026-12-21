import { expect, it } from "vitest";
import { readRoute, routePath } from "./navigation";
it("keeps static deployments on the project index including nested exercise views", () => {
  const base = "/kchlk/";
  for (const path of ["/", "/workout", "/history?view=bench", "/squat"]) {
    const root = new URL(path, "https://example.org");
    const deployed = new URL(routePath(path, base), root);
    expect(deployed.pathname).toBe(base);
    expect(readRoute(deployed, base)).toEqual(readRoute(root, "/"));
  }
});

it("lands on workout and keeps explicit catalog and workout URLs on static hosts", () => {
  for (const base of ["/", "/kchlk/"]) {
    for (const [path, page] of [
      ["/", "workout"],
      ["/workout", "workout"],
      ["/exercises", "exercises"],
      ["/history", "history"],
    ] as const) {
      expect(
        readRoute(new URL(routePath(path, base), "https://example.org"), base),
      ).toEqual({ page, exercise: undefined });
    }
  }
});
