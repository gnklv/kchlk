<script setup lang="ts">
import { timingText } from "./timingText";
import { computed, ref, nextTick, watch } from "vue";
import { starterOptions, type Support } from "../starterPrograms";
import { title } from "../../catalog/catalog";
import {
  emptyProfile,
  equipment,
  goals,
  levels,
  type TrainingPreferences,
} from "../../profile/profile";
import { label } from "../../profile/labels";
import { t } from "../../preferences";
import { timed, requiresSide, type Session } from "../../training/log";
import type { ProgramInput } from "../domain/programState";
import UiButton from "../../ui/UiButton.vue";
import UiSegments from "../../ui/UiSegments.vue";
import UiIcon from "../../ui/UiIcon.vue";
const props = defineProps<{
  preferences?: TrainingPreferences;
  sessions: Session[];
  disabled: boolean;
}>();
const emit = defineEmits<{ apply: [input: ProgramInput] }>();
const defaults = () => props.preferences ?? emptyProfile().training;
const settings = ref({ ...defaults(), gear: [...defaults().gear] });
const frequency = ref(3);
const unavailable = ref<Support[]>([]);
const chosen = ref<string>();
const confirmed = ref(false);
const dialog = ref<HTMLDialogElement>();
const options = computed(() =>
  starterOptions(
    { ...settings.value, days: frequency.value },
    props.sessions,
    unavailable.value,
  ),
);
const list = computed(() => options.value.filter((o) => !o.distance));
const supports = computed(() => [
  ...new Set(
    list.value.filter((o) => !o.missing.length).flatMap((o) => o.supports),
  ),
]);
function toggleSupport(id: Support) {
  unavailable.value = unavailable.value.includes(id)
    ? unavailable.value.filter((x) => x !== id)
    : [...unavailable.value, id];
}
const selected = computed(() => list.value.find((o) => o.id === chosen.value));
const supportNames = computed<Partial<Record<Support, string>>>(() => ({
  flatBench: t("Горизонтальная скамья", "Flat bench"),
  rack: t("Стойки", "Rack"),
  pulldownStation: t("Верхний блок", "Lat pulldown station"),
  lowRowStation: t("Горизонтальный блок", "Low row station"),
  barPad: t("Накладка на гриф", "Bar pad"),
  seatedCurlStation: t("Сгибание ног сидя", "Seated leg curl station"),
  lowPulley: t("Нижний блок", "Low pulley"),
  ankleCuff: t("Манжета на лодыжку", "Ankle cuff"),
  sledStation: t("Наклонный жим ногами", "Incline leg press"),
  chestFlyStation: t("Бабочка", "Chest fly station"),
}));
function choose(id?: string) {
  chosen.value = id;
  confirmed.value = false;
  nextTick(() => dialog.value?.scrollTo(0, 0));
}
function open() {
  const p = defaults();
  settings.value = { ...p, gear: [...p.gear] };
  unavailable.value = [];
  frequency.value = Math.min(4, Math.max(2, p.days));
  choose();
  dialog.value?.showModal();
}
function toggle(item: TrainingPreferences["gear"][number]) {
  const gear = settings.value.gear;
  settings.value.gear = gear.includes(item)
    ? gear.filter((g) => g !== item)
    : [...gear, item];
}
function back() {
  if (chosen.value) choose();
  else dialog.value?.close();
}
watch(selected, () => (confirmed.value = false));
function apply() {
  const item = selected.value;
  if (props.disabled || !item || item.blocked || !confirmed.value) return;
  dialog.value?.close();
  emit("apply", {
    name: t(...item.title) + " · " + label(settings.value.goal),
    days: item.days.map(({ slots }) => ({ slots })),
  });
}
</script>
<template>
  <UiButton :disabled icon="list" @click="open">{{
    t("Готовые программы", "Starter programs")
  }}</UiButton>
  <dialog
    class="drawer starters"
    ref="dialog"
    aria-labelledby="starter-title"
    @cancel.prevent="back"
  >
    <header class="row">
      <h2 id="starter-title">
        {{
          selected
            ? t(...selected.title)
            : t("Готовые программы", "Starter programs")
        }}
      </h2>
      <button
        type="button"
        class="round"
        :aria-label="selected ? t('Назад', 'Back') : t('Закрыть', 'Close')"
        @click="back"
      >
        <UiIcon :name="selected ? 'back' : 'close'" />
      </button>
    </header>
    <div class="stack" v-if="!selected">
      <details class="settings">
        <summary>
          {{ label(settings.goal) }} · {{ label(settings.level)
          }}<small>{{
            settings.gear.map(label).join(" · ") ||
            t("Выберите инвентарь", "Select equipment")
          }}</small>
        </summary>
        <div
          v-for="field in ['goal', 'level'] as const"
          :key="field"
          class="wrap"
        >
          <button
            type="button"
            class="pill"
            v-for="item in field === 'goal' ? goals : levels"
            :key="item"
            :aria-pressed="settings[field] === item"
            @click="Object.assign(settings, { [field]: item })"
          >
            {{ label(item) }}
          </button>
        </div>
        <div class="wrap">
          <button
            type="button"
            class="pill"
            v-for="g in equipment"
            :key="g"
            :aria-pressed="settings.gear.includes(g)"
            @click="toggle(g)"
          >
            {{ label(g) }}
          </button>
        </div>
        <small>{{
          t(
            "Изменения действуют только для этого подбора.",
            "Changes here only affect this preview.",
          )
        }}</small>
      </details>
      <UiSegments
        v-model="frequency"
        :label="t('Тренировок в неделю', 'Days per week')"
        :options="
          [2, 3, 4].map((value) => ({
            value,
            label: value + t(' дня', ' days'),
          }))
        "
      />
      <details v-if="supports.length || unavailable.length" class="settings">
        <summary>
          {{ t("Чего нет в зале?", "Unavailable equipment")
          }}<small v-if="unavailable.length">{{
            unavailable.map((k) => supportNames[k] ?? k).join(" · ")
          }}</small>
        </summary>
        <div class="wrap">
          <button
            type="button"
            class="pill"
            v-for="k in new Set([...supports, ...unavailable])"
            :key="k"
            :aria-pressed="unavailable.includes(k)"
            @click="toggleSupport(k)"
          >
            {{ supportNames[k] ?? k }}
          </button>
        </div>
        <small>{{
          t(
            "Отметьте то, чего нет. Настройки действуют до закрытия подбора.",
            "Select missing items. These exclusions reset when you close the picker.",
          )
        }}</small>
      </details>
      <small v-if="preferences"
        >{{ t("В профиле", "Profile") }} · {{ preferences.days }} ×
        {{ settings.minutes }} {{ t("мин", "min") }} ·
        {{ label(settings.priority) }}</small
      >
      <small v-if="settings.days < 2 || settings.days > 4">{{
        t(
          "Пока доступны шаблоны на 2–4 дня. Число дней можно изменить в редакторе.",
          "Templates cover 2–4 days. Adjust the number of days in the editor.",
        )
      }}</small>
      <small v-if="!list.some((p) => !p.blocked)">{{
        t(
          "Нет совпадений. Проверьте инвентарь выше или выберите другое число дней.",
          "No matches. Review equipment above or try a different frequency.",
        )
      }}</small>
      <button
        type="button"
        class="card"
        v-for="item in list"
        :key="item.id"
        :disabled="item.blocked"
        @click="choose(item.id)"
      >
        <span class="row"
          ><b>{{ t(...item.title) }}</b
          ><UiIcon v-if="!item.blocked" name="right"
        /></span>
        <small>{{ item.gear.map(label).join(" · ") }}</small>
        <small v-if="item.missing.length"
          >{{ t("Не выбрано", "Missing") }} ·
          {{ item.missing.map(label).join(", ") }}</small
        >
        <small v-if="item.absent.length"
          >{{ t("Недоступно", "Unavailable") }} ·
          {{ item.absent.map((k) => supportNames[k] ?? k).join(", ") }}</small
        >
        <small v-if="item.pain.length"
          >{{
            t("Боль за последние 4 тренировки", "Pain in the last 4 workouts")
          }}
          · {{ item.pain.map(title).join(", ") }}</small
        >
        <span class="time" v-if="!item.blocked"
          >{{ item.days.map((d) => d.minutes).join(" / ") }}
          {{ t("мин", "min") }}
          <span v-if="item.minutes > settings.minutes">{{
            t("Дольше лимита", "Over budget")
          }}</span></span
        >
      </button>
      <small>{{
        t(
          "Шаблоны для самостоятельного выбора. Экспертная проверка ещё не завершена.",
          "Choose a template to review. Specialist review is pending.",
        )
      }}</small>
    </div>
    <div v-else class="stack">
      <p>{{ label(settings.goal) }} · {{ label(settings.level) }}</p>
      <small>{{
        t(
          "Рабочие подходы × повторы или секунды. RIR — сколько повторов оставить в запасе. Вес выберите самостоятельно.",
          "Work sets × reps or seconds. RIR is reps left in reserve. Choose loads yourself.",
        )
      }}</small>
      <details class="settings">
        <summary>
          {{ t("Как рассчитано время", "How time is estimated") }}
        </summary>
        <small>{{ timingText() }}</small>
      </details>
      <p v-if="selected.minutes > settings.minutes">
        {{
          t(
            "Некоторые дни дольше лимита. Измените объём в редакторе.",
            "Some days exceed your time budget. Adjust the work in the editor.",
          )
        }}
      </p>
      <section v-for="(day, i) in selected.days" :key="i">
        <div class="row">
          <b>{{ t("День", "Day") }} {{ i + 1 }}</b
          ><b>≈ {{ day.minutes }} {{ t("мин", "min") }}</b>
        </div>
        <div class="line" v-for="s in day.slots" :key="s.exerciseId">
          <span
            >{{ title(s.exerciseId)
            }}<small
              >{{ t("Отдых", "Rest") }} {{ s.restSeconds }} {{ t("с", "s")
              }}<template v-if="s.targetRir">
                · RIR {{ s.targetRir }}</template
              ></small
            ></span
          >
          <strong
            >{{ s.sets }} × {{ s.min }}–{{ s.max
            }}{{ timed(s.exerciseId) ? t(" с", " s") : ""
            }}<small v-if="requiresSide(s.exerciseId)">{{
              t("на сторону", "per side")
            }}</small></strong
          >
        </div>
      </section>
      <div class="settings">
        <b>{{ t("Что понадобится", "Equipment checklist") }}</b>
        <p>
          {{
            [
              ...selected.gear.map(label),
              ...selected.supports.map((k) => supportNames[k] ?? k),
            ].join(" · ")
          }}
        </p>
        <label
          ><input type="checkbox" v-model="confirmed" />{{
            t("Всё оборудование доступно", "I have this equipment")
          }}</label
        >
      </div>
      <small>{{
        t(
          "Шаблон ещё не проверен специалистом. Проверьте упражнения и нагрузку перед сохранением.",
          "Specialist review is pending. Review exercises and workload before saving.",
        )
      }}</small>
      <UiButton
        :disabled="disabled || !confirmed || selected.blocked"
        @click="apply"
        >{{ t("Открыть в редакторе", "Open in editor") }}</UiButton
      >
      <UiButton variant="secondary" @click="back">{{
        t("К списку программ", "Back to programs")
      }}</UiButton>
    </div>
  </dialog>
