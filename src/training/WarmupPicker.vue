<script setup lang="ts">
import type { Gym } from "../profile/gyms";
import { computed, ref } from "vue";
import { manifests } from "../exercises/library";
import { t, locale } from "../preferences";
import { title, weightLabel } from "../catalog/catalog";
import PlateInventory from "./PlateInventory.vue";
import UiField from "../ui/UiField.vue";
import UiIcon from "../ui/UiIcon.vue";
import UiButton from "../ui/UiButton.vue";
import { requiresSide, type Entry } from "./log";
import {
  calculateWarmup,
  canWarmUp,
  defaultPairs,
  kg,
  validPairs,
  warmupKind,
  type WarmupRow,
  type Ramp,
} from "./warmup";
const props = defineProps<{
  gym?: Gym;
  replacement?: boolean;
  entry: Entry;
  disabled: boolean;
}>();
const emit = defineEmits<{ add: [rows: WarmupRow[], weight?: number] }>();
const kind = computed(() => warmupKind(props.entry.id));
const barbell = computed(() => kind.value === "totalBarbell");
const ez = computed(() =>
  manifests[props.entry.id].supports.some((s) => s === "ezBar"),
);
const canAdd = computed(() => canWarmUp(props.entry));
const dialog = ref<HTMLDialogElement>();

const open = ref(false);
const target = ref("");
const unit = ref("");
const pairs = ref([...defaultPairs]);
const ramp = ref<Ramp>("short");
const fill = ref(false);
const number = (n: number) =>
  n.toLocaleString(locale.value, { maximumFractionDigits: 3 });
