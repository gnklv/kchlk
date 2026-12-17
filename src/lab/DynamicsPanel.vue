<script setup lang="ts">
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
const curlLabels = {
  bottom: "Нижняя точка",
  shortening: "Бицепс укорачивается",
  top: "Верхняя точка",
  lengthening: "Бицепс удлиняется",
};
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
const curlFrames = [
  { title: "Внизу", cycle: 0 },
  { title: "Пик на подъёме", cycle: horizontal(false) },
  { title: "Вверху", cycle: rep.turnaround },
  { title: "Пик на спуске", cycle: horizontal(true) },
];
const squatLabels = {
  top: "Верхняя точка",
  lengthening: "Удлинение при спуске",
  bottom: "Нижняя точка",
  shortening: "Укорочение при подъёме",
};
// Both squat easing curves pass through 50% depth halfway through each phase.
const squatFrames = [
  { title: "Вверху", cycle: 0 },
  { title: "Середина спуска", cycle: squat.turnaround / 2 },
  { title: "Внизу", cycle: squat.turnaround },
  { title: "Середина подъёма", cycle: (1 + squat.turnaround) / 2 },
];
const isSquat = computed(() => "glutes" in props.state);
const meters = computed(() => {
  const state = props.state;
  return "glutes" in state
    ? [
        { title: "Колено", value: state.quadriceps.relativeTorque },
        { title: "Тазобедренный сустав", value: state.glutes.relativeTorque },
      ]
    : [{ title: "Момент силы гантели", value: state.relativeTorque }];
});
const gradient = `linear-gradient(to right,${torqueColour(0)},${torqueColour(0.5)},${torqueColour(1)})`;
</script>

<template>
  <section
    class="dynamics"
    :aria-label="isSquat ? 'Динамика приседа' : 'Динамика бицепса'"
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
    <div class="pair" role="group" aria-label="Точки повторения">
      <button
        v-for="f in isSquat ? squatFrames : curlFrames"
        :key="f.title"
        :aria-pressed="
          Math.abs(cycle - f.cycle) < 0.0005 || (cycle === 1 && f.cycle === 0)
        "
        @click="$emit('seek', f.cycle)"
      >
        {{ f.title }}
      </button>
    </div>
    <p v-if="!isSquat">
      Цвет показывает момент силы гантели относительно локтя. 100% — предплечье
      горизонтально. Активацию мышцы не измеряем.
    </p>
    <p v-else>
      Шкалы показывают момент силы тяжести штанги без учёта веса тела. У каждого
      сустава свой максимум за повторение (100%). Активацию мышц не измеряем.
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
  border: 2px solid white;
  box-shadow: 0 0 0 1px #183e34;
  background: #183e34;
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
