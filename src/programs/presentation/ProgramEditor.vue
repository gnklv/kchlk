<script setup lang="ts">
import {
  legacyCurlSlot,
  singleArmCurl,
} from "../../exercises/library/legacyCurl";
import { painFlags } from "../../training/painFlags";
import { availableAt } from "../../profile/gyms";
import { isWorkSet } from "../../training/results";
import BlockStatus from "./BlockStatus.vue";
import BlockPicker from "./BlockPicker.vue";
import { timingText } from "./timingText";
import type { TrainingPreferences } from "../../profile/profile";
import { weekOverview } from "../weekOverview";
import type { CreditChange } from "../muscleWeek";
import WeeklyLoad from "./WeeklyLoad.vue";
import { useToday } from "./useToday";
import { recentLoad } from "../domain/weeklyLoad";
import WeekOverview from "./WeekOverview.vue";
import WeekDraft from "./WeekDraft.vue";
import { prioritize } from "../../catalog/personalization";
import { label } from "../../profile/labels";
import type { DraftDay } from "../weekDraft";
import {
  computed,
  defineAsyncComponent,
  ref,
  nextTick,
  useId,
  watch,
} from "vue";
import ReplacementPicker from "./ReplacementPicker.vue";
import ExercisePicker from "../../catalog/ExercisePicker.vue";
import { catalogIds } from "../../catalog/catalog";
import { t } from "../../preferences";
import {
  requiresSide,
  timed,
  type Entry,
  type Session,
} from "../../training/log";
import type { ExerciseId } from "../../exercises/library";
import type {
  ProgramInput,
  ProgramState,
  ProgramRevision,
  SlotInput,
} from "../domain/program";
import UiButton from "../../ui/UiButton.vue";
import UiIcon from "../../ui/UiIcon.vue";

const StarterPrograms = defineAsyncComponent(
  () => import("./StarterPrograms.vue"),
);