const key = computed(() => "kchlk.load." + (ez.value ? "ez" : kind.value));
function show() {
  target.value =
    props.entry.sets.find((s) => !s.warmup && !s.done && s.weight)?.weight ??
    props.entry.sets.find((s) => !s.warmup)?.weight ??
    "";
  unit.value = barbell.value
    ? ez.value
      ? ""
      : "20"
    : kind.value === "perDumbbell"
      ? "2"
      : "5";
  pairs.value = [...defaultPairs];
  fill.value = false;
  const gym = props.gym;
  if (gym && kind.value) {
    unit.value = gym.loads[ez.value ? "ez" : kind.value];
    pairs.value = [...gym.pairs];
  } else
    try {
      const saved = localStorage.getItem(key.value);
      if (saved && kg(saved)) unit.value = saved;
      const stock = JSON.parse(
        localStorage.getItem("kchlk.platePairs") ?? "null",
      );
      if (validPairs(stock)) pairs.value = stock;
    } catch {
      /* Device preferences are optional. */
    }
  open.value = true;
  dialog.value?.showModal();
  dialog.value?.scrollTo(0, 0);
}
function close() {
  open.value = false;
  if (props.gym) return;
  try {
    if (kg(unit.value)) localStorage.setItem(key.value, unit.value);
    if (barbell.value && validPairs(pairs.value))
      localStorage.setItem("kchlk.platePairs", JSON.stringify(pairs.value));
  } catch {
    /* Calculation is available without persistent storage. */
  }
}
const result = computed(() => {
  if (!open.value) return;
  const weight = kg(target.value),
    size = kg(unit.value);
  if (!weight || !size) return;
  return calculateWarmup(
    weight,
    barbell.value ? { bar: size, pairs: pairs.value } : { step: size },
    ramp.value,
  );
});
const exceedsWork = computed(() => {
  const first = kg(props.entry.sets[0]?.weight ?? "");
  return !!first && (result.value?.rows?.at(-1)?.weight ?? 0) >= first;
});
const name = computed(() =>
  props.replacement && canAdd.value
    ? t("Рассчитать разминку заново", "Recalculate warm-up")
    : barbell.value
      ? canAdd.value
        ? t("Разминка и диски", "Warm-up and plates")
        : t("Диски на штангу", "Plate calculator")
      : t("Разминочные подходы", "Warm-up sets"),
);
function sideText(side: number[]) {
  if (!side.length) return t("Без дисков", "Empty bar");
  return (
    [...new Set(side)]
      .map((size) => {
        const count = side.filter((s) => s === size).length;
        return (count > 1 ? count + " × " : "") + number(size);
      })
      .join(" + ") + t(" кг", " kg")
  );
}
function add() {
  const rows = result.value?.rows;
  if (props.disabled || exceedsWork.value || !canAdd.value || !rows?.length)
    return;
  emit(
    "add",
    rows.map(({ weight, reps }) => ({ weight, reps })),
    fill.value ? kg(target.value) : undefined,
  );
  dialog.value?.close();
}
</script>
<template>
  <button
    v-if="canAdd || barbell"
    class="plain opener"
    type="button"
    :disabled
    aria-haspopup="dialog"
    @click="show"
  >
    <UiIcon name="workout" />{{ name }}<UiIcon name="right" />
  </button>
  <Teleport to="body">
    <dialog class="drawer loads" ref="dialog" :aria-label="name" @close="close">
      <header>
        <h2>{{ name }}</h2>
        <button
          class="round"
          type="button"
          :aria-label="t('Закрыть', 'Close')"
          @click="dialog?.close()"
        >
          <UiIcon name="close" />
        </button>
      </header>
      <template v-if="open">
        <strong>{{ title(entry.id) }}</strong>
        <small v-if="replacement && canAdd">{{
          t(
            "Укажите рабочий вес для нового упражнения. Выполненная разминка останется в журнале.",
            "Enter the working load for the new exercise. Completed warm-ups stay in the log.",
          )
        }}</small>
        <small v-if="gym"
          >{{ gym.name }} ·
          {{
            t(
              "Изменения только для этого расчёта",
              "Changes apply to this calculation only",
            )
          }}</small
        >
        <div class="fields">
          <UiField
            v-model="target"
            mode="decimal"
            :label="t('Рабочий вес', 'Working load')"
          />
          <UiField
            v-model="unit"
            mode="decimal"
            :label="
              barbell
                ? ez
                  ? t('EZ-гриф, кг', 'EZ bar, kg')
                  : t('Гриф, кг', 'Bar, kg')
                : t('Шаг, кг', 'Step, kg')
            "
          />
        </div>
        <small
          >{{ weightLabel(entry.id)
          }}<template v-if="barbell">
            ·
            {{
              t(
                "Вес замков включите в вес грифа.",
                "Include collars in bar weight.",
              )
            }}</template
          ></small
        >
        <small v-if="!kg(unit) || (target && !kg(target))" role="status">{{
          t("Введите вес от 0,001 до 1000 кг.", "Enter 0.001 to 1000 kg.")
        }}</small>
        <PlateInventory v-if="barbell" v-model="pairs" />
        <template v-if="result?.nearby">
          <p>
            {{
              t(
                "Такой вес недоступен с этими настройками. Выберите другой вес для расчёта.",
                "This load is unavailable with these settings. Choose another for the calculation.",
              )
            }}
          </p>
          <div class="wrap">
            <button
              type="button"
              class="pill"
              v-for="n in result.nearby"
              :key="n"
              @click="target = String(n)"
            >
              {{ number(n) }} {{ t("кг", "kg") }}
            </button>
          </div>
        </template>
        <template v-if="result?.work">
          <section class="plates" v-if="barbell">
            <div class="line">
              <strong>{{ t("На каждую сторону", "On each side") }}</strong><b
                >{{ number(result.work.weight) }}
                {{ t("кг всего", "kg total") }}</b
              >
            </div>
            <div class="sleeve" aria-hidden="true">
              <i
                v-for="(n, i) in result.work.side"
                :key="i"
                :style="{
                  height: 22 + Math.sqrt(n) * 9 + 'px',
                  width: 9 + n * 0.68 + 'px',
                }"
              />
            </div>
            <strong>{{ sideText(result.work.side) }}</strong>
          </section>
          <template v-if="canAdd">
            <div class="wrap">
              <button
                v-for="mode in ['short', 'gradual'] as const"
                :key="mode"
                type="button"
                class="pill"
                :aria-pressed="ramp === mode"
                @click="ramp = mode"
              >
                {{ mode === "short" ? "40 / 80 %" : "40 / 60 / 80 %" }}
              </button>
            </div>
            <small
              >{{
                t(
                  "Проценты от рабочего веса с округлением вниз.",
                  "Percent of working load, rounded down.",
                )
              }}<template v-if="barbell">
                {{
                  t(" Минимум — гриф.", " Minimum is the empty bar.")
                }}</template
              ></small
            >
            <p v-if="!result.rows.length">
              {{
                t(
                  "Нет доступного веса легче рабочего для этой схемы.",
                  "No lighter load available for this ramp.",
                )
              }}
            </p>
            <template v-else>
              <div class="line" v-if="barbell">
                <small>{{ t("Вес × повторы", "Load × reps") }}</small><small>{{
                  t("На сторону", "Per side")
                }}</small>
              </div>
              <div
                class="warm-row line"
                v-for="row in result.rows"
                :key="row.weight"
              >
                <strong
                  >{{ number(row.weight) }} {{ t("кг", "kg") }} ×
                  {{ row.reps }}</strong
                ><small v-if="barbell">{{ sideText(row.side) }}</small>
              </div>
              <small v-if="requiresSide(entry.id)">{{
                t(
                  "Каждый подход добавится для обеих сторон.",
                  "Each set will be added for both sides.",
                )
              }}</small>
              <label class="fill" v-if="entry.sets[0]?.weight === ''"
                ><input type="checkbox" v-model="fill" />{{
                  t("В первый рабочий подход", "Fill the first work set")
                }}
                · {{ number(result.work.weight) }} {{ t("кг", "kg") }}</label
              >
              <small
                v-else-if="
                  kg(entry.sets[0]?.weight ?? '') !== result.work.weight
                "
                >{{
                  t(
                    "Вес в рабочих подходах останется прежним.",
                    "Existing work sets will keep their load.",
                  )
                }}</small
              >
              <small v-if="exceedsWork" role="alert">{{
                t(
                  "Разминка должна быть легче первого рабочего подхода. Проверьте вес.",
                  "Warm-up loads must be below the first work set. Check the weight.",
                )
              }}</small>
              <UiButton
                :disabled="disabled || exceedsWork"
                @click="add"
                icon="plus"
                >{{ t("Добавить разминку", "Add warm-up") }}</UiButton
              >
            </template>
          </template>
        </template>
      </template>
    </dialog>
  </Teleport>
