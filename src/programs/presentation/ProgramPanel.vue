<script setup lang="ts">
import type { TrainingPreferences } from "../../profile/profile";
import { computed, ref, nextTick, defineAsyncComponent, watch } from "vue";
import { schedulePeriod } from "./schedulePeriod";
import EarlyStart from "./EarlyStart.vue";
import { useToday } from "./useToday";
import { useProgramNavigation } from "./useProgramNavigation";
import { title } from "../../catalog/catalog";
import { isExerciseId } from "../../exercises/library";
import { t, locale } from "../../preferences";
import type { Entry, Session } from "../../training/log";
import type {
  ProgramInput,
  ProgramState,
  ProgramCommand,
} from "../domain/program";
import UiIcon from "../../ui/UiIcon.vue";
import UiButton from "../../ui/UiButton.vue";
import ExerciseThumb from "../../catalog/ExerciseThumb.vue";
import WorkoutHome from "./WorkoutHome.vue";
import AutoSchedule from "./AutoSchedule.vue";
import ProgramCalendar from "./ProgramCalendar.vue";
import { formatBlockDates, formatPlanDate } from "./formatPlanDate";
import WeekReport from "./WeekReport.vue";
import WeekOverview from "./WeekOverview.vue";
import { weekOverview } from "../weekOverview";
import { dose } from "./dose";
import NextCycle from "./NextCycle.vue";
import ProgramEditor from "./ProgramEditor.vue";

