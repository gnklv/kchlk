<script setup lang="ts">
import { retainCycleChoices } from "./reviewChoices";
import VariationOffer from "./VariationOffer.vue";
import { replacementKey } from "./replacementContext";
import BlockReview from "./BlockReview.vue";
import BlockPicker from "./BlockPicker.vue";
import BlockStatus from "./BlockStatus.vue";
import { blockStatus, type BlockLength } from "../domain/trainingBlock";
import { formatPlanDate } from "./formatPlanDate";
import VolumeEvidence from "./VolumeEvidence.vue";
import { computed, inject, ref, watch, nextTick } from "vue";
import { useToday } from "./useToday";
import {
  ceilingLabel,
  progressionLabels,
} from "../../training/progressionLabels";
import { title } from "../../catalog/catalog";
import { resultLabel } from "../../training/resultLabel";
import { t } from "../../preferences";
import type { Session } from "../../training/log";
import type { Sample } from "../../training/exerciseHistory";
import type { TrainingPreferences } from "../../profile/profile";
import type {
  ProgramCommand,
  ProgramInput,
  ProgramState,
  ProgramSlot,
} from "../domain/programState";
import { dose } from "./dose";
import CycleSummary from "./CycleSummary.vue";
import {
  canTemporarilyReduce,
  matchesDeload,
  nextCycle,
  cycleSelection,
  cycleVariation,
  proposedSlot,
} from "../nextCycle";
import UiButton from "../../ui/UiButton.vue";
import ProgramEditor from "./ProgramEditor.vue";
const props = defineProps<{
  state: ProgramState;
  sessions: Session[];
  preferences?: TrainingPreferences;
  disabled: boolean;
}>();
const emit = defineEmits<{
  command: [command: ProgramCommand];
  focusHeading: [];
}>();
const today = useToday();
const review = computed(() =>
  nextCycle(
    props.state,
    props.sessions,
    today.value,
    props.preferences?.gym?.id,
    props.preferences,
  ),
);
const accepted = ref<string[]>([]);
const editing = ref(false);
const restoring = ref(false);
const weeks = ref<BlockLength>();
const block = computed(() => review.value?.active.block);
const canStart = computed(
  () => !block.value || blockStatus(block.value, today.value).finished,
);
const permanent = ref(false);
const selectedReduction = computed(() =>
  review.value?.days.some((day) =>
    day.rows.some(
      (r) => r.reason === "reduce" && accepted.value.includes(r.slot.slotId),
    ),
  ),
);
const temporary = computed(
  () =>
    !!review.value &&
    !permanent.value &&
    canTemporarilyReduce(review.value, accepted.value),
);
const unload = computed(
  () =>
    !!review.value?.deload.length &&
    review.value.deload.length === accepted.value.length &&
    review.value.deload.every((id) => accepted.value.includes(id)),
);
const context = inject(replacementKey, undefined);
const vary = ref(false);
const variation = computed(() => {
  if (!review.value || !props.preferences) return;
  return cycleVariation(
    review.value,
    props.preferences,
    props.state,
    props.sessions,
    today.value,
    context?.value.favorites ?? new Set(),
  );
});
const changed = computed(
  () => !!weeks.value || accepted.value.length > 0 || vary.value,
);
function selectTemporary() {
  if (!review.value) return;
  accepted.value = accepted.value.filter((id) =>
    canTemporarilyReduce(review.value!, [id]),
  );
  permanent.value = false;
}
function toggleDeload() {
  if (!review.value) return;
  permanent.value = false;
  accepted.value = unload.value ? [] : [...review.value.deload];
}