</template>
<style scoped>
.opener {
  justify-self: start;
  font-size: 13px;
}
.loads {
  padding: 0 16px calc(18px + env(safe-area-inset-bottom));
  box-sizing: border-box;
  max-height: 95dvh;
  overscroll-behavior: contain;
}
header,
.line,
.fill {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
header {
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
  padding: 12px 0;
}
h2 {
  font: var(--type-action);
  text-transform: uppercase;
  margin: 0;
}
.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 14px 0 8px;
}
.plates {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 12px;
}
small {
  display: block;
  margin: 6px 0;
}
.fill {
  cursor: pointer;
  font: var(--type-label);
  padding: 12px 0;
}
.plates,
.wrap {
  margin: 8px 0;
}
.plates b {
  font: var(--type-label);
}
.sleeve {
  display: flex;
  align-items: center;
  padding: 0 12px;
  gap: 2px;
  min-height: 66px;
  overflow-x: auto;
  background: linear-gradient(var(--muted), var(--muted)) left center / 100% 9px
    no-repeat;
}
.sleeve i {
  flex: none;
  background: var(--text);
  border-radius: 4px;
}
.sleeve i:first-child {
  background: var(--accent);
  box-shadow: var(--outline);
}
.warm-row {
  padding: 5px 0;
  border-bottom: 1px solid var(--border);
}
.warm-row small {
  text-align: right;
}
.warm-row strong {
  flex: none;
}
.fill {
  justify-content: start;
}
.fill input {
  width: 20px;
  height: 20px;
  accent-color: var(--text);
  flex: none;
}
.loads :deep(.primary) {
  width: 100%;
  margin-top: 10px;
}
</style>
