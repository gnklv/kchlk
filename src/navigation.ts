import { ref, onScopeDispose } from "vue";
import type { ExerciseId } from "./exercises/domain/movements";
import {
  exerciseViews,
  exerciseFromPath,
} from "./exercises/presentation/exerciseViews";
export type Page = "exercises" | "workout" | "history";
type Route = { page: Page; exercise?: ExerciseId };
const paths = { exercises: "/", workout: "/workout", history: "/history" };
export function readRoute(url: URL): Route {
  const path = url.pathname.replace(/\/$/, "") || "/";
  const page =
    path === paths.workout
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
    if (route.value.exercise) history.replaceState(null, "", paths[page]);
    else history.pushState(null, "", paths[page]);
    sync();
  }
  function open(id: ExerciseId) {
    const { page } = route.value;
    const path = exerciseViews[id].path;
    history.pushState(
      { detail: true },
      "",
      page === "exercises" ? path : paths[page] + "?view=" + path.slice(1),
    );
    sync();
  }
  function back() {
    if (history.state?.detail) history.back();
    else go(route.value.page);
  }
  return { route, go, open, back };
}