const root = ref<HTMLElement>();
async function edit(value: boolean, restore = false) {
  const source = restoring.value ? "baseline" : "plan";
  restoring.value = restore;
  editing.value = value;
  await nextTick();
  if (value) return emit("focusHeading");
  const button = root.value?.querySelector<HTMLButtonElement>(
    `[data-editor="${source}"]:enabled`,
  );
  if (!button) return emit("focusHeading");
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: "center" });
}
function back() {
  if (!editing.value) return false;
  if (
    confirm(t("Вернуться без сохранения правок?", "Discard edits and return?"))
  )
    edit(false);
  return true;
}
defineExpose({ back, editing });
const initial = review.value;
const stale = computed(
  () =>
    !review.value ||
    review.value.active.revisionId !== initial?.active.revisionId ||
    review.value.cycle !== initial?.cycle,
);
watch(selectedReduction, (value) => {
  if (!value) permanent.value = false;
});
const reviewRequired = ref(false);
watch([review, variation], ([current, swap], [previous, oldSwap]) => {
  if (!previous || !current || stale.value) return;
  const kept = retainCycleChoices(
    previous,
    current,
    accepted.value,
    vary.value,
    oldSwap,
    swap,
  );
  if (!kept.invalidated) return;
  accepted.value = kept.accepted;
  vary.value = kept.vary;
  reviewRequired.value = true;
  nextTick(() => root.value?.closest("dialog")?.scrollTo(0, 0));
});
const selection = computed(
  () =>
    review.value &&
    cycleSelection(
      review.value,
      accepted.value,
      vary.value ? variation.value : undefined,
    ),
);
const plan = computed(() => selection.value?.preview);
const plateaus = computed(
  () =>
    review.value?.days.flatMap((day, i) =>
      day.rows.flatMap((row) =>
        row.plateau ? [{ day: i + 1, slot: row.slot, dates: row.plateau }] : [],
      ),
    ) ?? [],
);
function jumpToChange() {
  const target = root.value?.querySelector<HTMLInputElement>(
    "[data-recommendation]",
  );
  if (!target) return;
  const group = target.closest("details");
  if (group) group.open = true;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center" });
}
function fitSelection() {
  const fit = selection.value;
  if (!fit) return;
  accepted.value = fit.ids;
  vary.value = !!fit.swap;
}
const reasons = computed(() => ({
  ...progressionLabels(),
  addSet: t(
    "Три недели подряд все подходы оставляли больше повторов в запасе, чем планировалось. Можно добавить один подход.",
    "Every set had more reserve than planned for three weeks. Consider one additional set.",
  ),
  reduce: t(
    "Можно попробовать на один подход меньше. Остальные цели сохранятся.",
    "Try one fewer set while keeping other targets unchanged.",
  ),
  pain: t(
    "Отмечена боль. Пересмотрите упражнение перед повтором.",
    "Pain recorded. Review this exercise before repeating.",
  ),
  feedback: t(
    "Для сравнения укажите целевой RIR, запас и наличие боли в каждом подходе.",
    "Set a target RIR and log reserve and pain for each set.",
  ),
  missing: t(
    "Нет сопоставимых подходов по плану.",
    "No matching planned sets.",
  ),
  first: t(
    "Для сравнения нужны два завершённых цикла подряд.",
    "Two consecutive completed cycles are needed.",
  ),
  changed: t(
    "Вес, план или условия изменились.",
    "Load, plan or conditions changed.",
  ),
  unsupported: t(
    "Оставьте цель или скорректируйте её вручную.",
    "Keep this target or edit it manually.",
  ),
  keep: t("Сохраните текущий диапазон.", "Keep the current range."),
  partial: t("Тренировка завершена частично.", "Workout partially completed."),
  skipped: t("День пропущен.", "Skipped day."),
  station: t("Проверьте метку тренажёра.", "Check the machine label."),
}));
function result(sample: Sample, slot: ProgramSlot) {
  const details = sample.sets
    .map((s) => {
      const side =
        s.side === "left"
          ? t("Л ", "L ")
          : s.side === "right"
            ? t("П ", "R ")
            : "";
      return (
        side +
        resultLabel(slot.exerciseId, s) +
        (s.rir !== undefined ? " (RIR " + s.rir + ")" : "")
      );
    })
    .join(" · ");
  return [sample.station, details].filter(Boolean).join(" · ");
}
function save(input?: ProgramInput) {
  const current = review.value;
  if (!current || stale.value || props.disabled || reviewRequired.value) return;
  if (input && !editing.value && selection.value?.blocked) return;
  const lighter = !!input && !editing.value && temporary.value;
  if (input && lighter && !matchesDeload(current, input, accepted.value))
    return;
  emit(
    "command",
    input
      ? {
          kind: "advance",

          ...(lighter ? { deload: true as const } : {}),
          baseId: current.active.revisionId,
          cycle: current.cycle,
          input: weeks.value ? { ...input, blockWeeks: weeks.value } : input,
        }
      : { kind: "repeat", revisionId: current.active.revisionId },
  );
}
</script>
<template>
  <div class="stack" ref="root">
    <p role="alert" v-if="stale">
      {{
        t(
          "План изменился. Откройте цикл заново.",
          "Plan changed. Reopen the cycle.",
        )
      }}
    </p>
    <template v-else-if="review && plan && selection">
      <section v-if="reviewRequired">
        <p role="alert">
          {{
            editing
              ? t(
                  "Рекомендации изменились. Ваши ручные правки сохранены в редакторе. Проверьте упражнения и нагрузку перед созданием цикла.",
                  "Recommendations changed. Your edits are still in the editor. Review exercises and targets before creating the cycle.",
                )
              : t(
                  "Журнал обновился. Некоторые выбранные изменения больше недоступны. Проверьте оставшиеся перед сохранением.",
                  "The journal changed. Some selections are no longer available. Review the remaining changes before saving.",
                )
          }}
        </p>
        <UiButton variant="secondary" @click="reviewRequired = false">{{
          t("План проверен", "I reviewed the plan")
        }}</UiButton>
      </section>
      <ProgramEditor
        :state
        v-if="editing"
        :initial="{
          ...(restoring && review.baseline ? review.baseline : plan),
          blockWeeks: weeks,
        }"
        :draft="[]"
        :sessions
        :preferences
        :disabled="disabled || reviewRequired"
        next-cycle
        @save="save"
      />
      <template v-else>
        <strong
          >{{ review.active.name }} · {{ t("Цикл", "Cycle") }}
          {{ review.cycle + 1 }}</strong
        >
        <BlockPicker v-if="canStart" v-model="weeks" :renew="!!block" />
        <BlockStatus v-else-if="block" :block :today />
        <details v-if="review.blockWeeks?.length && review.blockResults">
          <summary>
            {{ t("По неделям", "By week") }} · {{ t("Полностью", "Completed") }}
            {{ review.blockResults.completed }} · {{ t("Частично", "Partial") }}
            {{ review.blockResults.partial }}
          </summary>
          <BlockReview :weeks="review.blockWeeks" />
        </details>
        <BlockReview
          v-if="review.adjustment"
          :adjustment="review.adjustment"
          @jump="jumpToChange"
        />
        <section
          v-if="block && review.volume.current !== review.volume.initial"
        >
          <strong
            >{{ t("Подходы за цикл", "Sets per cycle") }} ·
            {{ review.volume.initial }} → {{ review.volume.current }}</strong
          >
          <small>{{
            t(
              "Исходный план и текущий. Каждая сторона считается отдельно.",
              "Original and current plan. Each side counts separately.",
            )
          }}</small>
          <p v-if="review.volume.atLimit">
            {{
              t(
                "Объём уже вырос. Прежде чем добавлять подходы, пересмотрите план и восстановление.",
                "Volume has increased. Review your plan and recovery before adding sets.",
              )
            }}
          </p>
          <p v-else-if="review.volume.addedInBlock && !review.active.deload">
            {{
              t(
                "В этом блоке объём уже увеличили. Сохраните его до следующего блока.",
                "Volume already increased in this block. Keep it steady until the next block.",
              )
            }}
          </p>
        </section>

        <VariationOffer
          v-if="variation"
          :change="variation"
          :disabled
          v-model="vary"
        />
        <section v-if="review.baseline">
          <strong>{{ t("После разгрузки", "After the deload") }}</strong>
          <p>
            {{
              t(
                "Можно оставить текущий объём или открыть прежний план и проверить цели перед возвратом.",
                "Keep the current volume or open the previous plan to review targets before returning.",
              )
            }}
          </p>
          <UiButton
            variant="secondary"
            :disabled
            data-editor="baseline"
            @click="edit(true, true)"
            >{{ t("Проверить прежний план", "Review previous plan") }}</UiButton
          >
          <UiButton
            v-if="!changed && !reviewRequired"
            variant="ghost"
            :disabled
            @click="save(plan)"
            >{{
              t(
                "Сохранить сниженный объём в плане",
                "Keep reduced volume in plan",
              )
            }}</UiButton
          >
        </section>
        <section v-if="review.deload.length">
          <strong>{{ t("Возможна разгрузка", "Consider a deload") }}</strong>
          <p>
            {{
              t(
                "В двух циклах подряд на разных занятиях запас был ниже цели, а оценки нагрузки или самочувствия указывали на трудности.",
                "Across different workouts in two cycles, reserve fell below target alongside high effort or low readiness.",
              )
            }}
          </p>
          <small>{{
            t(
              "На один подход меньше в каждом отмеченном упражнении. Выбор заменит другие правки. Срок можно выбрать внизу.",
              "One fewer set per flagged exercise. This replaces other selections. Choose how long the change lasts below.",
            )
          }}</small>
          <button
            class="pill"
            type="button"
            :aria-pressed="unload"
            @click="toggleDeload"
          >
            {{
              unload
                ? t("Отменить разгрузку", "Undo deload")
                : t("Выбрать разгрузку", "Select deload")
            }}
            · {{ review.deload.length }}
          </button>
        </section>
        <details v-if="plateaus.length" class="plateau">
          <summary>
            {{ t("Возможное плато", "Possible plateau") }} ·
            {{ plateaus.length }}
          </summary>
          <p>
            {{
              t(
                "Четыре цикла подряд совпали вес, повторы и запас в каждом подходе. Проверьте технику и отдых перед изменением цели.",
                "Load, reps and reserve matched set for set over four cycles. Review technique and rest before changing targets.",
              )
            }}
          </p>
          <div v-for="item in plateaus" :key="item.slot.slotId">
            <strong
              >{{ t("День", "Day") }} {{ item.day }} ·
              {{ title(item.slot.exerciseId) }}</strong
            >
            <small>{{
              item.dates.map((d) => formatPlanDate(d)).join(" · ")
            }}</small>
          </div>
        </details>
        <small>{{
          t(
            "Отметьте нужные изменения. Остальные цели сохранятся.",
            "Select changes to apply. Other targets stay the same.",
          )
        }}</small>
        <details
          class="day"
          v-for="(day, i) in review.days"
          :key="day.dayId"
          :open="
            !!(
              review.minuteLimit &&
              selection.days[i]!.after > review.minuteLimit
            ) ||
            day.rows.some(
              (r) =>
                r.reviewRest ||
                !['keep', 'first', 'skipped', 'missing', 'partial'].includes(
                  r.reason,
                ),
            ) ||
            !!(variation && variation.day === i)
          "
        >
          <summary>
            <span class="row">
              <b>{{ t("День", "Day") }} {{ i + 1 }}</b
              ><small
                >≈ {{ selection.days[i]!.after
                }}<template v-if="review.minuteLimit">
                  / {{ review.minuteLimit }}</template
                >
                {{ t("мин", "min") }}</small
              >
            </span>
          </summary>
          <p
            v-if="
              review.minuteLimit &&
              selection.days[i]!.after > review.minuteLimit
            "
          >
            {{ t("Сверх лимита", "Over budget") }} · +{{
              selection.days[i]!.after - review.minuteLimit
            }}
            {{ t("мин", "min") }}
          </p>
          <p v-if="day.rows.some((row) => row.reviewRest)">
            {{
              t(
                "Три тренировки подряд не хватало повторов в конце. Более длинные паузы не помещаются в лимит. Пересмотрите нагрузку в редакторе или выделите больше времени в профиле.",
                "Final sets fell short three times and longer rests exceed your time budget. Review the prescription in the editor or allow more time in your profile.",
              )
            }}
          </p>
          <article v-for="(r, j) in day.rows" :key="r.slot.slotId">
            <strong
              >{{ title(r.slot.exerciseId)
              }}<template
                v-if="vary && variation?.day === i && variation.index === j"
              >
                → {{ title(variation.to) }}</template
              ></strong
            >
            <small>{{ dose(r.slot) }}</small>
            <details v-if="r.current?.sets.length">
              <summary>
                {{ t("Результаты", "Results") }} ·
                {{
                  r.current.sets.map((s) => s.reps ?? s.seconds).join(" / ") +
                  (r.slot.load === "duration" ? t(" с", " s") : "")
                }}
              </summary>
              <small v-if="r.prior"
                >{{ t("Цикл", "Cycle") }} {{ review.cycle - 1 }} ·
                {{ result(r.prior, r.slot) }}</small
              >
              <small
                >{{ t("Цикл", "Cycle") }} {{ review.cycle }} ·
                {{ result(r.current, r.slot) }}</small
              >
            </details>
            <VolumeEvidence
              v-if="r.evidence"
              :rows="r.evidence"
              :target="r.slot.targetRir!"
            />
            <p
              v-if="
                !r.plateau &&
                temporary &&
                ['raise', 'check', 'rest', 'addSet'].includes(r.reason)
              "
            >
              {{
                t(
                  "В разгрузочном цикле цель остаётся прежней.",
                  "Target unchanged for the deload.",
                )
              }}
            </p>
            <p
              v-else-if="r.reason === 'feedback' && r.slot.load === 'duration'"
            >
              {{
                t(
                  "Для сравнения отметьте наличие боли в каждом подходе.",
                  "Record whether each hold was painful to compare sessions.",
                )
              }}
            </p>
            <p v-else-if="r.reason === 'check'">
              {{
                ceilingLabel(
                  r.slot.exerciseId,
                  r.current?.sets[0]?.assistanceKg,
                )
              }}
            </p>
            <p v-else-if="r.reason === 'raise' && r.slot.load === 'duration'">
              {{ reasons.raiseTime }}
            </p>
            <p v-else-if="r.restTrade">
              {{
                t(
                  "Три тренировки подряд последний подход был ниже цели. Чтобы увеличить отдых в пределах лимита, можно убрать один подход. Это изменит план следующих циклов.",
                  "The final set fell short three times. Removing one set makes room for longer rest. This updates future cycles.",
                )
              }}
            </p>
            <p v-else-if="r.reviewRest">
              {{
                t(
                  "Проверьте число подходов и отдых вручную.",
                  "Review sets and rest manually.",
                )
              }}
            </p>
            <p v-else-if="!r.plateau">{{ reasons[r.reason] }}</p>
            <label
              v-if="
                (!temporary &&
                  !r.reviewRest &&
                  ['raise', 'rest', 'addSet'].includes(r.reason)) ||
                r.reason === 'reduce'
              "
            >
              <input
                type="checkbox"
                :data-recommendation="
                  review.adjustment?.slot.slotId === r.slot.slotId
                    ? ''
                    : undefined
                "
                v-model="accepted"
                :value="r.slot.slotId"
              />
              <span class="context"
                >{{ t("День", "Day") }} {{ i + 1 }} ·
                {{ title(r.slot.exerciseId) }} ·
              </span>
              <span v-if="r.restTrade"
                >{{ t("Подходы", "Sets") }} {{ r.slot.sets }} →
                {{ proposedSlot(r).sets }} · {{ t("Отдых", "Rest") }}
                {{ r.slot.restSeconds }} → {{ proposedSlot(r).restSeconds }}
                {{ t("с", "s") }}</span
              >
              <span v-else>{{
                r.reason === "reduce" || r.reason === "addSet"
                  ? t("Подходы", "Sets") +
                    " · " +
                    r.slot.sets +
                    " → " +
                    proposedSlot(r).sets
                  : r.reason === "raise"
                    ? (r.slot.load === "duration"
                        ? t("Минимум, с", "Minimum, s")
                        : t("Минимум повторов", "Min reps")) +
                      " · " +
                      r.slot.min +
                      " → " +
                      proposedSlot(r).min!
                    : t("Отдых", "Rest") +
                      " · " +
                      r.slot.restSeconds +
                      " → " +
                      proposedSlot(r).restSeconds +
                      t(" с", " s")
              }}</span>
            </label>
            <small
              v-if="
                selection.deferred.has(r.slot.slotId) ||
                (vary &&
                  !selection.swap &&
                  variation?.day === i &&
                  variation.index === j)
              "
            >
              {{
                t(
                  "Не помещается в лимит при текущем выборе.",
                  "Does not fit the time budget with these selections.",
                )
              }}
            </small>
          </article>
        </details>
        <section v-if="changed" aria-live="polite">
          <CycleSummary :review :selection :weeks :today />
          <template v-if="selection.blocked">
            <p>
              {{
                t(
                  "Снимите часть изменений или оставьте только те, что помещаются в лимит. Текущий отдых не сократится.",
                  "Deselect some changes or keep only those that fit. Existing rest intervals will stay intact.",
                )
              }}
            </p>
            <template v-for="(day, i) in selection.days" :key="i">
              <p v-if="day.after > day.fitted">
                {{ t("День", "Day") }} {{ i + 1 }} · {{ day.after }} →
                {{ day.fitted }} {{ t("мин", "min") }}
              </p>
            </template>
            <UiButton variant="secondary" :disabled @click="fitSelection">{{
              selection.ids.length || selection.swap
                ? t(
                    "Оставить изменения в пределах лимита",
                    "Keep changes that fit",
                  )
                : t("Снять выбранные изменения", "Deselect changes")
            }}</UiButton>
          </template>
          <fieldset v-if="selectedReduction && !review.active.deload">
            <legend>{{ t("Снижение объёма", "Reduced volume") }}</legend>
            <label
              ><input
                type="radio"
                name="volume"
                :checked="temporary"
                @change="selectTemporary"
              />{{ t("На один цикл", "One cycle") }}</label
            >
            <label
              ><input
                type="radio"
                name="volume"
                :checked="!temporary"
                @change="permanent = true"
              />{{ t("Внести в план", "Update plan") }}</label
            >
            <p>
              {{
                temporary
                  ? t(
                      "После цикла можно проверить прежний план и вернуть объём. Вес не меняется автоматически.",
                      "Review the previous plan after this cycle to restore volume. Weights never change automatically.",
                    )
                  : t(
                      "Изменения сохранятся в следующих циклах. Разгрузка на один цикл оставит только сокращения подходов.",
                      "Changes carry forward. Choosing one cycle keeps only the set reductions.",
                    )
              }}
            </p>
          </fieldset>
        </section>
        <small>{{
          t(
            "После создания цикла выберите даты тренировок.",
            "Choose workout dates after creating the cycle.",
          )
        }}</small>
        <UiButton
          v-if="changed"
          :disabled="disabled || selection.blocked || reviewRequired"
          icon="check"
          @click="save(plan)"
          >{{
            temporary
              ? weeks
                ? t("Блок с разгрузкой", "Block with deload")
                : t("Создать разгрузочный цикл", "Create deload cycle")
              : weeks
                ? t("Создать блок", "Create block")
                : t("Применить и создать цикл", "Apply and create cycle")
          }}
          <template v-if="weeks">
            · {{ weeks }} {{ t("нед.", "wk") }}</template
          ></UiButton
        >
        <UiButton
          v-if="!temporary"
          :disabled
          variant="secondary"
          data-editor="plan"
          @click="edit(true)"
          >{{ t("Изменить план", "Edit plan") }}</UiButton
        >
        <UiButton
          :disabled="disabled || reviewRequired"
          v-if="!changed"
          variant="primary"
          icon="reset"
          @click="save()"
          >{{
            review.baseline
              ? t("Повторить разгрузку", "Repeat deload")
              : t("Повторить без изменений", "Repeat unchanged")
          }}</UiButton
        >
      </template>
    </template>
  </div>
