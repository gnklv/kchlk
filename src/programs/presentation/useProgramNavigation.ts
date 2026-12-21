import { computed, ref, watch } from "vue";
import { t } from "../../preferences";
import type {
  ProgramState,
  ProgramCommand,
  ProgramRevision,
  ProgramInput,
} from "../domain/program";

export function useProgramNavigation(
  props: { readonly state?: ProgramState; readonly disabled: boolean },
  dispatch: (command: ProgramCommand) => void,
  view: {
    open: () => void;
    close: () => void;
    scrollToTop: () => void;
    backInCycle: () => boolean;
    confirm: (message: string) => boolean;
  },
) {
  const active = computed(() => props.state?.versions.at(-1));
  const schedule = computed(
    () =>
      props.state?.occurrences.filter((o) => o.status === "scheduled") ?? [],
  );
  const initial = ref<string>();
  function calendar(id?: string) {
    initial.value = id;
    navigate("calendar");
  }
  const screen = ref<
    | "plan"
    | "new"
    | "edit"
    | "versions"
    | "report"
    | "calendar"
    | "auto"
    | "next"
  >("plan");
  const heading = computed(
    () =>
      ({
        next: t("Следующий цикл", "Next cycle"),
        auto: t("Автоплан", "Auto schedule"),
        calendar: t("Календарь цикла", "Cycle calendar"),
        report: t("План и факт за неделю", "Weekly results"),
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
  function navigate(to: typeof screen.value) {
    openedRevision.value = active.value?.revisionId;
    screen.value = to;
    view.scrollToTop();
  }
  function showFromHome(to: "calendar" | "report" | "next", id?: string) {
    initial.value = id;
    navigate(to);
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
    if (screen.value === "auto") return navigate("calendar");
    if (active.value && screen.value !== "plan") navigate("plan");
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
      if (screen.value === "next" && count) navigate("plan");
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
          slots: d.slots.map(
            ({
              slotId,
              exerciseId,
              sets,
              min,
              max,
              restSeconds,
              targetRir,
              credits,
            }) => ({
              credits,
              slotId: same ? slotId : undefined,
              exerciseId,
              sets,
              min,
              max,
              targetRir,
              restSeconds,
            }),
          ),
        })),
      },
      same ? active.value?.revisionId : undefined,
    );
  }
  function changeDay(kind: "skip" | "start" | "cancel", occurrenceId: string) {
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
    if (kind === "start") view.close();
  }

  return {
    active,
    schedule,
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
  };
}
