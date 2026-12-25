<script setup lang="ts">
import type { GymRef } from "../profile/gyms";
import TrainingTrends from "./TrainingTrends.vue";
import PersonalRecords from "./PersonalRecords.vue";
import { personalRecords } from "./personalRecords";
import ProgressCard from "./ProgressCard.vue";
import ExercisePicker from "../catalog/ExercisePicker.vue";
import HistoryPager from "./HistoryPager.vue";
import { nextTick, ref, computed, watch } from "vue";
import { locale, t } from "../preferences";
import { title, weightLabel, sideLabel } from "../catalog/catalog";
import { requiresSide, repsOnly, type Session, type Journal } from "./log";
import { isExerciseId, type ExerciseId } from "../exercises/library";
import UiIcon from "../ui/UiIcon.vue";
const props = defineProps<{
  journal: Journal;
  gym?: GymRef;
  only?: ExerciseId;
}>();
defineEmits<{
  open: [id: ExerciseId];
  repeat: [session: Session];
  summary: [session: Session];
}>();
function partnerName(session: Session, id: string) {
  const partner = session.entries.find((e) =>
    e.sets.some((s) => s.setId === id),
  );
  return partner && isExerciseId(partner.id) ? title(partner.id) : partner?.id;
}
const trends = ref<InstanceType<typeof TrainingTrends>>();
const sessions = computed(() => props.journal.sessions);
const selection = ref<ExerciseId>();
watch(
  () => sessions.value[0]?.id,
  () => {
    selection.value = undefined;
  },
);
const ids = computed(() => [
  ...new Set(
    sessions.value.flatMap((s) =>
      s.entries.map((e) => e.id).filter(isExerciseId),
    ),
  ),
]);
const selected = computed(
  () =>
    props.only ??
    (selection.value && ids.value.includes(selection.value)
      ? selection.value
      : ids.value[0]),
);
const bests = computed(() =>
  selected.value ? personalRecords(sessions.value, selected.value).best : [],
);
const setElements = new Map<string, HTMLElement>();
function bindSet(id: string, el: unknown) {
  if (el instanceof HTMLElement) setElements.set(id, el);
  else setElements.delete(id);
}
const dates = computed(
  () =>
    new Intl.DateTimeFormat(locale.value, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
);
const weights = computed(
  () => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 10 }),
);
const records = computed(() =>
  sessions.value.filter((s) =>
    props.only ? s.entries.some((e) => e.id === props.only) : s.entries.length,
  ),
);
const size = 10;
const page = ref(0);
watch([() => props.only, () => records.value[0]?.id], () => {
  page.value = 0;
});
const offset = computed(
  () =>
    Math.min(
      page.value,
      Math.max(0, Math.ceil(records.value.length / size) - 1),
    ) * size,
);
const visible = computed(() =>
  records.value.slice(offset.value, offset.value + size),
);
function entries(session: Session) {
  return props.only
    ? session.entries.filter((e) => e.id === props.only)
    : session.entries;
}
const first = ref<HTMLElement>();
function bindDate(index: number, element: unknown) {
  if (index === 0)
    first.value = element instanceof HTMLElement ? element : undefined;
}
async function turn(delta: number) {
  page.value = offset.value / size + delta;
  await nextTick();
  first.value?.focus({ preventScroll: true });
  first.value?.scrollIntoView({ block: "start" });
}
async function reveal(id: string) {
  const index = records.value.findIndex((s) =>
    entries(s).some((e) => e.sets.some((set) => set.setId === id)),
  );
  if (index < 0) return;
  trends.value?.close();
  page.value = Math.floor(index / size);
  await nextTick();
  const set = setElements.get(id);
  set?.focus({ preventScroll: true });
  set?.scrollIntoView({ block: "center" });
}
defineExpose({ reveal });
</script>
<template>
  <TrainingTrends
    ref="trends"
    v-if="!only && journal.sessions.length"
    :journal
    @reveal="reveal"
    @summary="$emit('summary', $event)"
  />
  <div class="stack progress" v-if="selected">
    <template v-if="!only"
      ><h2>{{ t("Прогресс", "Progress") }}</h2>
      <ExercisePicker
        :options="ids"
        :value="selected"
        :label="t('Упражнение', 'Exercise')"
        @pick="selection = $event"
    /></template>
    <PersonalRecords :key="selected" :items="bests" @reveal="reveal" />
    <ProgressCard :gym :journal :id="selected" />
  </div>
  <p v-if="!records.length">
    {{
      t(
        "Здесь появятся результаты завершённых тренировок.",
        "Completed workouts will appear here.",
      )
    }}
  </p>
  <HistoryPager :offset :size :total="records.length" @turn="turn" />
  <section v-for="(s, i) in visible" :key="s.id ?? s.finishedAt">
    <div class="row stamp">
      <b tabindex="-1" :ref="(el) => bindDate(i, el)">{{
        dates.format(s.finishedAt)
      }}</b><button v-if="!only" class="pill" @click="$emit('summary', s)">
        {{ t("Итоги", "Summary") }}<UiIcon name="right" />
      </button>
    </div>
    <small v-if="s.entries[0]?.gym">{{ s.entries[0].gym.name }}</small>
    <small v-if="!only && s.note" class="comment">{{ s.note }}</small>
    <small class="ratings" v-if="s.readiness || s.exertion">{{
      [
        s.readiness
          ? t("Самочувствие", "Readiness") + " " + s.readiness + "/5"
          : "",
        s.exertion ? t("Нагрузка", "Effort") + " " + s.exertion + "/10" : "",
      ]
        .filter(Boolean)
        .join(" · ")
    }}</small>
    <small v-if="s.program" class="program-link"
      >{{ s.program.name }} · {{ t("День", "Day") }} {{ s.program.dayNumber }} ·
      {{ t("Версия", "Version") }} {{ s.program.version
      }}{{ s.program.partial ? t(" · Частично", " · Partial") : "" }}</small
    >
    <div
      v-for="entry in entries(s)"
      :key="entry.entryId"
      :data-entry-id="entry.entryId"
    >
      <button
        class="plain"
        v-if="!only && isExerciseId(entry.id)"
        @click="isExerciseId(entry.id) && $emit('open', entry.id)"
      >
        {{ title(entry.id) }}<UiIcon name="right" />
      </button>
      <strong v-else-if="!isExerciseId(entry.id)"
        >{{ t("Архив", "Archived") }} · {{ entry.id }}</strong
      >
      <small v-if="entry.sets[0]?.seconds !== undefined"
        ><template v-if="isExerciseId(entry.id) && requiresSide(entry.id)"
          >{{ sideLabel(entry.id) }} · </template
        >{{ t("Удержание", "Hold") }}</small
      ><small v-else-if="repsOnly(entry.id)">{{ t("Повторы", "Reps") }}</small>
      <small v-else
        ><template v-if="isExerciseId(entry.id) && requiresSide(entry.id)"
          >{{ sideLabel(entry.id) }} · </template
        >{{
          isExerciseId(entry.id)
            ? weightLabel(entry.id)
            : entry.sets[0]?.assistanceKg !== undefined
              ? t("Противовес, кг", "Assistance, kg")
              : t("кг", "kg")
        }}
        × {{ t("повторы", "reps") }}</small
      >
      <small v-if="entry.station">{{ entry.station }}</small>
      <small v-if="entry.decision"
        >{{
          entry.decision.response === "repeat"
            ? t("Выбран прошлый вес", "Previous load selected")
            : entry.decision.response === "custom"
              ? t("Свой вес", "Custom load")
              : t("Подсказка отклонена", "Suggestion dismissed")
        }}
        · {{ entry.decision.chosen ?? entry.decision.baseline }}
        {{ t("кг", "kg") }}</small
      >
      <div class="wrap">
        <strong
          v-for="set in entry.sets"
          :key="set.setId"
          :data-set-id="set.setId"
          tabindex="-1"
          :ref="(el) => bindSet(set.setId, el)"
          ><template v-if="set.side || requiresSide(entry.id)"
            >{{
              set.side === "left"
                ? t("Левая", "Left")
                : set.side === "right"
                  ? t("Правая", "Right")
                  : t("Сторона неизвестна", "Unknown side")
            }}
            · </template
          ><template v-if="set.seconds !== undefined"
            >{{ set.seconds }} {{ t("с", "s") }}</template
          ><template v-else
            ><template v-if="!repsOnly(entry.id)"
              >{{ weights.format(set.assistanceKg ?? set.weight) }} × </template
            >{{ set.reps }}</template
          ><template v-if="set.pair">
            · {{ t("Суперсет", "Superset") }} ·
            {{ partnerName(s, set.pair) }}</template
          ><template v-if="set.drop">
            · {{ t("Дроп-сет", "Drop set") }}</template
          ><template v-if="set.warmup">
            · {{ t("Разминка", "Warm-up") }}</template
          ><template v-if="set.rir !== undefined"> · RIR {{ set.rir }}</template
          ><template v-if="set.pain !== undefined">
            ·
            {{
              set.pain ? t("Боль", "Pain") : t("Без боли", "No pain")
            }}</template
          ></strong
        >
      </div>
    </div>
    <button
      v-if="!only && s.entries.length"
      class="plain repeat"
      aria-haspopup="dialog"
      @click="$emit('repeat', s)"
    >
      <UiIcon name="copy" />{{ t("Повторить тренировку", "Repeat workout") }}
    </button>
  </section>
  <HistoryPager :offset :size :total="records.length" @turn="turn" />
</template>
<style scoped>
.comment {
  display: block;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin-block: 8px;
}
.repeat {
  width: 100%;
  margin-top: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.stamp {
  justify-content: space-between;
}
.stamp button {
  min-height: 44px;
}
.progress {
  max-width: 640px;
  gap: 10px;
}
.progress h2 {
  margin: 0;
  font-size: 22px;
}
.program-link {
  display: block;
  overflow-wrap: anywhere;
  margin-top: 6px;
}
section,
p {
  padding: 14px 0;
  border-bottom: 1px solid var(--border);
  margin-bottom: 12px;
}
button {
  text-align: left;
}
small {
  display: block;
  margin-block: 6px;
}
strong:focus {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
strong {
  background: var(--panel);
  padding: 7px 12px;
  border-radius: 8px;
}
</style>