import { label } from "../../profile/labels";
const StarterPrograms = defineAsyncComponent(
  () => import("./StarterPrograms.vue"),
);
const starter = ref<ProgramInput>();
const props = defineProps<{
  woman: boolean;
  state?: ProgramState;
  draft: Entry[];
  preferences?: TrainingPreferences;
  sessions: Session[];
  disabled: boolean;
  temporary: boolean;
  storageError?: string;
}>();
const emit = defineEmits<{ command: [command: ProgramCommand] }>();
const today = useToday();
const savedSchedule = ref(false);
function scheduleSaved(id: string) {
  openCalendar(id);
  savedSchedule.value = true;
}
const launcher = ref<HTMLButtonElement>();
const panelHeading = ref<HTMLHeadingElement>();
let calendarDay: string | undefined;
const drawer = ref<HTMLDialogElement>();
const nextView = ref<InstanceType<typeof NextCycle>>();
function jump(index: number) {
  const heading =
    drawer.value?.querySelectorAll<HTMLElement>("[data-plan-day]")[index];
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}
const {
  active,
  schedule,
  canSchedule,
  undated,
  justSaved,
  initial,
  screen,
  heading: screenHeading,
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
} = useProgramNavigation(props, (command) => emit("command", command), {
  open: () => drawer.value?.showModal(),
  close: () => drawer.value?.close(),
  focusScreen: (returnTo) => {
    nextTick(() => {
      const panel = drawer.value;
      if (!panel?.open) return;
      // A subview replaces its opener. Resolve the new button only after rendering.
      const target =
        returnTo &&
        Array.from(
          panel.querySelectorAll<HTMLButtonElement>(
            "[data-destination]:enabled",
          ),
        ).find(
          (button) =>
            button.dataset.destination === returnTo &&
            (returnTo !== "calendar" || button.dataset.day === calendarDay),
        );
      if (target) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center" });
      } else focusHeading();
    });
  },
  backInCycle: () => nextView.value?.back() ?? false,
  confirm: (message) => confirm(message),
});
function focusHeading() {
  drawer.value?.scrollTo(0, 0);
  panelHeading.value?.focus({ preventScroll: true });
}
const home = ref<InstanceType<typeof WorkoutHome>>();
let revealResults = false;
watch(
  () => schedule.value.length,
  (count, previous) => {
    if (drawer.value?.open)
      revealResults =
        previous > 0 &&
        count === 0 &&
        !props.state?.occurrences.some((o) => o.status === "running");
  },
);
function closeDrawer() {
  calendarDay = undefined;
  navigate("plan");
  if (revealResults) {
    revealResults = false;
    if (home.value?.focusResults()) return;
  }
  // Native dialog restoration wins when the original opener still exists.
  const focused = document.activeElement;
  if (focused === document.body || drawer.value?.contains(focused))
    launcher.value?.focus();
}
function openCalendar(id?: string, dayId?: string) {
  calendarDay = dayId;
  calendar(id);
}
function escapePanel(event: KeyboardEvent) {
  // Handle a single navigation step even on consecutive Escape presses.
  // A nested modal, picker or IME must be able to consume its own Escape.
  if (
    event.defaultPrevented ||
    event.isComposing ||
    !(event.target instanceof Element) ||
    event.target.closest("dialog") !== drawer.value
  )
    return;
  event.preventDefault();
  if (!event.repeat) close();
}
watch(screen, () => {
  if (screen.value !== "calendar") savedSchedule.value = false;
});
const period = computed(() => schedulePeriod(active.value?.block, today.value));
const outsideCount = computed(
  () =>
    schedule.value.filter(
      (day) => day.plannedDate && period.value?.outside(day.plannedDate.date),
    ).length,
);
const expired = computed(() => !!active.value?.block && !period.value);
const nextLabel = computed(() =>
  expired.value
    ? t("Следующий блок", "Next block")
    : t("Следующий цикл", "Next cycle"),
);
const heading = computed(() =>
  screen.value !== "next"
    ? screenHeading.value
    : nextView.value?.editing
      ? t("Изменить план", "Edit plan")
      : nextLabel.value,
);
watch([today, () => props.state, () => props.draft.length], () => {
  if (pendingStart.value) dismissStart();
});
function useStarter(input: ProgramInput) {
  if (props.disabled || active.value || props.draft.length) return;
  starter.value = input;
  show();
}
watch(screen, (value) => {
  if (value !== "new") starter.value = undefined;
});
const overview = computed(() =>
  weekOverview(active.value?.days ?? [], props.preferences?.minutes),
);
const running = computed(() =>
  props.state?.occurrences.find((o) => o.status === "running"),
);
const runningLabel = computed(() => {
  const run = running.value;
  const rev = props.state?.versions.find(
    (v) => v.revisionId === run?.revisionId,
  );
  if (!run || !rev) return;
  return [
    rev.name,
    t("День ", "Day ") + (1 + rev.days.findIndex((d) => d.dayId === run.dayId)),
    t("Версия ", "Version ") + rev.version,
  ].join(" · ");
});
const status = computed(() => ({
  running: t("В процессе", "In progress"),
  completed: t("Выполнено", "Completed"),
  skipped: t("Пропущено", "Skipped"),
  partial: t("Выполнено частично", "Partially completed"),
  superseded: t("Заменено", "Superseded"),
}));
const planned = computed(
  () =>
    active.value?.days.map((day, index) => ({
      ...day,
      index,
      occurrence: props.state?.occurrences
        .slice()
        .reverse()
        .find((o) => o.dayId === day.dayId && o.status !== "superseded"),
    })) ?? [],
);
</script>
<template>
  <div v-if="!temporary" class="program">
    <WorkoutHome
      ref="home"
      v-if="state && active && !draft.length && !running"
      :state
      :sessions
      :woman
      :disabled
      :can-schedule="canSchedule"
      @auto="showFromHome('auto')"
      @calendar="showFromHome('calendar', $event)"
      @next-cycle="showFromHome('next')"
      @report="showFromHome('report')"
      @start="changeDay('start', $event)"
    />
    <template v-if="!active && !draft.length">
      <StarterPrograms
        :draft
        :state
        :preferences
        :sessions
        :disabled
        @apply="useStarter"
        v-slot="{ open }"
      >
        <button
          type="button"
          class="plain launcher create"
          aria-haspopup="dialog"
          :disabled
          @click="open"
        >
          <span>
            <small v-if="preferences"
              >{{ label(preferences.goal) }}<br />{{ preferences.days }} ×
              {{ preferences.minutes }} {{ t("мин", "min") }}</small
            >
            <small v-else>{{
              t(
                "По цели, опыту и инвентарю",
                "By goal, experience and equipment",
              )
            }}</small>
            <strong>{{ t("Подобрать программу", "Find a program") }}</strong>
            <span class="round acid"><UiIcon name="right" /></span>
          </span>
          <ExerciseThumb
            :id="
              preferences && !preferences.gear.includes('bar')
                ? 'pushUp'
                : 'barbellSquat'
            "
            :woman
          />
        </button>
      </StarterPrograms>
      <UiButton
        variant="ghost"
        icon="plus"
        :disabled
        aria-haspopup="dialog"
        @click="show"
        >{{ t("Собрать вручную", "Build manually") }}</UiButton
      >
    </template>
    <button
      v-else
      ref="launcher"
      type="button"
      class="plain launcher"
      aria-haspopup="dialog"
      :disabled
      @click="show"
    >
      <span class="round acid"
        ><UiIcon :name="active ? 'list' : 'plus'"
      /></span>
      <span
        >{{
          active
            ? t("Моя программа", "My program")
            : t("Создать программу", "Create program")
        }}
        <small v-if="runningLabel"
          >{{ t("В процессе", "In progress") }} · {{ runningLabel }}</small
        >
        <small v-else-if="active"
          >{{ active.name }} · {{ t("Осталось", "Remaining") }}
          {{ schedule.length }}</small
        ></span
      >
      <UiIcon name="right" />
    </button>
    <dialog
      ref="drawer"
      class="drawer"
      :aria-label="heading"
      @keydown.esc="escapePanel"
      @cancel.self.prevent="close"
      @close="closeDrawer"
    >
      <header class="row">
        <h2 ref="panelHeading" tabindex="-1">{{ heading }}</h2>
        <button
          type="button"
          class="round"
          :aria-label="
            screen !== 'plan' && active
              ? t('Назад', 'Back')
              : t('Закрыть', 'Close')
          "
          @click="close"
        >
          <UiIcon :name="screen !== 'plan' && active ? 'back' : 'close'" />
        </button>
      </header>
      <p role="alert" v-if="storageError">{{ storageError }}</p>
      <b
        v-if="savedSchedule && screen === 'calendar'"
        role="status"
        class="saved"
        ><UiIcon name="check" />{{
          t("Расписание сохранено", "Schedule saved")
        }}</b
      >
      <div
        v-if="
          active &&
          (screen === 'plan' || screen === 'auto' || screen === 'calendar')
        "
        class="context"
      >
        <b v-if="justSaved" role="status" class="saved">
          <UiIcon name="check" />{{ t("Программа сохранена", "Program saved") }}
        </b>
        <strong v-if="screen === 'plan'">{{ active.name }}</strong>
        <div class="period" v-if="period">
          <b
            >{{ t("Блок", "Block") }} · {{ period.weeks }}
            {{ t("нед.", "wk") }}</b
          >
          <span>{{ formatBlockDates(period.start, period.end) }}</span>
        </div>
        <b v-else>{{ t("Без активного блока", "No active block") }}</b>
        <small v-if="screen === 'plan'"
          >{{ t("Версия", "Version") }} {{ active.version }} ·
          {{ t("Цикл", "Cycle") }} {{ state?.occurrences.at(-1)?.cycle }}</small
        >
        <span v-if="schedule.length" class="dates" role="status">
          {{
            undated.length
              ? t("Без даты", "Unscheduled")
              : t("Даты назначены", "Scheduled")
          }}
          · {{ undated.length || schedule.length }} / {{ schedule.length }}
          <small v-if="outsideCount"
            >{{ t("Вне дат блока", "Outside block dates") }} ·
            {{ outsideCount }}</small
          >
        </span>
      </div>
      <ProgramEditor
        :state
        :preferences
        :sessions
        v-if="editing"
        :initial="starter"
        :draft
        :base="screen === 'edit' ? active : undefined"
        :disabled="disabled || stale"
        @save="save"
      />
      <p v-if="stale" role="alert">
        {{
          t(
            "Программа изменилась. Открой её заново.",
            "The program changed. Reopen it to edit.",
          )
        }}
      </p>
      <NextCycle
        v-else-if="screen === 'next' && state"
        ref="nextView"
        @focus-heading="focusHeading"
        :state
        :sessions
        :preferences
        :disabled="disabled || !!draft.length"
        @command="emit('command', $event)"
      />
      <AutoSchedule
        v-else-if="screen === 'auto' && state"
        :state
        :sessions
        :disabled
        @command="emit('command', $event)"
        :period
        @saved="scheduleSaved"
      />
      <ProgramCalendar
        :period
        @auto="navigate('auto')"
        v-else-if="screen === 'calendar' && state"
        :initial
        :state
        :sessions
        :disabled
        @command="
          savedSchedule = false;
          emit('command', $event);
        "
      />
      <WeekReport v-else-if="screen === 'report' && state" :state :sessions />
      <div v-else-if="active && screen === 'versions'" class="stack">
        <details
          v-for="v in [...(state?.versions ?? [])].reverse()"
          :key="v.revisionId"
        >
          <summary>
            {{ v.name }} · {{ t("Версия", "Version") }} {{ v.version }}
            <small>{{
              new Date(v.createdAt).toLocaleString(locale, {
                dateStyle: "medium",
                timeStyle: "short",
              })
            }}</small>
          </summary>
          <section v-for="(d, i) in v.days" :key="d.dayId">
            <b>{{ t("День", "Day") }} {{ i + 1 }}</b>
            <p v-for="s in d.slots" :key="s.slotId">
              {{
                isExerciseId(s.exerciseId) ? title(s.exerciseId) : s.exerciseId
              }}<small>{{ dose(s) }}</small>
            </p>
          </section>
          <UiButton
            v-if="active.revisionId !== v.revisionId"
            variant="secondary"
            icon="reset"
            :disabled
            @click="restore(v)"
            >{{ t("Восстановить", "Restore") }}</UiButton
          >
        </details>
      </div>
      <div v-else-if="active && screen === 'plan'" class="stack">
        <section v-if="running" class="running">
          <b>{{ runningLabel }}</b>
          <div class="wrap">
            <UiButton icon="play" @click="drawer?.close()">{{
              t("Продолжить", "Resume")
            }}</UiButton>
            <UiButton
              variant="ghost"
              :disabled
              @click="changeDay('cancel', running.id)"
              >{{ t("Прервать", "Abandon") }}</UiButton
            >
          </div>
        </section>
        <p v-if="draft.length && !running">
          {{
            t(
              "Заверши текущую тренировку, чтобы начать день программы.",
              "Finish your current workout before starting a program day.",
            )
          }}
        </p>
        <div v-if="canSchedule" class="setup stack">
          <div>
            <b>{{ t("Выбери дни тренировок", "Choose training days") }}</b>
            <small>{{
              t(
                "Автоплан предложит даты на один цикл с учётом отдыха. Проверь их перед применением.",
                "Preview dates for one cycle with rest between workouts before applying them.",
              )
            }}</small>
          </div>
          <UiButton
            icon="calendar"
            :disabled
            data-destination="auto"
            @click="navigate('auto')"
            >{{ t("Распределить по дням", "Schedule workouts") }}</UiButton
          >
          <UiButton
            variant="ghost"
            :disabled
            data-destination="calendar"
            @click="openCalendar(undated[0]?.id)"
            >{{ t("Выбрать даты вручную", "Choose dates manually") }}</UiButton
          >
        </div>
        <button
          v-else
          type="button"
          class="plain results"
          data-destination="calendar"
          @click="openCalendar()"
        >
          <UiIcon name="calendar" />{{ t("Календарь цикла", "Cycle calendar")
          }}<UiIcon name="right" />
        </button>
        <button
          class="plain results"
          type="button"
          data-destination="report"
          @click="navigate('report')"
        >
          <UiIcon name="history" />{{ t("План и факт за цикл", "Cycle results")
          }}<UiIcon name="right" />
        </button>
        <UiButton
          v-if="!schedule.length && !running && !draft.length"
          :disabled
          icon="list"
          data-destination="next"
          @click="navigate('next')"
          >{{ nextLabel }}</UiButton
        >
        <WeekOverview
          v-if="planned.length"
          :week="overview"
          :limit="preferences?.minutes"
          @jump="jump"
        />
        <section v-for="d in planned" :key="d.dayId">
          <h3 data-plan-day tabindex="-1">
            {{ t("День", "Day") }} {{ d.index + 1 }}
          </h3>
          <button
            v-if="d.occurrence?.status === 'scheduled'"
            type="button"
            class="plain schedule-date"
            data-destination="calendar"
            :data-day="d.dayId"
            @click="openCalendar(d.occurrence.id, d.dayId)"
          >
            <UiIcon name="calendar" />{{
              d.occurrence.plannedDate
                ? formatPlanDate(d.occurrence.plannedDate.date, {
                    day: "numeric",
                    month: "long",
                    weekday: "short",
                  })
                : t("Назначить дату", "Set date")
            }}
          </button>
          <p v-for="s in d.slots" :key="s.slotId">
            {{ isExerciseId(s.exerciseId) ? title(s.exerciseId) : s.exerciseId
            }}<small>{{ dose(s) }}</small>
          </p>
          <div v-if="d.occurrence?.status === 'scheduled'" class="wrap">
            <UiButton
              :disabled="disabled || !!draft.length || !!running"
              icon="play"
              @click="changeDay('start', d.occurrence.id)"
              :aria-haspopup="
                d.occurrence.plannedDate &&
                d.occurrence.plannedDate.date > today
                  ? 'dialog'
                  : undefined
              "
              >{{
                d.occurrence.plannedDate &&
                d.occurrence.plannedDate.date > today
                  ? t("Начать досрочно", "Start early")
                  : t("Начать", "Start")
              }}</UiButton
            >
            <UiButton
              variant="ghost"
              :disabled
              @click="changeDay('skip', d.occurrence.id)"
              >{{ t("Пропустить", "Skip") }}</UiButton
            >
          </div>
          <small class="outcome" v-else-if="d.occurrence">{{
            status[d.occurrence.status]
          }}</small>
        </section>
        <UiButton
          v-if="!schedule.length && !running && !expired"
          :disabled
          icon="reset"
          @click="
            emit('command', { kind: 'repeat', revisionId: active.revisionId })
          "
          >{{ t("Повторить цикл", "Repeat cycle") }}</UiButton
        >
        <UiButton
          variant="secondary"
          :disabled
          data-destination="edit"
          @click="navigate('edit')"
          >{{ t("Изменить программу", "Edit program") }}</UiButton
        >
        <div class="wrap">
          <UiButton
            variant="ghost"
            icon="history"
            data-destination="versions"
            @click="navigate('versions')"
            >{{ t("Версии", "Versions") }}</UiButton
          >
          <UiButton
            variant="ghost"
            icon="plus"
            :disabled
            data-destination="new"
            @click="navigate('new')"
            >{{ t("Новая программа", "New program") }}</UiButton
          >
        </div>
      </div>
    </dialog>
    <EarlyStart
      v-if="pendingStart && state"
      :state
      :sessions
      :id="pendingStart.id"
      :today="pendingStart.today"
      :disabled="disabled || !!draft.length"
      @cancel="dismissStart"
      @start="confirmStart"
    />
  </div>