const props = defineProps<{
  base?: ProgramRevision;
  state?: ProgramState;
  initial?: ProgramInput;
  nextCycle?: boolean;
  draft: Entry[];
  preferences?: TrainingPreferences;
  sessions: Session[];
  disabled: boolean;
}>();
const emit = defineEmits<{ save: [input: ProgramInput] }>();
let key = 0;
function slot(source?: SlotInput) {
  return {
    key: ++key,
    pinned: !!source?.pinned,
    legacyTotal: source && legacyCurlSlot(source) ? source.sets : undefined,
    credits: { ...source?.credits },
    slotId: source?.slotId,
    exerciseId: source?.exerciseId ?? ("" as ExerciseId | ""),
    sets: source?.sets ?? 1,
    min: source?.min ?? "",
    max: source?.max ?? "",
    targetRir: source?.targetRir ?? "",
    restSeconds: source?.restSeconds ?? 0,
  };
}
function day(source?: ProgramInput["days"][number]) {
  return {
    key: ++key,
    dayId: source?.dayId,
    slots: source ? source.slots.map(slot) : [slot()],
  };
}
const blockWeeks = ref<ProgramInput["blockWeeks"]>(props.initial?.blockWeeks);
const name = ref(props.base?.name ?? props.initial?.name ?? "");
const days = ref(
  props.base?.days.map(day) ?? props.initial?.days.map(day) ?? [day()],
);
const week = computed(() =>
  weekOverview(days.value, props.preferences?.minutes),
);
const summary = ref<InstanceType<typeof WeekOverview>>();
const form = ref<HTMLFormElement>();
function classify({ day, index, muscle, credit }: CreditChange) {
  const slot = days.value[day]?.slots[index];
  if (!slot || props.disabled) return;
  if (credit) slot.credits[muscle] = credit;
  else delete slot.credits[muscle];
}
function jump(index: number) {
  const heading =
    form.value?.querySelectorAll<HTMLElement>("[data-day]")[index];
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "start" });
}
async function addExercise(index: number) {
  const row = days.value[index]!;
  row.slots.push(slot());
  await nextTick();
  const picker = form.value?.querySelector<HTMLButtonElement>(
    `[data-day-number="${index + 1}"] [data-slot="${row.slots.length}"] button.picker`,
  );
  picker?.focus({ preventScroll: true });
  picker?.scrollIntoView({ block: "center" });
}
function addDay() {
  days.value.push(day());
  nextTick(() => jump(days.value.length - 1));
}
function untouched(s: ReturnType<typeof slot>) {
  return (
    !s.exerciseId &&
    s.sets === 1 &&
    s.min === "" &&
    s.max === "" &&
    s.restSeconds === 0 &&
    s.targetRir === ""
  );
}
function move(from: number, index: number, to: number) {
  const source = days.value[from],
    target = days.value[to];
  if (
    !source ||
    !target ||
    source === target ||
    !source.slots[index]?.exerciseId ||
    target.slots.length >= 20
  )
    return;
  const [item] = source.slots.splice(index, 1);
  if (!source.slots.length) source.slots.push(slot());
  if (target.slots.length === 1 && target.slots.every(untouched))
    target.slots = [];
  target.slots.push(item!);
  nextTick(() => jump(to));
}
const options = computed(() => prioritize([...catalogIds], props.preferences));
const applied = ref(false);
const blank = computed(
  () =>
    !props.base &&
    !props.initial &&
    !applied.value &&
    days.value.length === 1 &&
    days.value[0]?.slots.length === 1 &&
    days.value[0].slots.every(untouched),
);
function applyStarter(input: ProgramInput) {
  if (!blank.value || props.disabled) return;
  applied.value = true;
  days.value = input.days.map(day);
  if (!name.value.trim()) name.value = input.name;
  nextTick(() => form.value?.closest("dialog")?.scrollTo(0, 0));
}
function applyWeek(week: DraftDay[]) {
  if (!props.preferences || !blank.value) return;
  applied.value = true;
  days.value = week.map((row) => day(row.slots.length ? row : undefined));
  if (!name.value.trim())
    name.value =
      label(props.preferences.priority) + " · " + label(props.preferences.goal);
}
const flags = computed(() => painFlags(props.sessions, props.draft));
const draftWork = computed(() =>
  props.draft
    .map((e) => ({
      id: e.id,
      sets: e.sets.filter((s) => isWorkSet(s) && !s.drop),
    }))
    .filter((e) => e.sets.length && !flags.value.has(e.id)),
);
function importDraft() {
  days.value[0]!.slots = draftWork.value.map(({ id, sets }) =>
    slot({
      exerciseId: id,
      sets: requiresSide(id)
        ? Math.max(
            1,
            ...["left", "right"].map(
              (side) => sets.filter((s) => s.side === side).length,
            ),
            Math.ceil(sets.length / 2),
          )
        : sets.length,
      restSeconds: 0,
    }),
  );
}
const today = useToday();
const history = computed(() =>
  recentLoad(today.value, props.sessions, props.state),
);
const programDays = computed(() =>
  days.value.map(({ dayId, slots }) => ({
    dayId,
    slots: slots.map(
      ({
        pinned,
        slotId,
        exerciseId,
        sets,
        min,
        max,
        restSeconds,
        targetRir,
        credits,
      }) => ({
        ...(pinned ? { pinned: true as const } : {}),
        credits: { ...credits },
        slotId,
        exerciseId: exerciseId as ExerciseId,
        sets: Number(sets),
        ...(targetRir !== "" ? { targetRir: Number(targetRir) } : {}),
        restSeconds: Number(restSeconds),
        ...(min !== ""
          ? { min: Number(min), max: Number(max === "" ? min : max) }
          : {}),
      }),
    ),
  })),
);
const errorId = useId();
const issue = ref<string>();
let target: HTMLElement | undefined;
function clearIssue() {
  target?.removeAttribute("aria-invalid");
  target?.removeAttribute("aria-describedby");
  target = undefined;
  issue.value = undefined;
}
watch([days, name], clearIssue, { deep: true });
function revealIssue() {
  if (!target) return;
  const details = target.closest("details");
  if (details) details.open = true;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
}
function validate() {
  clearIssue();
  const invalid = form.value?.querySelector<HTMLElement>(
    "[data-field]:invalid, [data-missing] button.picker",
  );
  if (!invalid) return true;
  const row = invalid.closest<HTMLElement>("[data-slot]");
  const day = row?.closest<HTMLElement>("[data-day-number]");
  const prefix =
    day && row
      ? t("День ", "Day ") +
        day.dataset.dayNumber +
        t(" · Упр. ", " · Ex. ") +
        row.dataset.slot +
        " · "
      : "";
  let message = t("Выбери упражнение", "Choose an exercise");
  if (invalid instanceof HTMLInputElement) {
    if (invalid.dataset.field === "name")
      message = t("Укажи название программы", "Enter a program name");
    else {
      const range = invalid.min + "–" + invalid.max;
      message =
        invalid.dataset.field +
        t(" · целое число ", " · whole number ") +
        range;
    }
  }
  issue.value = prefix + message;
  target = invalid;
  target.setAttribute("aria-invalid", "true");
  target.setAttribute("aria-describedby", errorId);
  nextTick(revealIssue);
  return false;
}
function submit() {
  if (props.disabled || !validate()) return;
  if (
    days.value.some((d) =>
      d.slots.some((s) => s.exerciseId === singleArmCurl && s.legacyTotal),
    ) &&
    !confirm(
      t(
        "В старом плане сгибания считались суммарно. В новой версии указанное число подходов будет на каждую руку. Сохранить?",
        "The old plan counted curls in total. The new version uses the entered set count for each arm. Save?",
      ),
    )
  )
    return;
  emit("save", {
    ...(blockWeeks.value ? { blockWeeks: blockWeeks.value } : {}),
    name: name.value.trim(),
    days: programDays.value,
  });
}
</script>
<template>
  <form
    ref="form"
    class="stack program-editor"
    novalidate
    @submit.prevent="submit"
  >
    <StarterPrograms
      :draft
      :state
      v-if="blank"
      :preferences
      :sessions
      :disabled
      @apply="applyStarter"
    />
    <WeekDraft
      :draft
      v-if="preferences && blank"
      :preferences
      :sessions
      :disabled
      @apply="applyWeek"
    />
    <label
      >{{ t("Название программы", "Program name")
      }}<input
        v-model="name"
        data-field="name"
        required
        maxlength="60"
        pattern=".*\S.*"
        autocomplete="off"
    /></label>
    <small v-if="base">{{
      t(
        "Новая версия изменит будущие тренировки. Начатые и завершённые останутся в прежней версии.",
        "Changes apply to future workouts. Started and finished workouts retain their original version.",
      )
    }}</small>
    <UiButton
      v-if="blank && draftWork.length && draftWork.length <= 20"
      variant="ghost"
      icon="copy"
      @click="importDraft"
      >{{
        t("Взять упражнения из тренировки", "Use current workout exercises")
      }}</UiButton
    >
    <small v-if="blank && draft.some((e) => flags.has(e.id))">
      {{
        t(
          "При переносе пропустим упражнения с отметкой о боли.",
          "Exercises flagged for pain will be skipped when copying.",
        )
      }}
    </small>
    <BlockPicker v-if="!base && !nextCycle" v-model="blockWeeks" />
    <BlockStatus v-else-if="base?.block" :block="base.block" :today />
    <WeekOverview
      v-if="days.length > 1 || week.attempts"
      :editable="!disabled"
      @classify="classify"
      ref="summary"
      :week
      :limit="preferences?.minutes"
      :expanded="days.length > 1"
      @jump="jump"
    />
    <WeeklyLoad v-if="!week.incomplete" :days="programDays" :history />
    <section
      :data-day-number="i + 1"
      v-for="(d, i) in days"
      :key="d.key"
      class="stack"
    >
      <div class="row">
        <h3 data-day tabindex="-1">{{ t("День", "Day") }} {{ i + 1 }}</h3>
        <button
          v-if="days.length > 1"
          type="button"
          class="plain"
          :aria-label="t('Удалить день ', 'Remove day ') + (i + 1)"
          @click="days.splice(i, 1)"
        >
          <UiIcon name="remove" />{{ t("Убрать день", "Remove day") }}
        </button>
      </div>
      <details
        v-if="week.days[i]!.estimate"
        class="estimate"
        :class="{
          over: week.days[i]!.extra > 0,
        }"
      >
        <summary>
          {{ t("Подходы", "Sets") }} · {{ week.days[i]!.estimate!.attempts }} ·
          ≈ {{ week.days[i]!.estimate!.minutes }} {{ t("мин", "min")
          }}<span v-if="week.days[i]!.extra > 0">
            · {{ t("Сверх плана", "Over budget") }} +{{ week.days[i]!.extra }}
            {{ t("мин", "min") }}</span
          >
        </summary>
        <small>{{ timingText() }}</small>
      </details>
      <div
        class="exercise"
        :data-slot="j + 1"
        :data-missing="s.exerciseId ? undefined : true"
        v-for="(s, j) in d.slots"
        :key="s.key"
      >
        <div class="row">
          <ExercisePicker
            :options
            :value="s.exerciseId"
            :label="t('Выберите упражнение', 'Choose exercise')"
            :disabled
            @pick="
              s.exerciseId = $event;
              s.credits = {};
              s.min = '';
              s.max = '';
              s.slotId = undefined;
              s.pinned = false;
              s.targetRir = '';
            "
          />
          <button
            v-if="d.slots.length > 1"
            type="button"
            class="round"
            :aria-label="t('Удалить упражнение ', 'Remove exercise ') + (j + 1)"
            @click="d.slots.splice(j, 1)"
          >
            <UiIcon name="remove" />
          </button>
        </div>
        <small
          v-if="
            s.exerciseId &&
            preferences?.gym &&
            !availableAt(s.exerciseId, preferences)
          "
          >{{ preferences.gym.name }} ·
          {{
            t("Нет нужного оборудования", "Required equipment unavailable")
          }}</small
        >
        <small v-if="s.exerciseId && flags.has(s.exerciseId)" role="status">
          {{
            t(
              "Отмечена боль. Проверьте упражнение перед сохранением.",
              "Pain reported. Review this exercise before saving.",
            )
          }}
        </small>
        <button
          v-if="s.exerciseId"
          class="pill pin"
          type="button"
          :aria-pressed="s.pinned"
          :disabled
          @click="s.pinned = !s.pinned"
        >
          {{
            s.pinned
              ? t("Закреплено в программе", "Pinned in program")
              : t("Закрепить упражнение", "Pin exercise")
          }}
        </button>
        <small v-if="s.pinned">{{
          t(
            "При смене цикла не будем предлагать замену. Вручную поменять можно.",
            "No variation suggestions on cycle changes. You can still replace it manually.",
          )
        }}</small>
        <ReplacementPicker
          v-if="s.exerciseId"
          :source="s.exerciseId"
          :schedule="
            week.incomplete
              ? undefined
              : { days: programDays, day: i, index: j, history }
          "
          :disabled
          :used="d.slots.map((item) => item.exerciseId)"
          @pick="
            s.exerciseId = $event;
            s.credits = {};
            s.slotId = undefined;
            s.pinned = false;
          "
        />
        <div class="numbers">
          <label
            >{{ t("Подходы", "Sets")
            }}<input
              type="number"
              inputmode="numeric"
              min="1"
              max="20"
              required
              :data-field="t('Подходы', 'Sets')"
              v-model="s.sets"
          /></label>
          <label
            >{{
              timed(s.exerciseId)
                ? t("Секунды", "Seconds")
                : t("Повторы", "Reps")
            }}<input
              type="number"
              inputmode="numeric"
              min="1"
              max="3600"
              placeholder="—"
              :required="s.max !== ''"
              :data-field="
                timed(s.exerciseId)
                  ? t('Секунды', 'Seconds')
                  : t('Повторы', 'Reps')
              "
              v-model="s.min"
          /></label>
          <label
            >{{ t("До", "Up to")
            }}<input
              type="number"
              inputmode="numeric"
              :min="s.min || 1"
              max="3600"
              placeholder="—"
              :data-field="t('До', 'Up to')"
              v-model="s.max"
          /></label>
          <label
            >{{ t("Пауза, с", "Rest, s")
            }}<input
              type="number"
              inputmode="numeric"
              min="0"
              max="1800"
              placeholder="—"
              :data-field="t('Пауза, с', 'Rest, s')"
              v-model="s.restSeconds"
          /></label>
        </div>
        <details
          v-if="s.exerciseId && !timed(s.exerciseId)"
          :open="s.targetRir !== ''"
        >
          <summary>{{ t("Запас повторов", "Reps in reserve") }} · RIR</summary>
          <label
            >{{
              t(
                "Сколько повторов оставлять в запасе после подхода",
                "How many more reps you want left after each set",
              )
            }}
            <input
              type="number"
              min="0"
              max="10"
              inputmode="numeric"
              placeholder="—"
              data-field="RIR"
              v-model="s.targetRir"
          /></label>
        </details>
        <details v-if="days.length > 1 && s.exerciseId" class="move">
          <summary>
            {{ t("Перенести в другой день", "Move to another day") }}
          </summary>
          <div class="wrap">
            <template v-for="(other, k) in days" :key="other.key">
              <button
                type="button"
                class="pill"
                v-if="i !== k"
                :disabled="disabled || other.slots.length >= 20"
                @click="move(i, j, k)"
              >
                {{ t("День", "Day") }} {{ k + 1 }}
              </button>
            </template>
          </div>
        </details>
        <small
          class="warning"
          v-if="s.exerciseId === singleArmCurl && s.legacyTotal"
          >{{ t("В прежнем плане подходов всего", "Previous total sets") }} ·
          {{ s.legacyTotal }}.
          {{
            t(
              "Проверьте количество на каждую руку перед сохранением.",
              "Check sets per arm before saving.",
            )
          }}</small
        >
        <small v-if="requiresSide(s.exerciseId)">{{
          t("Подходы на каждую сторону", "Sets per side")
        }}</small>
      </div>
      <UiButton
        v-if="d.slots.length < 20"
        variant="ghost"
        icon="plus"
        @click="addExercise(i)"
        >{{ t("Добавить упражнение", "Add exercise") }}</UiButton
      >
    </section>
    <UiButton
      v-if="days.length < 7"
      variant="secondary"
      icon="plus"
      @click="addDay"
      >{{ t("Добавить день", "Add day") }}</UiButton
    >
    <small>{{
      t(
        "Повторы, секунды и паузу можно не указывать. Для точной цели оставьте поле «До» пустым.",
        "Reps, hold time and rest are optional. Leave “Up to” blank for an exact target.",
      )
    }}</small>
    <footer>
      <button
        v-if="issue"
        type="button"
        class="plain issue"
        :id="errorId"
        @click="revealIssue"
      >
        <span role="alert">{{ issue }}</span><UiIcon name="right" />
      </button>
      <div class="row actions">
        <button
          v-if="days.length > 1 || week.attempts"
          class="round"
          type="button"
          :aria-label="t('К обзору недели', 'Back to week overview')"
          :title="t('К обзору недели', 'Back to week overview')"
          @click="summary?.reveal()"
        >
          <UiIcon name="list" />
        </button>
        <UiButton type="submit" :disabled>{{
          nextCycle
            ? blockWeeks
              ? t("Создать блок", "Create block") +
                " · " +
                blockWeeks +
                t(" нед.", " wk")
              : t("Создать следующий цикл", "Create next cycle")
            : base
              ? t("Сохранить версию", "Save version")
              : t("Сохранить программу", "Save program")
        }}</UiButton>
      </div>
    </footer>
  </form>