</template>
<style scoped>
.context {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.day {
  padding: 0 14px;
  background: var(--panel);
  border-radius: var(--radius);
}
.day[open] {
  padding-bottom: 14px;
}
.day > summary {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 50px;
}
.day > summary::after {
  content: "+";
  font-size: 20px;
}
.day[open] > summary::after {
  content: "−";
}
.day .row {
  flex: 1;
  flex-wrap: wrap;
}
label:focus-within {
  outline: 2px solid var(--text);
  outline-offset: 3px;
}
fieldset {
  border: 0;
  min-width: 0;
  padding: 0;
  margin: 14px 0 0;
}
legend {
  padding: 0;
  font: var(--type-label);
}
fieldset label {
  min-height: 44px;
}
.plateau {
  border-inline-start: 3px solid var(--indicator);
  padding-left: 10px;
  margin-top: 10px;
}
.pill {
  margin-top: 8px;
}

.stack {
  grid-template-columns: minmax(0, 1fr);
}
section {
  padding: 14px;
  border-radius: var(--radius);
  background: var(--panel);
}
.row {
  justify-content: space-between;
}
b {
  font: var(--type-action);
}
article {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
strong,
small {
  display: block;
}
small {
  margin-top: 4px;
}
summary,
label {
  cursor: pointer;
  font: var(--type-label);
  padding: 10px 0;
}
summary {
  font-size: 13px;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  margin-top: 10px;
  background: var(--bg);
  border-radius: 10px;
}
label:has(:checked) {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
input {
  width: 20px;
  height: 20px;
  accent-color: var(--text);
  flex: none;
}
p {
  font-size: 14px;
  line-height: 1.4;
  margin-top: 6px;
}
</style>
