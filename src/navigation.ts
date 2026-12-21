import { ref, onScopeDispose } from "vue";
import type { ExerciseId } from "./exercises/library";
import {
  exerciseViews,
  exerciseFromPath,
} from "./exercises/presentation/exerciseViews";
export type Page = "exercises" | "workout" | "history";
type Route = { page: Page; exercise?: ExerciseId };
const paths = {
  exercises: "/exercises",
  workout: "/workout",
  history: "/history",
};
// Subdirectory deployments keep the request on index.html on static hosts.
export function routePath(path: string, base = import.meta.env.BASE_URL) {
  return base === "/" ? path : base + (path === "/" ? "" : "#" + path);
}
export function readRoute(url: URL, base = import.meta.env.BASE_URL): Route {
  if (base !== "/" && url.pathname === base)
    url = new URL(
      url.hash.startsWith("#/") ? url.hash.slice(1) : "/",
      url.origin,
    );
  const path = url.pathname.replace(/\/$/, "") || "/";
  const page =
    path === "/" || path === paths.workout
      ? "workout"
      : path === paths.history
        ? "history"
        : "exercises";
  const exercise = exerciseFromPath(
    page === "exercises" ? path : "/" + (url.searchParams.get("view") ?? ""),
  );
  return { page, exercise };
}
export function useNavigation() {
  const route = ref(readRoute(new URL(location.href)));
  function sync() {
    route.value = readRoute(new URL(location.href));
  }
  window.addEventListener("popstate", sync);
  onScopeDispose(() => window.removeEventListener("popstate", sync));
  function go(page: Page) {
    if (page === route.value.page && !route.value.exercise) return;
    if (route.value.exercise)
      history.replaceState(null, "", routePath(paths[page]));
    else history.pushState(null, "", routePath(paths[page]));
    sync();
  }
  function open(id: ExerciseId) {
    const { page } = route.value;
    const path = exerciseViews[id].path;
    history.pushState(
      { detail: true },
      "",
      routePath(
        page === "exercises" ? path : paths[page] + "?view=" + path.slice(1),
      ),
    );
    sync();
  }
  function switchVariant(id: ExerciseId) {
    if (route.value.page !== "exercises" || !route.value.exercise) return;
    history.replaceState(history.state, "", routePath(exerciseViews[id].path));
    sync();
  }
  function back() {
    if (history.state?.detail) history.back();
    else go(route.value.page);
  }
  return { route, go, open, back, switchVariant };
}
