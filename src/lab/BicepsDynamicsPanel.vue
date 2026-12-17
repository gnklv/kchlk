<script setup lang="ts">
import type { BicepsDynamics } from "../exercises/domain/bicepsDynamics";
import {
  dumbbellBicepsCurlRepetition as rep,
  getDumbbellBicepsCurlPose,
} from "../exercises/domain/dumbbellBicepsCurl";
import { torqueColour } from "./illustration/torqueColour";

defineProps<{ state: BicepsDynamics; cycle: number }>();
defineEmits<{ seek: [cycle: number] }>();
const labels = {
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
const frames = [
  { title: "Внизу", cycle: 0 },
  { title: "Пик на подъёме", cycle: horizontal(false) },
  { title: "Вверху", cycle: rep.turnaround },
  { title: "Пик на спуске", cycle: horizontal(true) },
];
const gradient = `linear-gradient(to right,${torqueColour(0)},${torqueColour(0.5)},${torqueColour(1)})`;
</script>
<template>
  <section class="dynamics" aria-label="Динамика бицепса">
    <div class="moment">
      <strong>{{ labels[state.phase] }}</strong>
      <div class="meter">
        <span>Момент силы гантели</span>
        <div class="scale" :style="{ background: gradient }">
          <span :style="{ left: state.relativeTorque * 100 + '%' }" />
        </div>
        <b>{{ Math.round(state.relativeTorque * 100) }}%</b>
      </div>
    </div>
    <div class="pair" role="group" aria-label="Точки повторения">
      <button
        v-for="f of frames"
        :key="f.title"
        :aria-pressed="
          Math.abs(cycle - f.cycle) < 0.0005 || (cycle === 1 && f.cycle === 0)
        "
        @click="$emit('seek', f.cycle)"
      >
        {{ f.title }}
      </button>
    </div>
    <p>
      Цвет справа показывает момент силы гантели относительно локтя. 100% —
      предплечье горизонтально. Активацию мышцы не измеряем.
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
.meter {
  display: flex;
  align-items: center;
  gap: 12px;
}
.meter b {
  width: 4ch;
  text-align: right;
}
.scale {
  height: 8px;
  width: clamp(90px, 10vw, 156px);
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
  .meter {
    width: 100%;
  }
  .scale {
    flex: 1;
  }
}
</style>
