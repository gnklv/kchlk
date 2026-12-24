import { computed, ref, watch } from "vue";
import { localDate } from "../domain/calendar";
import { t } from "../../preferences";
import type {
  ProgramState,
  ProgramCommand,
  ProgramRevision,
  ProgramInput,
} from "../domain/program";

type ProgramScreen =
  | "plan"
  | "new"
  | "edit"
  | "versions"
  | "report"
  | "calendar"
  | "auto"
  | "next";

export function useProgramNavigation(
  props: { readonly state?: ProgramState; readonly disabled: boolean },
  dispatch: (command: ProgramCommand) => void,
  view: {
    open: () => void;
    close: () => void;
    focusScreen: (returnTo?: ProgramScreen) => void;
    backInCycle: () => boolean;
    confirm: (message: string) => boolean;
  },
) {
  const active = computed(() => props.state?.versions.at(-1));
  const schedule = computed(
    () =>
      props.state?.occurrences.filter((o) => o.status === "scheduled") ?? [],
  );
  const undated = computed(() => schedule.value.filter((o) => !o.plannedDate));
  const canSchedule = computed(
    () =>
      undated.value.length > 0 &&
      !props.state?.occurrences.some((o) => o.status === "running"),
  );
  const savedRevision = ref<string>();
  const justSaved = computed(
    () =>
      !!savedRevision.value && savedRevision.value === active.value?.revisionId,
  );
  const initial = ref<string>();
  function calendar(id?: string) {
    initial.value = id;
    navigate("calendar");
  }
  const screen = ref<ProgramScreen>("plan");
  const heading = computed(
    () =>
      ({
        next: t("Следующий цикл", "Next cycle"),
        auto: t("Автоплан", "Auto schedule"),
        calendar: t("Календарь цикла", "Cycle calendar"),
        report: t("План и факт за цикл", "Cycle results"),
        plan: t("Моя программа", "My program"),
        new: t("Новая программа", "New program"),
        edit: t("Изменить программу", "Edit program"),
        versions: t("Версии программ", "Program versions"),
      })[screen.value],
  );
  const openedRevision = ref<string>();
  const editing = computed(
    () => screen.value === "new" || screen.value === "edit",
  );
  const stale = computed(
    () => editing.value && active.value?.revisionId !== openedRevision.value,
  );
  const saving = ref(false);
  let autoOrigin: "plan" | "calendar" = "calendar";
  let fromHome = false;
  function navigate(to: ProgramScreen, returning = false) {
    const previous = screen.value;
    fromHome = false;
    if (to === "auto")
      autoOrigin = screen.value === "plan" ? "plan" : "calendar";
    savedRevision.value = undefined;
    openedRevision.value = active.value?.revisionId;
    screen.value = to;
    view.focusScreen(returning ? previous : undefined);
  }
  function showFromHome(
    to: "calendar" | "report" | "next" | "auto",
    id?: string,
  ) {
    initial.value = id;
    navigate(to);
    fromHome = to === "report" || to === "next";
    view.open();
  }
  function show() {
    navigate(active.value ? "plan" : "new");
    view.open();
  }
  function close() {
    if (screen.value === "next" && view.backInCycle()) return;
    if (
      editing.value &&
      !view.confirm(
        t("Закрыть без сохранения изменений?", "Discard unsaved changes?"),
      )
    )
      return;
    if (fromHome) return view.close();
    if (screen.value === "auto") return navigate(autoOrigin, true);
    if (active.value && screen.value !== "plan") navigate("plan", true);
    else view.close();
  }
  function save(input: ProgramInput) {
    if (!editing.value || stale.value || props.disabled) return;
    submit(input, screen.value === "edit" ? openedRevision.value : undefined);
  }
  function submit(input: ProgramInput, baseId?: string) {
    if (
      !baseId &&
      active.value &&
      !view.confirm(
        t(
          "Сделать новую программу активной? Она заменит будущие занятия текущей программы. История сохранится.",
          "Activate the new program? It will replace future workouts in the current program. History will be kept.",
        ),
      )
    )
      return;
    saving.value = true;
    dispatch({ kind: "save", input, baseId });
  }
  watch(
    () => active.value?.revisionId,
    () => {
      if (saving.value) {
        saving.value = false;
        navigate("plan");
        savedRevision.value = active.value?.revisionId;
      }
    },
  );
  watch(
    () => props.disabled,
    (disabled) => {
      if (!disabled) saving.value = false;
    },
  );
  watch(
    () => schedule.value.length,
    (count) => {
      if (screen.value === "next" && count) {
        navigate("plan");
        savedRevision.value = active.value?.revisionId;
      }
    },
  );
  function restore(version: ProgramRevision) {
    if (props.disabled) return;
    if (
      !view.confirm(
        t(
          "Сохранить эту версию как активную? Будущие занятия изменятся.",
          "Make this version active? This will change future workouts.",
        ),
      )
    )
      return;
    const same = active.value?.programId === version.programId;
    submit(
      {
        name: version.name,
        days: version.days.map((d) => ({
          dayId: same ? d.dayId : undefined,
          slots: d.slots.map((slot) => ({
            ...slot,
            slotId: same ? slot.slotId : undefined,
          })),
        })),
      },
      same ? active.value?.revisionId : undefined,
    );
  }
  const pendingStart = ref<{ id: string; date: string; today: string }>();
  function dismissStart() {
    pendingStart.value = undefined;
  }
  function canStart(id: string) {
    if (
      props.disabled ||
      props.state?.occurrences.some((o) => o.status === "running")
    )
      return;
    return schedule.value.find(
      (o) => o.id === id && o.revisionId === active.value?.revisionId,
    );
  }
  function start(occurrenceId: string) {
    dispatch({ kind: "start", occurrenceId });
    view.close();
  }
  function confirmStart() {
    const pending = pendingStart.value;
    dismissStart();
    if (
      !pending ||
      pending.today !== localDate(new Date()) ||
      canStart(pending.id)?.plannedDate?.date !== pending.date
    )
      return;
    start(pending.id);
  }
  function changeDay(kind: "skip" | "start" | "cancel", occurrenceId: string) {
    if (kind === "start") {
      const item = canStart(occurrenceId);
      if (!item || pendingStart.value) return;
      const date = item.plannedDate?.date;
      const today = localDate(new Date());
      if (date && date > today)
        pendingStart.value = { id: occurrenceId, date, today };
      else start(occurrenceId);
      return;
    }
    if (
      kind === "skip" &&
      !view.confirm(t("Пропустить эту тренировку?", "Skip this workout?"))
    )
      return;
    if (
      kind === "cancel" &&
      !view.confirm(
        t(
          "Прервать тренировку и удалить все введённые подходы?",
          "Abandon this workout and discard all entered sets?",
        ),
      )
    )
      return;
    dispatch({ kind, occurrenceId });
  }

  return {
    active,
    schedule,
    canSchedule,
    undated,
    justSaved,
    initial,
    screen,
    heading,
    editing,
    stale,
    calendar,
    navigate,
    showFromHome,
    show,
    close,
    save,
    restore,
    changeDay,
    pendingStart,
    dismissStart,
    confirmStart,
  };
}
