<script setup lang="ts">
import { t } from "../preferences";
import StandingModel from "./StandingModel.vue";
import { priorities, type Priority, type Sex } from "./profile";
import { label } from "./labels";
defineProps<{ model: Sex }>();
const selected = defineModel<Priority>({ required: true });
const views = [
  {
    angle: 0,
    points: [
      ["chest", 50, 26],
      ["shoulders", 65, 22],
      ["arms", 69, 36],
      ["core", 50, 39],
      ["legs", 43, 63],
    ],
  },
  {
    angle: 180,
    points: [
      ["back", 50, 30],
      ["glutes", 56, 50],
    ],
  },
] as const;
</script>
<template>
  <p>
    {{
      t(
        "Выбери одну зону на модели или оставь «Всё тело».",
        "Pick a region or keep Full body.",
      )
    }}
  </p>
  <div class="map" aria-hidden="true">
    <div v-for="view in views" :key="view.angle">
      <StandingModel :model :angle="view.angle" />
      <span
        v-for="[id, x, y] in view.points"
        :key="id"
        class="point"
        :style="{ left: x + '%', top: y + '%' }"
        :class="{ active: selected === id }"
        @click="selected = id"
      >
        <i />
      </span>
    </div>
  </div>
  <div class="wrap">
    <button
      v-for="id in priorities"
      :key="id"
      class="pill"
      :aria-pressed="selected === id"
      @click="selected = id"
    >
      {{ label(id) }}
    </button>
  </div>
  <p>
    {{
      t(
        "В каталоге сначала появятся упражнения под твой инвентарь и приоритет.",
        "The catalog will show exercises matching your equipment and focus first.",
      )
    }}
  </p>
</template>
<style scoped>
.map {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
  margin: 14px 0;
}
.map > div {
  position: relative;
  background: var(--panel);
  border-radius: 14px;
  aspect-ratio: 0.55;
}
.map svg {
  position: absolute;
  width: 100%;
  height: 100%;
}
.point {
  display: grid;
  place-items: center;
  cursor: pointer;
  width: 26px;
  height: 26px;
  position: absolute;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: transparent;
}
.map i {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: white;
  border: 2px solid #151615;
  box-shadow: 0 0 0 4px #0002;
}
.point.active i {
  width: 21px;
  height: 21px;
  background: var(--accent);
  box-shadow: 0 0 0 7px #f6f42970;
}
.pill {
  min-height: 42px;
  padding: 0 13px;
  font-size: 14px;
}
</style>