</template>
<style scoped>
.schedule-date {
  min-height: 44px;
  gap: 6px;
  font: var(--type-label);
}
.results {
  width: 100%;
  border: 1px solid var(--border);
  padding: 10px 12px;
  border-radius: var(--radius);
  font: var(--type-label);
  text-align: left;
  min-height: 48px;
}
.results svg:last-child {
  margin-left: auto;
}
[data-plan-day] {
  scroll-margin-top: 88px;
}
.program {
  max-width: 640px;
  margin-bottom: 14px;
  overflow-wrap: anywhere;
}
.program > button:not(.launcher) {
  width: 100%;
  margin-top: 6px;
}
.launcher {
  width: 100%;
  padding: 10px 12px;
  border-radius: var(--radius);
  background: var(--panel);
  text-align: left;
  gap: 12px;
}
.launcher:not(.create) span:nth-child(2) {
  flex: 1;
}
.launcher.create {
  padding: 16px;
  --thumb-width: clamp(98px, 32vw, 155px);
  --thumb-height: var(--thumb-width);
}
.create strong {
  color: var(--indicator);
  display: block;
  margin-bottom: 14px;
  font: var(--type-action);
  text-transform: uppercase;
}
.create small {
  margin: 0 0 8px;
  display: block;
}
.saved {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--success);
}
.context {
  display: grid;
  gap: 6px;
  margin-bottom: 14px;
  font: var(--type-label);
}
.period {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  justify-content: space-between;
}
.dates {
  border-inline-start: 3px solid var(--accent);
  padding-inline-start: 8px;
}
.dates small {
  color: var(--error);
}
.setup {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 14px 12px 6px;
  gap: 8px;
  grid-template-columns: minmax(0, 1fr);
}
.setup small {
  margin: 6px 0;
}
.setup button {
  padding-inline: 10px;
}
h2:focus-visible {
  outline-offset: 2px;
}
.drawer {
  padding: 0 18px calc(22px + env(safe-area-inset-bottom));
  max-height: 90dvh;
}
header {
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
  padding: 16px 0;
}
h2 {
  font-size: 26px;
  margin-right: auto;
}
h3,
strong {
  font: var(--type-action);
  margin: 0;
  text-transform: uppercase;
}
small {
  display: block;
}
section,
details {
  border-top: 1px solid var(--border);
  padding-top: 12px;
  min-width: 0;
}
.outcome {
  display: inline-block;
  margin-top: 10px;
  border-radius: var(--radius);
  padding: 6px 12px;
  background: var(--panel);
  font-weight: 600;
}
.running {
  background: var(--selected);
  padding: 12px;
  border-radius: var(--radius);
}
p,
.wrap {
  margin-top: 8px;
}
summary {
  cursor: pointer;
  min-height: 44px;
  font: var(--type-label);
}
details section {
  margin: 12px 0;
}
</style>
