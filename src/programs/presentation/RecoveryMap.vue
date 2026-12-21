<script setup lang="ts">
import { computed, ref, watch, nextTick } from "vue";
import type { Session } from "../../training/log";
import type { ProgramState } from "../domain/programState";
import { localDate, shiftDate } from "../domain/calendar";
import { dailyWork } from "../domain/recovery";
import { title } from "../../catalog/catalog";
import {
  loadSources,
  recoveryMap,
  type RegionLoad,
} from "../domain/recoveryMap";
import { formatPlanDate } from "./formatPlanDate";
import { muscleLabel, recoveryRule, workloadText } from "./recoveryText";
import { useToday } from "./useToday";
import { t } from "../../preferences";
import UiIcon from "../../ui/UiIcon.vue";
import LoadFigure from "./LoadFigure.vue";

const props = defineProps<{
  sessions: Session[];
  programs?: ProgramState;
  woman: boolean;
  at?: number;
}>();
const today = useToday();
const drawer = ref<HTMLDialogElement>();
const visible = ref(false);
const selected = ref(today.value);
const focus = ref<number>();
const from = computed(() =>
  props.sessions.reduce((first, s) => {
    const date = localDate(new Date(s.finishedAt));
    return date < first ? date : first;
  }, today.value),
);
const until = computed(() => shiftDate(today.value, 3));
const start = computed(() => {
  const anchor = shiftDate(selected.value, -3);
  const end = shiftDate(until.value, -6);
  return anchor < from.value && from.value <= end
    ? from.value
    : anchor > end
      ? end
      : anchor;
});
const dates = computed(() =>
  Array.from({ length: 7 }, (_, i) => shiftDate(start.value, i)),
);
const days = computed(() =>
  dailyWork(
    props.sessions,
    props.programs,
    shiftDate(start.value, -2),
    dates.value[6]! < today.value ? dates.value[6]! : today.value,
  ),
);
const rows = computed(() =>
  recoveryMap(days.value, selected.value, today.value),
);
const displayed = computed(() =>
  rows.value.filter(
    (_, index) => focus.value === undefined || focus.value === index,
  ),
);
const active = computed(() =>
  focus.value === undefined ? undefined : rows.value[focus.value],
);
const sources = computed(() =>
  active.value ? loadSources(active.value, props.sessions, props.programs) : [],
);
function pick(row: RegionLoad) {
  const i = rows.value.indexOf(row);
  focus.value = focus.value === i ? undefined : i;
}
watch(rows, () => (focus.value = undefined));
watch(focus, async (index) => {
  if (index === undefined) return;
  await nextTick();
  drawer.value?.querySelector(".sources")?.scrollIntoView({ block: "nearest" });
});
function choose(date: string) {
  selected.value = date;
}
async function open() {
  selected.value =
    props.at === undefined ? today.value : localDate(new Date(props.at));
  visible.value = true;
  await nextTick();
  drawer.value?.showModal();
  drawer.value?.scrollTo(0, 0);
}
</script>
<template>
  <button class="plain load-map" aria-haspopup="dialog" @click="open">
    <UiIcon name="person" />{{ t("Карта нагрузки", "Muscle map")
    }}<UiIcon name="right" />
  </button>
  <dialog
    class="drawer map"
    :aria-label="t('Карта нагрузки', 'Muscle map')"
    ref="drawer"
    @close="
      visible = false;
      focus = undefined;
    "
  >
    <template v-if="visible">
      <header class="row">
        <h2>{{ t("Карта нагрузки", "Muscle map") }}</h2>
        <button
          class="round"
          :aria-label="t('Закрыть', 'Close')"
          @click="drawer?.close()"
        >
          <UiIcon name="close" />
        </button>
      </header>
      <div class="row">
        <button
          class="round"
          :aria-label="t('Предыдущий день', 'Previous day')"
          :disabled="selected <= from"
          @click="choose(shiftDate(selected, -1))"
        >
          <UiIcon name="back" />
        </button>
        <button
          class="plain current"
          :aria-label="t('Перейти к сегодняшней дате', 'Go to today')"
          @click="choose(today)"
        >
          {{
            formatPlanDate(selected, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })
          }}
          <span v-if="selected === today">· {{ t("Сегодня", "Today") }}</span
          ><UiIcon v-else name="reset" />
        </button>
        <button
          class="round"
          :aria-label="t('Следующий день', 'Next day')"
          :disabled="selected >= until"
          @click="choose(shiftDate(selected, 1))"
        >
          <UiIcon name="right" />
        </button>
      </div>
      <div class="strip">
        <button
          class="pill"
          v-for="date in dates"
          :key="date"
          :data-map-date="date"
          :aria-pressed="selected === date"
          :disabled="date < from"
          @click="choose(date)"
        >
          {{ formatPlanDate(date, { weekday: "short" })
          }}<strong>{{ Number(date.slice(-2)) }}</strong
          ><i v-if="days.has(date)" />
        </button>
      </div>
      <div class="figures">
        <LoadFigure
          v-for="back in [false, true]"
          :key="Number(back)"
          :woman
          :back
          :rows="displayed"
          @pick="pick"
          :date="selected"
        />
      </div>
      <div class="legend">
        <span><i />{{ t("Нагрузка", "Logged work") }}</span
        ><span
          ><i class="pause" />{{ t("Расчётная пауза", "Rest estimate") }}</span
        >
      </div>
      <div aria-live="polite">
        <div v-if="active" class="sources">
          <button class="plain" @click="focus = undefined">
            {{ muscleLabel(active.muscle) }}<UiIcon name="close" />
          </button>
          <small v-for="source in sources" :key="source.id"
            >{{ title(source.id) }} · {{ t("подходы", "sets") }}
            {{
              active.side === "both" && source.left !== source.right
                ? t("Л ", "L ") +
                  source.left +
                  t(" / П ", " / R ") +
                  source.right
                : active.side === "right"
                  ? source.right
                  : source.left
            }}</small
          >
        </div>
        <small v-if="!rows.length">{{
          t(
            "По журналу на эту дату нет нагрузки или расчётных пауз.",
            "No logged load or estimated rest for this date.",
          )
        }}</small>
        <button
          type="button"
          v-for="(r, i) in rows"
          :key="r.muscle + r.side"
          class="plain muscle"
          :aria-pressed="focus === i"
          @click="focus = focus === i ? undefined : i"
        >
          <i :class="{ pause: r.date !== selected }" />
          <span
            >{{ muscleLabel(r.muscle)
            }}{{
              r.side === "both"
                ? ""
                : r.side === "left"
                  ? t(" · слева", " · left")
                  : t(" · справа", " · right")
            }}
            <small
              >{{ formatPlanDate(r.date) }} · {{ workloadText(r.work) }}</small
            ></span
          >
          <span
            ><small>{{ t("Автоплан с", "Plan from") }}</small
            >{{ formatPlanDate(r.next) }}</span
          >
        </button>
      </div>
      <details>
        <summary>{{ t("Как читать карту", "How to read the map") }}</summary>
        <small
          >{{
            t(
              "Нажмите на мышцу на модели или в списке, чтобы увидеть упражнения. Цвет показывает область на теле. Для глубоких мышц расположение условное. Учитываем только записанные рабочие подходы до выбранной даты включительно.",
              "Tap a muscle on the model or list to see contributing exercises. Highlights are schematic, especially for deeper muscles. Only work sets logged through the selected day are included.",
            )
          }}
          {{ recoveryRule() }}</small
        >
      </details>
    </template>
  </dialog>