</template>
<style scoped>
:global(dialog.drawer:has(form.program-editor)) {
  padding-bottom: 0;
}
form {
  container-type: inline-size;
}
.actions .primary {
  flex: 1;
  padding-inline: 12px;
}
.actions .round {
  background: var(--panel);
}
footer {
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: grid;
  gap: 4px;
  background: var(--bg);
  border-top: 1px solid var(--border);
  padding: 10px 0 max(10px, env(safe-area-inset-bottom));
  grid-template-columns: minmax(0, 1fr);
}
.issue {
  font: var(--type-label);
  text-align: left;
  justify-content: space-between;
  color: var(--error);
}
.issue svg {
  flex: none;
}
form :deep([aria-invalid="true"]) {
  outline: 2px solid var(--error);
  outline-offset: 2px;
}
form :deep(:is(input, button, summary)) {
  scroll-margin-block: 88px 108px;
}
@container (width < 15em) {
  .actions .primary {
    font: var(--type-label);
  }
  footer {
    position: static;
  }
}
@media (max-height: 450px) {
  footer {
    position: static;
  }
}
[data-day] {
  scroll-margin-top: 88px;
}
.pin {
  justify-self: start;
  min-height: 44px;
}
.pin[aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
.move .pill {
  min-height: 44px;
}
.estimate.over summary {
  color: var(--error);
}
summary {
  cursor: pointer;
  font: var(--type-label);
  color: var(--muted);
  padding: 6px 0;
}
form,
section,
.exercise {
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
}
section {
  padding-top: 14px;
  border-top: 1px solid var(--border);
  gap: 8px;
}
h3 {
  font: var(--type-action);
  margin: 0 auto 0 0;
  text-transform: uppercase;
}
.exercise {
  container-type: inline-size;
  display: grid;
  gap: 10px;
  background: var(--panel);
  padding: 12px;
  border-radius: var(--radius);
}
.numbers {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
label {
  min-width: 0;
  display: grid;
  gap: 6px;
  color: var(--muted);
  font: var(--type-label);
}
.numbers label {
  font-size: 0.75rem;
}
input {
  width: 100%;
  min-width: 0;
  border-radius: var(--radius);
  min-height: 44px;
  border: 1px solid var(--muted);
  background: var(--bg);
  font: 600 1rem var(--font-body);
  color: var(--text);
  padding: 8px;
}
.round {
  background: var(--bg);
}
@container (width < 18em) {
  .numbers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
