<script setup lang="ts">
import { t } from "../preferences";
import { computed } from "vue";
import type { SquatDynamics } from "../exercises/domain/squatDynamics";
import { barbellSquatRepetition as squat } from "../exercises/domain/barbellSquat";
import type { BicepsDynamics } from "../exercises/domain/bicepsDynamics";
import {
  dumbbellBicepsCurlRepetition as rep,
  getDumbbellBicepsCurlPose,
} from "../exercises/domain/dumbbellBicepsCurl";
import { torqueColour } from "../exercises/illustration/torqueColour";

const props = defineProps<{
  state: BicepsDynamics | SquatDynamics;
  cycle: number;
}>();
defineEmits<{ seek: [cycle: number] }>();
const curlLabels = computed(() => ({
  bottom: t("Нижняя точка", "Bottom position"),
  shortening: t("Бицепс укорачивается", "Biceps shortening"),
  top: t("Верхняя точка", "Top position"),
  lengthening: t("Бицепс удлиняется", "Biceps lengthening"),
}));
// Locate the horizontal forearm independently on the two easing curves.
function horizontal(returning: boolean) {
  let low = returning ? rep.turnaround : 0;
  let high = returning ? 1 : rep.turnaround;
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    const { down } = getDumbbellBicepsCurlPose(rep.sample(mid).progress);
    if (down > 0 !== returning) low = mid;
    else high = mid;
  }
  return Math.round((low + high) * 500) / 1000;
}
const curlFrames = computed(() => [
  { title: t("Внизу", "Bottom"), cycle: 0 },
  {
    title: t("Пик на подъёме", "Peak on the way up"),
    cycle: horizontal(false),
  },
  { title: t("Вверху", "Top"), cycle: rep.turnaround },
  {
    title: t("Пик на спуске", "Peak on the way down"),
    cycle: horizontal(true),
  },
]);
const squatLabels = computed(() => ({
  top: t("Верхняя точка", "Top position"),
  lengthening: t("Удлинение при спуске", "Lengthening on descent"),
  bottom: t("Нижняя точка", "Bottom position"),
  shortening: t("Укорочение при подъёме", "Shortening on ascent"),
}));
// Both squat easing curves pass through 50% depth halfway through each phase.
const squatFrames = computed(() => [
  { title: t("Вверху", "Top"), cycle: 0 },
  { title: t("Середина спуска", "Mid-descent"), cycle: squat.turnaround / 2 },
  { title: t("Внизу", "Bottom"), cycle: squat.turnaround },
  {
    title: t("Середина подъёма", "Mid-ascent"),
    cycle: (1 + squat.turnaround) / 2,
  },
]);
const isSquat = computed(() => "glutes" in props.state);
const meters = computed(() => {
  const state = props.state;
  return "glutes" in state
    ? [
        { title: t("Колено", "Knee"), value: state.quadriceps.relativeTorque },
        {
          title: t("Тазобедренный сустав", "Hip joint"),
          value: state.glutes.relativeTorque,
        },
      ]
    : [
        {
          title: t("Момент силы гантели", "Dumbbell torque"),
          value: state.relativeTorque,
        },
      ];
});
const gradient = `linear-gradient(to right,${torqueColour(0)},${torqueColour(0.5)},${torqueColour(1)})`;
</script>

<template>
  <section
    class="dynamics"
    :aria-label="
      isSquat
        ? t('Динамика приседа', 'Squat dynamics')
        : t('Динамика бицепса', 'Biceps dynamics')
    "
  >
    <div class="moment">
      <strong>{{ (isSquat ? squatLabels : curlLabels)[state.phase] }}</strong>
      <div class="meters">
        <div v-for="{ value, title } in meters" :key="title" class="meter">
          <span>{{ title }}</span>
          <div class="scale" :style="{ background: gradient }">
            <span :style="{ left: value * 100 + '%' }" />
          </div>
          <b>{{ Math.round(value * 100) }}%</b>
        </div>
      </div>
    </div>
    <div
      class="pair"
      role="group"
      :aria-label="t('Точки повторения', 'Key positions')"
    >
      <button
        v-for="f in isSquat ? squatFrames : curlFrames"
        :key="f.cycle"
        :aria-pressed="
          Math.abs(cycle - f.cycle) < 0.0005 || (cycle === 1 && f.cycle === 0)
        "
        @click="$emit('seek', f.cycle)"
      >
        {{ f.title }}
      </button>
    </div>
    <p v-if="!isSquat">
      {{
        t(
          "Цвет показывает момент силы гантели относительно локтя. 100% — предплечье горизонтально. Активацию мышцы не измеряем.",
          "Color shows the torque of the dumbbell about the elbow. It reaches 100% when the forearm is horizontal. Muscle activation is not measured.",
        )
      }}
    </p>
    <p v-else>
      {{
        t(
          "Шкалы показывают момент силы тяжести штанги без учёта веса тела. У каждого сустава свой максимум за повторение (100%). Активацию мышц не измеряем.",
          "The scales show torque from the weight of the barbell alone. Each joint has its own peak torque for the rep (100%). Muscle activation is not measured.",
        )
      }}
    </p>
  </section>
</template>

<style scoped>
.dynamics {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px 24px;
  align-items: center;
  margin: 18px 0;
  font-size: 14px;
}
.moment {
  display: flex;
  gap: 20px;
  align-items: center;
  justify-content: space-between;
}
.meters {
  display: grid;
  gap: 6px;
}
.meter {
  display: grid;
  grid-template-columns: 1fr clamp(90px, 10vw, 156px) 4ch;
  align-items: center;
  gap: 12px;
}
.meter b {
  text-align: right;
}
.scale {
  height: 8px;
  position: relative;
  border-radius: 10px;
}
.scale span {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  border: 2px solid var(--surface);
  box-shadow: 0 0 0 1px var(--indicator);
  background: var(--accent);
  border-radius: 50%;
  width: 12px;
  height: 12px;
}
p {
  grid-column: 1/-1;
  margin: 0;
}
@media (max-width: 1150px) {
  .dynamics {
    grid-template-columns: 1fr;
  }
  .pair {
    justify-self: start;
  }
  .moment {
    justify-content: start;
    flex-wrap: wrap;
    gap: 10px 22px;
  }
}
@media (max-width: 700px) {
  .dynamics {
    font-size: 13px;
    margin: 12px 0;
  }
  .pair {
    justify-self: stretch;
    display: grid;
    grid-template-columns: 1fr 1fr;
    border-radius: 18px;
  }
  .pair button {
    white-space: normal;
  }
  .meters {
    width: 100%;
  }
  .meter {
    grid-template-columns: min(45%, 150px) 1fr 4ch;
  }
}
</style>
