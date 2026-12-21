<script setup lang="ts">
import type { TrainingPreferences } from "../profile/profile";
import WorkoutBar from "./WorkoutBar.vue";
import { clock, nextEntry, plannedRest, type LiveCommand } from "./live";
import SetEffort from "./SetEffort.vue";
import ProgressCard from "./ProgressCard.vue";
import type { AdviceCommand } from "./progress";
import ProgramPanel from "../programs/presentation/ProgramPanel.vue";
import PlannedTarget from "../programs/presentation/PlannedTarget.vue";
import { runningDay, type ProgramCommand } from "../programs/domain/program";
import { computed } from "vue";
import { t, locale } from "../preferences";
import { previousResults } from "./repeatSession";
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
const { journal } = defineProps<{
  journal: Journal;
  woman: boolean;
  preferences?: TrainingPreferences;
  disabled: boolean;
  temporary: boolean;
  storageError?: string;
}>();
const emit = defineEmits<{
  advise: [entryId: string, command: AdviceCommand];
  control: [command: LiveCommand];
  program: [command: ProgramCommand];
  catalog: [];
  open: [id: ExerciseId];
  finish: [];
  repeat: [id: ExerciseId];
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
function focus(entryId: string) {
  emit("control", { kind: "focus", entryId });
}
const run = computed(() => runningDay(journal.programs));
const linkedSets = computed(
  () => new Set(run.value?.occurrence.attempts?.map((a) => a.setId)),
);
const repeatLabel = computed(() =>
  t(
    "Повторить упражнение отдельной записью",
    "Repeat exercise as a separate entry",
  ),
);
const ready = computed(() =>
  journal.draft.some((e) => e.sets.some((s) => s.done)),
);
function remove(entryId: string, set: DraftSet) {
  if (
    (set.done || set.seconds || set.weight || set.reps) &&
    !confirm(t("Удалить подход?", "Delete set?"))
  )
    return;
  emit("remove", entryId, set.setId);
}
function complete() {
  if (
    journal.draft.some((e) =>
      e.sets.some(
        (s) =>
          !s.done &&
          (linkedSets.value.has(s.setId) || s.seconds || s.weight || s.reps),
      ),
    ) &&
    !confirm(
      t(
        "Сохранить только отмеченные подходы? Остальные будут удалены.",
        "Save only checked sets and discard the others?",
      ),
    )
  )
    return;
  emit("finish");
}
</script>
<template>
  <WorkoutBar
    v-if="journal.live"
    :live="journal.live"
    :draft="journal.draft"
    @control="emit('control', $event)"
    @catalog="emit('catalog')"
  />
  <h1 v-else>{{ t("Тренировка", "Workout") }}</h1>
  <div class="flow" :class="{ active: journal.live }">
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
    <div class="stack workout">
      <UiButton
        v-if="!journal.live && journal.draft[0]"
        icon="play"
        @click="focus(journal.draft[0].entryId)"
        >{{ t("Начать тренировку", "Start workout") }}</UiButton
      >
      <UiButton
        v-if="paused"
        icon="play"
        @click="emit('control', { kind: 'resume' })"
        >{{ t("Продолжить", "Resume") }}</UiButton
      >
      <p
        v-if="
          !journal.draft.length &&
          (!journal.programs?.versions.length || temporary)
        "
      >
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
        :inert="paused"
        :key="entry.entryId"
        :data-entry-id="entry.entryId"
        :data-entry="entry.id"
      >
        <button class="plain technique" @click="emit('open', entry.id)">
          <ExerciseThumb :woman :id="entry.id" /><span
            >{{ title(entry.id)
            }}<small>{{ t("Техника", "Technique") }} →</small></span
          ><UiIcon name="right" />
        </button>
        <ProgressCard
          :compact="!!journal.live"
          :journal
          :entry
          :id="entry.id"
          @advise="emit('advise', entry.entryId, $event)"
        />
        <PlannedTarget
          v-if="run"
          :run
          :entry
          :disabled
          @replace="emit('program', $event)"
        />
        <details
          v-if="
            journal.live &&
            plannedRest(journal, pending?.setId ?? entry.sets[0]!.setId) ===
              undefined
          "
          class="preset"
        >
          <summary>
            {{ t("Отдых между подходами", "Rest between sets") }} ·
            {{
              journal.live.freeRest
                ? clock(journal.live.freeRest)
                : t("Выкл.", "Off")
            }}
          </summary>
          <div class="wrap">
            <button
              class="pill"
              v-for="seconds in [0, 30, 60, 90, 120, 180]"
              :key="seconds"
              :aria-pressed="journal.live.freeRest === seconds"
              @click="emit('control', { kind: 'freeRest', seconds })"
            >
              {{ seconds ? clock(seconds) : t("Выкл.", "Off") }}
            </button>
          </div>
        </details>
        <small v-if="assisted(entry.id)">{{
          t(
            "Чем больше противовес, тем легче подтягиваться.",
            "More assistance makes each pull-up easier.",
          )
        }}</small>
        <div v-if="current" class="set-label">
          {{
            pending
              ? t("Подход ", "Set ") +
                (entry.sets.indexOf(pending) + 1) +
                " / " +
                entry.sets.length
              : t("Все подходы выполнены", "All sets complete")
          }}
        </div>
        <div
          v-for="(s, i) in entry.sets"
          :key="s.setId"
          :data-set-id="s.setId"
          :class="{ upcoming: pending?.setId === s.setId }"
        >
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
              :disabled="s.done || linkedSets.has(s.setId)"
              @click="emit('update', entry.entryId, s.setId, { side })"
            >
              {{ side === "left" ? t("Левая", "Left") : t("Правая", "Right") }}
            </button>
          </div>
          <div
            class="set"
            :class="{
              'reps-only': s.seconds !== undefined || repsOnly(entry.id),
            }"
          >
            <UiField
              v-if="s.seconds !== undefined"
              :label="weightLabel(entry.id)"
              mode="numeric"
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
                :model-value="s.weight"
                @update:model-value="
                  emit('update', entry.entryId, s.setId, { weight: $event })
                "
                :disabled="s.done"
              />
              <UiField
                :label="t('Повторы', 'Reps')"
                mode="numeric"
                :model-value="s.reps"
                @update:model-value="
                  emit('update', entry.entryId, s.setId, { reps: $event })
                "
                :disabled="s.done"
              /> </template
            ><button
              class="plain"
              :class="{ acid: s.done }"
              :disabled="!parseSet(entry.id, s)"
              :aria-pressed="s.done"
              :aria-label="t('Подход выполнен', 'Set complete') + ' ' + (i + 1)"
              @click="emit('update', entry.entryId, s.setId, { done: !s.done })"
            >
              <UiIcon name="check" />
            </button>
            <button
              class="plain"
              :aria-label="t('Удалить подход', 'Remove set') + ' ' + (i + 1)"
              @click="remove(entry.entryId, s)"
            >
              <UiIcon name="remove" />
            </button>
          </div>
          <SetEffort
            :set="s"
            :planned="linkedSets.has(s.setId)"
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
                ? t("Выберите сторону.", "Select a side.")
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
          journal.draft.length ||
          (journal.programs?.versions.length && !temporary)
            ? 'ghost'
            : 'primary'
        "
        icon="plus"
        @click="emit('catalog')"
        >{{ t("Добавить упражнение", "Add exercise") }}</UiButton
      >
      <template v-if="journal.draft.length">
        <small>{{
          t(
            "В историю попадут только подходы с галочкой.",
            "Only checked sets will appear in history.",
          )
        }}</small>
        <UiButton
          :variant="current && (pending || next) ? 'secondary' : 'primary'"
          :disabled="!ready"
          @click="complete"
          >{{ t("Завершить тренировку", "Finish workout") }}</UiButton
        >
      </template>
    </div>
  </div>
</template>
<style scoped>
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
  --thumb-width: 86px;
  --thumb-height: 86px;
}
.active .technique small {
  font: var(--type-label);
  text-transform: none;
}
.active article {
  padding-top: 4px;
  gap: 10px;
}
.set-label {
  font: var(--type-label);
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
.preset summary {
  font: var(--type-label);
  cursor: pointer;
  padding: 10px 0;
  color: var(--muted);
}
.preset button {
  min-height: 44px;
}
.next {
  justify-content: space-between;
  text-align: left;
  overflow-wrap: anywhere;
}
.next svg {
  flex: none;
}
.active article[inert] {
  opacity: 0.5;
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
.set {
  display: grid;
  grid-template-columns: 1.15fr 1fr 44px 44px;
  gap: 7px;
  align-items: end;
}
.set.reps-only {
  grid-template-columns: 1fr 44px 44px;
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