</template>
<style scoped>
.starters {
  padding: 0 var(--gutter) calc(20px + env(safe-area-inset-bottom));
  max-height: 92dvh;
  overflow-wrap: anywhere;
}
.stack {
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
header {
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
  padding: 12px 0;
}
h2 {
  font-size: clamp(21px, 6vw, 28px);
}
.row,
.line {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}
.settings,
.card,
section {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 14px;
}
.card {
  font: inherit;
  text-align: left;
  border: 1px solid var(--border);
  color: inherit;
  cursor: pointer;
}
.card:disabled {
  background: transparent;
  color: var(--muted);
  cursor: default;
}
b {
  font: var(--type-action);
}
small {
  display: block;
  margin-top: 4px;
}
.time {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  font: var(--type-label);
  margin-top: 10px;
}
.time span {
  color: var(--muted);
  font-size: 12px;
}
summary,
label {
  font: var(--type-label);
  cursor: pointer;
}
.wrap,
.settings p {
  margin: 12px 0;
}
.pill[aria-pressed="true"] {
  background: var(--text);
  color: var(--bg);
}
label {
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 44px;
}
input {
  width: 22px;
  height: 22px;
  accent-color: var(--text);
  flex: none;
}
.line {
  padding-top: 10px;
  margin-top: 10px;
  border-top: 1px solid var(--border);
  font: var(--type-label);
}
strong {
  white-space: nowrap;
  text-align: right;
}
</style>
