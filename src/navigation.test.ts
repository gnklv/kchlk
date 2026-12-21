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
