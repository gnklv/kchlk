<script setup lang="ts">
import { unassignedCurl } from "../exercises/library/legacyCurl";
import SetProgress from "./SetProgress.vue";
import { finishReview } from "./finishReview";
import WorkoutNote from "./WorkoutNote.vue";
import { availableAt, type Gym } from "../profile/gyms";
import type { TrainingPreferences } from "../profile/profile";
import WorkoutSetup from "./WorkoutSetup.vue";
import { peer, lowerLoad, type GroupCommand } from "./setGroups";
import { type WarmupRow } from "./warmup";
import SessionRating from "./SessionRating.vue";
import { beforeFirstSet } from "./sessionRatings";
import WorkoutBar from "./WorkoutBar.vue";
import { nextEntry, type LiveCommand } from "./live";
import SetEffort from "./SetEffort.vue";
import ProgressCard from "./ProgressCard.vue";
import type { AdviceCommand } from "./progress";
import ProgramPanel from "../programs/presentation/ProgramPanel.vue";
import PlannedTarget from "../programs/presentation/PlannedTarget.vue";
import { runningDay, type ProgramCommand } from "../programs/domain/program";
import { computed, ref, nextTick, watch } from "vue";
import { feedbackFor, previousMeasurement } from "./setFeedback";
import { t, locale } from "../preferences";
import { previousResults } from "./repeatSession";
import { addedWeight } from "./results";
import { resultLabel } from "./resultLabel";
import type { ExerciseId } from "../exercises/library";
import ExerciseThumb from "../catalog/ExerciseThumb.vue";
import { title, weightLabel, sideLabel } from "../catalog/catalog";
import UiIcon from "../ui/UiIcon.vue";
import UiField from "../ui/UiField.vue";
import UiButton from "../ui/UiButton.vue";
import {
  assisted,
  requiresSide,
  sides,
  repsOnly,
  parseSet,
  type Journal,
  type DraftPatch,
  type DraftSet,
} from "./log";
const { journal, temporary } = defineProps<{
  journal: Journal;
  woman: boolean;
  preferences?: TrainingPreferences;
  gyms?: Gym[];
  gymBusy: boolean;
  disabled: boolean;
  temporary: boolean;
  storageError?: string;
}>();
const emit = defineEmits<{
  note: [text: string];
  advise: [entryId: string, command: AdviceCommand];
  gym: [id?: string];
  control: [command: LiveCommand];
  program: [command: ProgramCommand];
  catalog: [];
  open: [id: ExerciseId];
  finish: [];
  readiness: [value: number | undefined];
  repeat: [id: ExerciseId];
  group: [entryId: string, command: GroupCommand];
  warmup: [entryId: string, rows: WarmupRow[], firstWeight?: number];
  append: [entryId: string];
  remove: [entryId: string, setId: string];
  update: [entryId: string, setId: string, patch: DraftPatch];
}>();
const previous = computed(() => previousResults(journal));
function hint(setId: string, id: ExerciseId) {
  const last = previous.value.get(setId);
  if (!last) return;
  const date = new Date(last.at).toLocaleDateString(locale.value, {
    day: "numeric",
    month: "short",
  });
  return [
    t("В истории", "History"),
    date,
    resultLabel(id, last.result),
    last.result.pain ? t("Отмечена боль", "Pain recorded") : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
const current = computed(() =>
  journal.draft.find((e) => e.entryId === journal.live?.entryId),
);
const visible = computed(() =>
  current.value ? [current.value] : journal.draft,
);
const next = computed(
  () => current.value && nextEntry(journal.draft, current.value.entryId),
);
const pending = computed(() => current.value?.sets.find((s) => !s.done));
const paused = computed(() => journal.live?.pausedAt !== undefined);
function focusTechnique() {
  list.value
    ?.querySelector<HTMLButtonElement>("[data-technique]")
    ?.focus({ preventScroll: true });
}
function focus(entryId: string) {
  emit("control", { kind: "focus", entryId });
  nextTick(() => {
    if (current.value?.entryId === entryId) focusTechnique();
  });
}
const run = computed(() => runningDay(journal.programs));
const lockedSides = computed(
  () =>
    new Set(
      run.value?.occurrence.attempts
        ?.filter((a) => !unassignedCurl(a))
        .map((a) => a.setId),
    ),
);
const linkedSets = computed(() => {
  const active = run.value;
  const slots = new Map(active?.day.slots.map((slot) => [slot.slotId, slot]));
  return new Map(
    active?.occurrence.attempts?.map((a) => [a.setId, slots.get(a.slotId)]),
  );
});
const repeatLabel = computed(() =>
  t(
    "Повторить упражнение отдельной записью",
    "Repeat exercise as a separate entry",
  ),
);
const review = computed(() => finishReview(journal));
const ready = computed(() => !!(review.value.work || review.value.warmups));
const confirmation = ref<HTMLDialogElement>();
const feedback = computed(() => feedbackFor(journal.draft));
const expanded = ref<string>();
const list = ref<HTMLElement>();
// Keep the next inputs visible without opening the mobile keyboard.
watch(
  () => journal.live?.entryId,
  (entryId, previous) => {
    if (entryId && !previous && run.value && list.value) {
      nextTick(() => {
        if (document.activeElement === document.body) focusTechnique();
      });
    }
    const set = pending.value;
    if (journal.live && set) scrollSet(set.setId, false, true);
  },
  { immediate: true },
);
const incomplete = ref<string>();
function leaveFields(event: FocusEvent, setId: string) {
  if (
    event.relatedTarget instanceof Node &&
    (event.currentTarget as HTMLElement).contains(event.relatedTarget)
  )
    return;
  incomplete.value = setId;
}
function reveal(setId: string, moveFocus = false) {
  expanded.value = setId;
  scrollSet(setId, moveFocus);
}
function scrollSet(setId: string, moveFocus = false, inputsOnly = false) {
  // Let the workout screen reset its scroll position after switching exercises.
  nextTick(() =>
    requestAnimationFrame(() => {
      const row = Array.from(
        list.value?.querySelectorAll<HTMLElement>("[data-set-id]") ?? [],
      ).find((el) => el.dataset.setId === setId);
      if (moveFocus)
        row
          ?.querySelector<HTMLButtonElement>("button[aria-expanded]")
          ?.focus({ preventScroll: true });
      const target = inputsOnly ? row?.querySelector(".set") : row;
      target?.scrollIntoView({ block: "nearest" });
    }),
  );
}
function advanceField(event: KeyboardEvent) {
  if (event.isComposing || !(event.target instanceof HTMLInputElement)) return;
  event.preventDefault();
  const row = event.currentTarget as HTMLElement;
  const fields = Array.from(row.querySelectorAll<HTMLInputElement>("input"));
  const next = fields[fields.indexOf(event.target) + 1];
  const check = row.querySelector<HTMLButtonElement>("button:enabled");
  const destination = next ?? check ?? fields.find((field) => !field.value);
  destination?.focus();
}
function toggleDone(entryId: string, set: DraftSet) {
  const entry = journal.draft.find((e) => e.entryId === entryId);
  const nextSet = entry?.sets[entry.sets.indexOf(set) + 1];
  const other = peer(journal.draft, set);
  emit("update", entryId, set.setId, { done: !set.done });
  if (!set.done && (other || nextSet?.drop) && !set.pain) {
    expanded.value = undefined;
    const nextId = other
      ? other.set.done
        ? other.entry.sets.find((s) => !s.done)?.setId
        : other.set.setId
      : nextSet?.setId;
    if (nextId) scrollSet(nextId);
    return;
  }
  if (!set.done && !set.warmup) reveal(set.setId);
  else expanded.value = undefined;
}
function reviewFeedback() {
  const first = feedback.value.incomplete[0];
  if (!first || paused.value) return;
  if (current.value && current.value.entryId !== first.entryId)
    emit("control", { kind: "focus", entryId: first.entryId });
  reveal(first.setId, true);
}
const copy = computed(() => {
  const entry = current.value,
    set = pending.value;
  if (!entry || !set) return;
  const source = previousMeasurement(entry, entry.sets.indexOf(set));
  if (source)
    return { patch: source.patch, label: resultLabel(entry.id, source.result) };
});
function remove(entryId: string, set: DraftSet) {
  if (
    (set.done ||
      set.seconds ||
      set.weight ||
      set.reps ||
      set.rir !== undefined ||
      set.pain !== undefined ||
      linkedSets.value.has(set.setId)) &&
    !confirm(
      t(
        "Удалить подход из этой тренировки? Отменить удаление нельзя.",
        "Remove this set from the workout? This cannot be undone.",
      ),
    )
  )
    return;
  emit("remove", entryId, set.setId);
}
const emptyWorkout = computed(
  () =>
    !temporary && !journal.draft.length && !journal.programs?.versions.length,
);
function complete() {
  if (review.value.requiresConfirmation) confirmation.value?.showModal();
  else emit("finish");
}
function confirmFinish() {
  confirmation.value?.close();
  emit("finish");
}
</script>
<template>
  <WorkoutBar
    v-if="journal.live"
    :planned="run?.occurrence.plannedDate?.date"
    :live="journal.live"
    :draft="journal.draft"
    @control="emit('control', $event)"
    @catalog="emit('catalog')"
  />
  <h1 v-else>{{ t("Тренировка", "Workout") }}</h1>
  <div :inert="paused" class="flow" :class="{ active: journal.live }">
    <details v-if="gyms?.length && !journal.draft.length" class="gym">
      <summary>
        {{ t("Зал", "Gym") }} ·
        {{ preferences?.gym?.name ?? t("Без зала", "No gym") }}
      </summary>
      <div class="wrap">
        <button
          class="pill"
          type="button"
          :disabled="gymBusy || disabled"
          :aria-pressed="!preferences?.gym"
          @click="emit('gym')"
        >
          {{ t("Без зала", "No gym") }}
        </button>
        <button
          class="pill"
          v-for="g in gyms"
          :key="g.id"
          type="button"
          :aria-pressed="g.id === preferences?.gym?.id"
          :disabled="gymBusy || disabled"
          @click="emit('gym', g.id)"
        >
          {{ g.name }}
        </button>
      </div>
    </details>
    <small v-else-if="journal.draft[0]?.gym" class="gym"
      >{{ t("Зал", "Gym") }} ·
      {{ preferences?.gym?.name ?? journal.draft[0].gym.name }}</small
    >
    <ProgramPanel
      :woman
      :preferences
      :sessions="journal.sessions"
      :state="journal.programs"
      :draft="journal.draft"
      :storage-error="storageError"
      :temporary
      :disabled
      @command="emit('program', $event)"
    />
    <div class="stack workout" ref="list">
      <component
        :is="current ? 'details' : 'section'"
        class="checkin"
        v-if="beforeFirstSet(journal.draft)"
      >
        <summary v-if="current">
          {{ t("Самочувствие", "Readiness") }} ·
          {{
            journal.readiness
              ? journal.readiness + " / 5"
              : t("Оценить", "Rate")
          }}
        </summary>
        <SessionRating
          kind="readiness"
          :value="journal.readiness"
          :disabled="!!storageError"
          @rate="emit('readiness', $event)"
        />
        <small v-if="journal.sessions[0]?.exertion"
          >{{ t("Прошлая тренировка · нагрузка", "Last workout · effort") }}
          {{ journal.sessions[0].exertion }} / 10</small
        >
      </component>
      <UiButton
        v-if="!journal.live && journal.draft[0]"
        data-workout-start
        icon="play"
        @click="focus(journal.draft[0].entryId)"
        >{{ t("Начать тренировку", "Start workout") }}</UiButton
      >
      <p v-if="temporary && !journal.draft.length">
        {{
          t(
            "Выберите первое упражнение в каталоге.",
            "Choose your first exercise from the catalog.",
          )
        }}
      </p>
      <article
        class="stack"
        v-for="entry in visible"
        :key="entry.entryId"
        :data-entry-id="entry.entryId"
        :data-entry="entry.id"
      >
        <button
          data-technique
          class="plain technique"
          @click="emit('open', entry.id)"
        >
          <ExerciseThumb :woman :id="entry.id" /><span
            >{{ title(entry.id)
            }}<small>{{ t("Техника", "Technique") }} →</small></span
          ><UiIcon name="right" />
        </button>
        <small
          v-if="preferences?.gym && !availableAt(entry.id, preferences)"
          class="warning"
          >{{
            t(
              "В этом зале не хватает оборудования для упражнения.",
              "Equipment for this exercise is missing at this gym.",
            )
          }}</small
        >
        <WorkoutSetup
          :entry
          :journal
          :disabled
          :gym="preferences?.gym"
          :pending="pending?.setId"
          :replacement="
            entry.sets.some(
              (s) =>
                linkedSets.has(s.setId) &&
                linkedSets.get(s.setId)?.exerciseId !== entry.id,
            )
          "
          @station="emit('advise', entry.entryId, { station: $event })"
          @control="emit('control', $event)"
          @group="emit('group', entry.entryId, $event)"
          @warmup="
            (rows, weight) => emit('warmup', entry.entryId, rows, weight)
          "
        />
        <ProgressCard
          :compact="!!journal.live"
          :journal
          :entry
          :id="entry.id"
          @advise="emit('advise', entry.entryId, $event)"
        />
        <PlannedTarget
          :draft="journal.draft"
          v-if="run"
          :run
          :entry
          :disabled
          @replace="emit('program', $event)"
        />
        <small v-if="addedWeight(entry.id)">{{
          t(
            "Введите только вес отягощения, без веса тела. Для подхода без отягощения выберите вариант с собственным весом.",
            "Enter only the added load, excluding body weight. For unweighted sets, choose the bodyweight variation.",
          )
        }}</small>
        <small v-if="assisted(entry.id)">{{
          t(
            "Чем больше противовес, тем легче выполнять упражнение.",
            "More assistance makes the exercise easier.",
          )
        }}</small>
        <div v-if="current && !pending" class="set-label">
          {{ t("Все подходы выполнены", "All sets complete") }}
        </div>
        <div
          v-for="(s, i) in entry.sets"
          :key="s.setId"
          :data-set-id="s.setId"
          role="group"
          :aria-label="title(entry.id) + ' · ' + t('Подход ', 'Set ') + (i + 1)"
          :class="{ upcoming: pending?.setId === s.setId }"
          :aria-current="pending?.setId === s.setId ? 'step' : undefined"
        >
          <div v-if="pending?.setId === s.setId" class="set-label">
            {{ t("Подход", "Set") }} {{ i + 1 }} / {{ entry.sets.length }}
          </div>
          <small v-if="s.pair" class="warm-label"
            >{{ t("Суперсет", "Superset") }} ·
            {{
              s.done
                ? t("Выполнено", "Done")
                : peer(journal.draft, s)?.set.done
                  ? t("Завершите пару", "Finish the pair")
                  : t("Затем второе упражнение", "Switch without rest")
            }}</small
          >
          <small v-if="s.drop" class="warm-label">{{
            t("Дроп-сет · снизьте вес", "Drop set · reduce the weight")
          }}</small>
          <small v-else-if="entry.sets[i + 1]?.drop" class="warm-label">{{
            t("Дроп-сет · без отдыха", "Drop set · no rest")
          }}</small>
          <small v-if="s.warmup" class="warm-label">{{
            t("Разминка", "Warm-up")
          }}</small>
          <small class="previous" v-if="previous.has(s.setId)">{{
            hint(s.setId, entry.id)
          }}</small>
          <small v-if="requiresSide(entry.id)">{{ sideLabel(entry.id) }}</small>
          <div
            v-if="requiresSide(entry.id)"
            class="wrap sides"
            role="group"
            :aria-label="t('Сторона для подхода ', 'Side for set ') + (i + 1)"
          >
            <button
              class="pill"
              v-for="side in sides"
              :key="side"
              type="button"
              :aria-pressed="s.side === side"
              :disabled="(s.done && !!s.side) || lockedSides.has(s.setId)"
              @click="emit('update', entry.entryId, s.setId, { side })"
            >
              {{ side === "left" ? t("Левая", "Left") : t("Правая", "Right") }}
            </button>
          </div>
          <button
            v-if="pending?.setId === s.setId && copy"
            class="plain copy-set"
            type="button"
            @click="emit('update', entry.entryId, s.setId, copy.patch)"
          >
            <UiIcon name="copy" />{{ t("Повторить ввод", "Copy values") }} ·
            {{ copy.label }}
          </button>
          <div
            class="set"
            @keydown.enter="advanceField"
            @focusout="leaveFields($event, s.setId)"
            :class="{
              'reps-only': s.seconds !== undefined || repsOnly(entry.id),
            }"
          >
            <UiField
              v-if="s.seconds !== undefined"
              :label="weightLabel(entry.id)"
              mode="numeric"
              enter-hint="done"
              :model-value="s.seconds"
              @update:model-value="
                emit('update', entry.entryId, s.setId, { seconds: $event })
              "
              :disabled="s.done"
            />
            <template v-else>
              <UiField
                v-if="!repsOnly(entry.id)"
                :label="weightLabel(entry.id)"
                mode="decimal"
                enter-hint="next"
                :model-value="s.weight"
                @update:model-value="
                  emit('update', entry.entryId, s.setId, { weight: $event })
                "
                :disabled="s.done"
              />
              <UiField
                :label="t('Повторы', 'Reps')"
                mode="numeric"
                enter-hint="done"
                :model-value="s.reps"
                @update:model-value="
                  emit('update', entry.entryId, s.setId, { reps: $event })
                "
                :disabled="s.done"
              /> </template
            ><button
              class="plain"
              :class="{ acid: s.done }"
              :disabled="
                (!s.done && !parseSet(entry.id, s)) ||
                (s.drop && !lowerLoad(entry.sets[i - 1], s)) ||
                (!!entry.sets[i + 1]?.drop && entry.sets[i + 1]?.done)
              "
              :aria-pressed="s.done"
              :aria-label="t('Подход выполнен', 'Set complete') + ' ' + (i + 1)"
              @click="toggleDone(entry.entryId, s)"
            >
              <UiIcon name="check" />
            </button>
          </div>
          <small
            v-if="
              incomplete === s.setId &&
              !s.done &&
              s.seconds === undefined &&
              !repsOnly(entry.id) &&
              !!s.weight !== !!s.reps
            "
            role="alert"
            >{{
              s.weight
                ? t("Укажи количество повторов.", "Enter the rep count.")
                : t("Укажи вес.", "Enter the load.")
            }}</small
          >
          <small
            v-if="s.drop && !s.done && !lowerLoad(entry.sets[i - 1], s)"
            class="warm-label"
            >{{
              entry.sets[i - 1]?.done
                ? t(
                    "Введите вес меньше предыдущего и больше нуля.",
                    "Enter a positive load below the previous one.",
                  )
                : t(
                    "Сначала отметьте предыдущий подход.",
                    "Complete the preceding set first.",
                  )
            }}</small
          >
          <button
            v-if="s.drop && !s.done"
            type="button"
            class="plain separate"
            :disabled
            @click="
              emit('group', entry.entryId, { kind: 'detach', setId: s.setId })
            "
          >
            {{ t("Сделать обычным подходом", "Make a regular set") }}
          </button>
          <SetEffort
            :number="i + 1"
            :expanded="expanded === s.setId"
            @toggle="
              expanded === s.setId ? (expanded = undefined) : reveal(s.setId)
            "
            @remove="remove(entry.entryId, s)"
            :set="s"
            :planned="
              linkedSets.has(s.setId) ||
              !!s.pair ||
              !!s.drop ||
              !!entry.sets[i + 1]?.drop
            "
            :target="linkedSets.get(s.setId)?.targetRir"
            @update="emit('update', entry.entryId, s.setId, $event)"
          />
          <small
            v-if="
              (s.seconds || ((repsOnly(entry.id) || s.weight) && s.reps)) &&
              !parseSet(entry.id, s)
            "
            role="alert"
            >{{
              requiresSide(entry.id) && !s.side
                ? s.done
                  ? t(
                      "Рука не указана. Можно оставить как есть.",
                      "Arm unknown. You can leave this set as is.",
                    )
                  : t("Выберите сторону.", "Select a side.")
                : s.seconds !== undefined
                  ? t(
                      "Введите целое число секунд от 1.",
                      "Enter a positive whole number of seconds.",
                    )
                  : repsOnly(entry.id)
                    ? t(
                        "Введите целое число повторов от 1.",
                        "Enter a positive whole number of reps.",
                      )
                    : t(
                        "Введите вес и целое число повторов от 1.",
                        "Enter a weight and a positive whole number of reps.",
                      )
            }}</small
          >
        </div>
        <UiButton
          v-if="next"
          :variant="pending ? 'ghost' : 'primary'"
          class="next"
          @click="focus(next.entryId)"
          >{{ pending ? t("Перейти", "Switch to") : t("Далее", "Next") }} ·
          {{ title(next.id) }}<UiIcon name="right"
        /></UiButton>
        <div class="row actions">
          <UiButton
            variant="secondary"
            icon="plus"
            @click="emit('append', entry.entryId)"
            >{{ t("Подход", "Set") }}</UiButton
          >
          <button
            type="button"
            class="round"
            :aria-label="repeatLabel"
            :title="repeatLabel"
            @click="emit('repeat', entry.id)"
          >
            <UiIcon name="copy" />
          </button>
        </div>
      </article>
      <UiButton
        :variant="
          emptyWorkout
            ? 'secondary'
            : journal.draft.length ||
                (journal.programs?.versions.length && !temporary)
              ? 'ghost'
              : 'primary'
        "
        icon="plus"
        @click="emit('catalog')"
        >{{
          emptyWorkout
            ? t("Начать без программы", "Start without a program")
            : t("Добавить упражнение", "Add exercise")
        }}</UiButton
      >
      <template v-if="journal.draft.length">
        <section class="feedback" v-if="feedback.work">
          <b>{{
            feedback.incomplete.length
              ? t("Ответы о нагрузке и боли", "Effort and pain feedback")
              : t(
                  "Все ответы о нагрузке и боли собраны",
                  "Set feedback complete",
                )
          }}</b>
          <small v-if="feedback.pain" class="warning"
            >{{ t("Отмечена боль", "Pain reported") }} ·
            {{ feedback.pain }}</small
          >
          <template v-if="feedback.incomplete.length">
            <small>{{
              [
                feedback.missingRir
                  ? t("Без RIR", "Missing RIR") + " · " + feedback.missingRir
                  : "",
                feedback.missingPain
                  ? t("Без ответа о боли", "Missing pain response") +
                    " · " +
                    feedback.missingPain
                  : "",
              ]
                .filter(Boolean)
                .join("  /  ")
            }}</small>
            <small>{{
              t(
                "Ответы помогают подобрать нагрузку. Можно завершить и без них.",
                "Feedback helps guide load suggestions. You can finish without it.",
              )
            }}</small>
            <button class="plain" @click="reviewFeedback">
              {{ t("Дополнить ответы", "Review missing feedback")
              }}<UiIcon name="right" />
            </button>
          </template>
        </section>
        <WorkoutNote
          :value="journal.note"
          :disabled
          @note="emit('note', $event)"
        />
        <SetProgress
          :plan="review.plan"
          :day="review.plan?.day"
          :work="review.work"
          :warmups="review.warmups"
        /><UiButton
          :variant="current && (pending || next) ? 'secondary' : 'primary'"
          :disabled="!ready || !!storageError"
          @click="complete"
          >{{ t("Завершить тренировку", "Finish workout") }}</UiButton
        >
      </template>
    </div>
  </div>
  <dialog
    ref="confirmation"
    class="drawer finish"
    aria-labelledby="finish-title"
    aria-describedby="finish-effects"
  >
    <h2 id="finish-title">
      {{
        review.plan?.partial
          ? t("Завершить раньше?", "Finish early?")
          : t("Завершить тренировку?", "Finish workout?")
      }}
    </h2>
    <div id="finish-effects">
      <SetProgress
        :plan="review.plan"
        :day="review.plan?.day"
        :work="review.work"
        :warmups="review.warmups"
      />
      <p v-if="review.plan?.partial">
        {{ t("День", "Day") }} {{ review.plan.day }}
        {{
          t(
            "закроется как частично выполненный. Вернуться к этой тренировке позже не получится.",
            "will be marked partially complete. You won’t be able to resume this workout.",
          )
        }}
      </p>
      <p v-if="review.unchecked">
        {{
          t(
            "Неотмеченные подходы с данными будут удалены",
            "Unchecked sets with data will be discarded",
          )
        }}
        · <b>{{ review.unchecked }}</b>
      </p>
    </div>
    <UiButton autofocus @click="confirmation?.close()">{{
      t("Продолжить тренировку", "Continue workout")
    }}</UiButton>
    <UiButton
      variant="secondary"
      :disabled="!ready || !!storageError"
      @click="confirmFinish"
      >{{
        review.plan?.partial
          ? t("Сохранить частично", "Save partial workout")
          : t("Сохранить отмеченные", "Save checked sets")
      }}</UiButton
    >
  </dialog>
</template>
<style scoped>
[data-workout-start] {
  scroll-margin-block: 8px;
}
.gym {
  font: var(--type-label);
  overflow-wrap: anywhere;
  display: block;
  margin: 8px 0;
}
.gym summary {
  padding: 10px 0;
  cursor: pointer;
}
.gym .pill {
  white-space: normal;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.separate {
  font-size: 13px;
}
.warm-label {
  display: block;
  font: var(--type-label);
  margin-bottom: 6px;
  color: var(--muted);
}
.checkin {
  border-bottom: 1px solid var(--border);
  padding-bottom: 8px;
}
.checkin :deep(.rating) {
  margin: 0;
}
.previous {
  display: block;
  margin-block: 6px;
  font: var(--type-label);
}
.flow,
.bar {
  max-width: 640px;
}
.flow {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
}
.active :deep(.program) {
  order: 1;
  margin-top: 16px;
}
.active .technique {
  font: var(--type-action);
  text-transform: uppercase;
  line-height: 1.08;
  --thumb-width: 62px;
  --thumb-height: 62px;
}
.active .technique small {
  font: var(--type-label);
  text-transform: none;
}
.active article {
  padding-top: 0;
  gap: 8px;
}
.active .workout {
  gap: 8px;
}
@media (max-height: 600px) {
  .active article,
  .active .workout {
    gap: 4px;
  }
  .active .technique {
    font-size: 20px;
    --thumb-width: 50px;
    --thumb-height: 50px;
  }
}
.active .checkin {
  padding: 0;
}
.checkin summary {
  cursor: pointer;
  font: var(--type-label);
  padding: 12px 0;
  min-height: 44px;
}
.checkin[open] {
  padding-bottom: 8px;
}
.set-label {
  font: var(--type-label);
  color: var(--indicator);
  margin-bottom: 6px;
}
.upcoming {
  position: relative;
}
.upcoming::before {
  content: "";
  position: absolute;
  inset-block: 0;
  inset-inline-start: -10px;
  border-inline-start: 4px solid var(--accent);
  box-shadow: -1px 0 var(--accent-edge);
}
.next {
  justify-content: space-between;
  text-align: left;
  overflow-wrap: anywhere;
}
.next svg {
  flex: none;
}
.active[inert] .workout {
  opacity: 0.68;
}

.workout {
  max-width: 640px;
}
article {
  border-bottom: 1px solid var(--border);
  padding-bottom: 18px;
}
.actions > :first-child {
  flex: 1;
}
.technique {
  justify-content: start;
  text-align: left;
  gap: 12px;
  font-size: 17px;
  --thumb-width: 68px;
  --thumb-height: 64px;
}
.technique svg {
  margin-left: auto;
  flex: none;
}
small {
  display: block;
  margin-top: 4px;
}
.sides {
  margin-bottom: 6px;
}
.sides button {
  min-height: 44px;
  flex: 1;
}
.sides button:disabled {
  cursor: default;
}
[data-set-id] {
  scroll-margin-block-start: 104px;
  scroll-margin-block-end: 10px;
}
.copy-set {
  font-size: 13px;
  justify-content: start;
  text-align: left;
}
.feedback {
  border-top: 1px solid var(--border);
  padding-top: 12px;
}
.finish {
  padding: 22px var(--gutter) calc(20px + env(safe-area-inset-bottom));
  max-height: 92dvh;
}
.finish h2 {
  margin: 0 0 16px;
  font-size: clamp(26px, 8vw, 36px);
}
.finish p {
  margin: 14px 0;
}
.finish button {
  width: 100%;
  margin-top: 10px;
}
.feedback .warning {
  color: var(--error);
}
.set {
  scroll-margin-block: 130px 10px;
  display: grid;
  grid-template-columns: 1.15fr 1fr 52px;
  gap: 7px;
  align-items: end;
}
.set :deep(input),
.set button {
  scroll-margin-block: 110px 64px;
}
.set:focus-within button:enabled:not(.acid) {
  box-shadow: var(--outline);
  background: var(--selected);
}
@container (width < 14em) {
  .set:not(.reps-only) {
    grid-template-columns: minmax(0, 1fr) 52px;
  }
  .set:not(.reps-only) > :first-child {
    grid-column: 1 / -1;
  }
}
.set.reps-only {
  grid-template-columns: 1fr 52px;
}
.set button {
  height: 48px;
  border-radius: 10px;
}
.set button.acid {
  background: var(--accent);
  color: var(--on-accent);
}
.set button:not(.acid) {
  background: var(--panel);
}
.set button:disabled {
  opacity: 0.5;
  cursor: default;
}
[role="alert"] {
  color: var(--error);
}
</style>