</template>
<style scoped>
.sources {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 0 12px 12px;
  margin-bottom: 8px;
}
.sources button {
  width: 100%;
  justify-content: space-between;
  text-align: left;
}
.sources small {
  display: block;
}
.strip button:disabled,
.map .round:disabled {
  opacity: 0.42;
  cursor: default;
}
.load-map {
  display: flex;
  width: 100%;
  padding: 10px 14px;
  gap: 10px;
  background: var(--panel);
  border-radius: var(--radius);
  margin: 12px 0 18px;
  min-height: 52px;
}
.load-map svg:last-child {
  margin-left: auto;
}
.map {
  --load: #ff632d;
  padding: 0 var(--gutter) calc(18px + env(safe-area-inset-bottom));
  max-height: 92dvh;
  overflow-wrap: anywhere;
}
.row {
  justify-content: space-between;
}
header {
  padding: 12px 0 6px;
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
}
h2 {
  font-size: clamp(23px, 7vw, 32px);
}
.map .current {
  background: none;
  color: var(--text);
  font-size: 13px;
}
.strip {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
  margin: 10px 0;
}
.strip button {
  padding: 5px 0 10px;
  border-radius: 9px;
  position: relative;
  display: grid;
  gap: 2px;
  justify-items: center;
  text-transform: uppercase;
}
.strip strong {
  font: var(--type-action);
}
.strip button[aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
}
i {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--load);
  box-shadow: var(--outline);
  flex: none;
}
.strip i {
  position: absolute;
  bottom: 3px;
  width: 6px;
  height: 6px;
  box-shadow: none;
}
.pause {
  background: var(--accent);
}
.figures,
.legend,
.legend span {
  display: flex;
  align-items: center;
  justify-content: center;
}
.figures {
  background: var(--panel);
  border-radius: var(--radius);
}
.figures svg {
  width: 50%;
  height: clamp(210px, 34dvh, 330px);
}
.legend {
  gap: 20px;
  padding: 12px 0;
  font: var(--type-label);
  font-size: 12px;
}
.legend span {
  gap: 5px;
}
.muscle {
  width: 100%;
  padding: 10px 6px;
  text-align: left;
  gap: 10px;
  border-top: 1px solid var(--border);
}
.muscle small {
  display: block;
  font-size: 12px;
}
.muscle span:last-child {
  margin-left: auto;
  text-align: right;
  flex: none;
}
.muscle[aria-pressed="true"] {
  background: var(--selected);
  box-shadow: inset 3px 0 var(--text);
}
summary {
  cursor: pointer;
  padding: 14px 0;
  font: var(--type-label);
}
</style>
