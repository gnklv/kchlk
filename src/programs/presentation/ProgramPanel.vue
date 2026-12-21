<script setup lang="ts">
import type { TrainingPreferences } from "../../profile/profile";
import { computed, ref, watch, nextTick } from "vue";
import { title } from "../../catalog/catalog";
import { isExerciseId } from "../../exercises/library";
import { t, locale } from "../../preferences";
import type { Entry, Session } from "../../training/log";
import type {
  ProgramState,
  ProgramCommand,
  ProgramRevision,
  ProgramInput,
} from "../domain/program";
import UiIcon from "../../ui/UiIcon.vue";
import UiButton from "../../ui/UiButton.vue";
import ExerciseThumb from "../../catalog/ExerciseThumb.vue";
import WorkoutHome from "./WorkoutHome.vue";
import AutoSchedule from "./AutoSchedule.vue";
import ProgramCalendar from "./ProgramCalendar.vue";
import { formatPlanDate } from "./formatPlanDate";
import WeekReport from "./WeekReport.vue";
import WeekOverview from "./WeekOverview.vue";
import { weekOverview } from "../weekOverview";
import { dose } from "./dose";
import NextCycle from "./NextCycle.vue";
import ProgramEditor from "./ProgramEditor.vue";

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
const active = computed(() => props.state?.versions.at(-1));
const overview = computed(() =>
  weekOverview(active.value?.days ?? [], props.preferences?.minutes),
);
function jump(index: number) {
  const heading =
    drawer.value?.querySelectorAll<HTMLElement>("[data-plan-day]")[index];
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}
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
const schedule = computed(
  () => props.state?.occurrences.filter((o) => o.status === "scheduled") ?? [],
);
const drawer = ref<HTMLDialogElement>();
const initial = ref<string>();
function calendar(id?: string) {
  initial.value = id;
  navigate("calendar");
}
const nextView = ref<InstanceType<typeof NextCycle>>();
const screen = ref<
  "plan" | "new" | "edit" | "versions" | "report" | "calendar" | "auto" | "next"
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
  nextTick(() => drawer.value?.scrollTo(0, 0));
}
function showFromHome(to: "calendar" | "report" | "next", id?: string) {
  initial.value = id;
  navigate(to);
  drawer.value?.showModal();
}
function show() {
  navigate(active.value ? "plan" : "new");
  drawer.value?.showModal();
}
function close() {
  if (screen.value === "next" && nextView.value?.back()) return;
  if (
    editing.value &&
    !confirm(t("Закрыть без сохранения изменений?", "Discard unsaved changes?"))
  )
    return;
  if (screen.value === "auto") return navigate("calendar");
  if (active.value && screen.value !== "plan") navigate("plan");
  else drawer.value?.close();
}
function save(input: ProgramInput, baseId?: string) {
  if (
    !baseId &&
    active.value &&
    !confirm(
      t(
        "Сделать новую программу активной? Она заменит будущие занятия текущей программы. История сохранится.",
        "Activate the new program? It will replace future workouts in the current program. History will be kept.",
      ),
    )
  )
    return;
  saving.value = true;
  emit("command", { kind: "save", input, baseId });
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
  if (
    !confirm(
      t(
        "Сохранить эту версию как активную? Будущие занятия изменятся.",
        "Make this version active? This will change future workouts.",
      ),
    )
  )
    return;
  const same = active.value?.programId === version.programId;
  save(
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
    !confirm(t("Пропустить эту тренировку?", "Skip this workout?"))
  )
    return;
  if (
    kind === "cancel" &&
    !confirm(
      t(
        "Прервать тренировку и удалить все введённые подходы?",
        "Abandon this workout and discard all entered sets?",
      ),
    )
  )
    return;
  emit("command", { kind, occurrenceId });
  if (kind === "start") drawer.value?.close();
}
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
      v-if="state && active && !draft.length && !running"
      :state
      :sessions
      :woman
      :disabled
      @calendar="showFromHome('calendar', $event)"
      @next-cycle="showFromHome('next')"
      @report="showFromHome('report')"
      @start="changeDay('start', $event)"
    />
    <button
      v-if="!active && !draft.length"
      type="button"
      class="plain launcher create"
      aria-haspopup="dialog"
      :disabled
      @click="show"
    >
      <span
        ><strong>{{ t("Создать программу", "Create program") }}</strong>
        <small>{{
          t(
            "Выберите готовую программу или соберите свою.",
            "Choose a starter program or build your own.",
          )
        }}</small>
        <span class="round acid"><UiIcon name="plus" /></span
      ></span>
      <ExerciseThumb id="barbellSquat" :woman />
    </button>
    <button
      v-else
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
      @cancel.prevent="close"
      @close="navigate('plan')"
    >
      <header class="row">
        <h2>{{ heading }}</h2>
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
      <ProgramEditor
        :preferences
        :sessions
        v-if="editing"
        :draft
        :base="screen === 'edit' ? active : undefined"
        :disabled="disabled || stale"
        @save="save($event, screen === 'edit' ? openedRevision : undefined)"
      />
      <p v-if="stale" role="alert">
        {{
          t(
            "Программа изменилась. Откройте её заново.",
            "The program changed. Reopen it to edit.",
          )
        }}
      </p>
      <NextCycle
        v-else-if="screen === 'next' && state"
        ref="nextView"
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
        @saved="calendar"
      />
      <ProgramCalendar
        @auto="navigate('auto')"
        v-else-if="screen === 'calendar' && state"
        :initial
        :state
        :sessions
        :disabled
        @command="emit('command', $event)"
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
        <div>
          <strong>{{ active.name }}</strong><small
            >{{ t("Версия", "Version") }} {{ active.version }} ·
            {{ t("Цикл", "Cycle") }}
            {{ state?.occurrences.at(-1)?.cycle }}</small
          >
        </div>
        <p v-if="draft.length && !running">
          {{
            t(
              "Завершите текущую тренировку, чтобы начать день программы.",
              "Finish your current workout before starting a program day.",
            )
          }}
        </p>
        <button type="button" class="plain results" @click="calendar()">
          <UiIcon name="calendar" />{{ t("Календарь цикла", "Cycle calendar")
          }}<UiIcon name="right" />
        </button>
        <button class="plain results" type="button" @click="navigate('report')">
          <UiIcon name="history" />{{
            t("План и факт за неделю", "Weekly results")
          }}<UiIcon name="right" />
        </button>
        <UiButton
          v-if="!schedule.length && !running && !draft.length"
          :disabled
          icon="list"
          @click="navigate('next')"
          >{{ t("Следующий цикл", "Next cycle") }}</UiButton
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
            @click="calendar(d.occurrence.id)"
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
              >{{ t("Начать", "Start") }}</UiButton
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
          v-if="!schedule.length && !running"
          :disabled
          icon="reset"
          @click="
            emit('command', { kind: 'repeat', revisionId: active.revisionId })
          "
          >{{ t("Повторить цикл", "Repeat cycle") }}</UiButton
        >
        <UiButton variant="secondary" :disabled @click="navigate('edit')">{{
          t("Изменить программу", "Edit program")
        }}</UiButton>
        <div class="wrap">
          <UiButton
            variant="ghost"
            icon="history"
            @click="navigate('versions')"
            >{{ t("Версии", "Versions") }}</UiButton
          >
          <UiButton
            variant="ghost"
            icon="plus"
            :disabled
            @click="navigate('new')"
            >{{ t("Новая программа", "New program") }}</UiButton
          >
        </div>
      </div>
    </dialog>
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
  font: var(--type-action);
  text-transform: uppercase;
}
.create small {
  margin: 8px 0 12px;
  display: block;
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
