<script setup lang="ts">
import { computed, ref } from "vue";
import MuscleWeek from "./MuscleWeek.vue";
import type { CreditChange } from "../muscleWeek";
import { groups } from "../../catalog/catalog";
import { t } from "../../preferences";
import UiIcon from "../../ui/UiIcon.vue";
import type { weekOverview } from "../weekOverview";
const props = defineProps<{
  week: ReturnType<typeof weekOverview>;
  limit?: number;
  expanded?: boolean;
  editable?: boolean;
}>();
defineEmits<{ jump: [index: number]; classify: [change: CreditChange] }>();
const open = ref(!!props.expanded);
const toggle = ref<HTMLButtonElement>();
const scale = computed(() =>
  Math.max(
    1,
    props.limit ?? 0,
    ...props.week.days.map((d) => d.estimate?.minutes ?? 0),
  ),
);
function reveal() {
  open.value = true;
  toggle.value?.focus({ preventScroll: true });
  toggle.value?.scrollIntoView({ block: "start" });
}
defineExpose({ reveal });
</script>
<template>
  <div class="overview">
    <button
      ref="toggle"
      class="top"
      type="button"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span
        >{{ t("Обзор недели", "Week overview") }}
        <small
          >{{ week.attempts }} {{ t("подх.", "sets") }} · ≈ {{ week.minutes }}
          {{ t("мин", "min")
          }}{{ week.incomplete ? t(" · Черновик", " · Draft") : "" }}</small
        ></span
      >
      <UiIcon name="right" />
    </button>
    <div v-if="open" class="body">
      <button
        type="button"
        v-for="(day, i) of week.days"
        :key="i"
        class="line"
        @click="$emit('jump', i)"
      >
        <span>{{ t("День", "Day") }} {{ i + 1 }}</span>
        <span class="rail" aria-hidden="true">
          <i
            :style="{
              width: (100 * (day.estimate?.minutes ?? 0)) / scale + '%',
            }"
          />
          <b
            v-if="limit && limit < scale"
            :style="{ left: (100 * limit) / scale + '%' }"
          />
        </span>
        <span v-if="day.estimate"
          >{{ day.estimate.attempts }} {{ t("подх.", "sets") }} ·
          {{ day.estimate.minutes }} {{ t("мин", "min") }}
          <small class="over" v-if="day.extra"
            >+{{ day.extra }}
            {{ t("мин сверх плана", "min over budget") }}</small
          >
          <small v-if="day.incomplete">{{
            t("Не заполнен", "Incomplete")
          }}</small></span
        >
        <span v-else>{{ t("Заполнить", "Complete") }}</span>
        <UiIcon name="right" />
      </button>
      <small v-if="week.incomplete">{{
        t(
          "Сумма по заполненным упражнениям. Дни с ошибками в расчёте пропущены.",
          "Totals include selected exercises. Days without a valid estimate are omitted.",
        )
      }}</small>
      <MuscleWeek
        v-if="week.muscles.length"
        :rows="week.muscles"
        :editable
        @classify="$emit('classify', $event)"
      />
      <details v-if="week.groups.length">
        <summary>
          {{ t("Подходы по разделам каталога", "Sets by catalog group") }}
        </summary>
        <div v-for="[group, count] in week.groups" :key="group" class="group">
          <span>{{ t(groups[group][0], groups[group][1]) }}</span><span>{{
            count
          }}</span>
        </div>
        <small>{{
          t(
            "Каждый подход отнесён к одному разделу. Стороны считаются отдельно. Вклад отдельных мышц не оценивается.",
            "Each set belongs to one catalog group. Sides count separately. Individual muscle contributions are not estimated.",
          )
        }}</small>
      </details>
    </div>
  </div>
</template>
<style scoped>
.overview {
  container-type: inline-size;
  background: var(--panel);
  border-radius: var(--radius);
  padding: 0 12px;
}
button {
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 8px;
  min-height: 48px;
  padding: 7px 0;
  text-align: left;
  font: var(--type-label);
}
.top {
  font: var(--type-action);
  padding-block: 12px;
  scroll-margin-top: 80px;
}
.top[aria-expanded="true"] svg {
  transform: rotate(90deg);
}
small {
  display: block;
  font: var(--type-label);
  font-weight: 400;
  font-size: 13px;
  color: var(--muted);
  margin-top: 3px;
}
.line,
details {
  border-top: 1px solid var(--border);
}
.line {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr) 9em 16px;
}
@container (width < 17em) {
  .line {
    grid-template-columns: 1fr auto 16px;
  }
  .rail {
    grid-row: 2;
    grid-column: 1 / -1;
  }
}
.line svg {
  width: 16px;
  flex: none;
}
.line > span:nth-child(3) {
  text-align: right;
}
.rail {
  height: 10px;
  transform: skew(-19deg);
  background: var(--border);
  position: relative;
}
i {
  display: block;
  height: 100%;
  background: var(--accent);
  box-shadow: var(--outline);
}
b {
  position: absolute;
  inset-block: -3px;
  width: 2px;
  background: var(--text);
  box-shadow: 0 0 0 1px var(--bg);
}
.over {
  color: var(--error);
}
summary {
  font: var(--type-label);
  cursor: pointer;
  padding: 14px 0;
}
.group {
  display: flex;
  justify-content: space-between;
  font: var(--type-label);
  padding: 4px 0;
}
details[open],
.body > small {
  padding-bottom: 12px;
}
</style>
