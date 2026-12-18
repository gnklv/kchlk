<script setup lang="ts">
import { t } from "../preferences";
import { computed, ref } from "vue";
import { useCameraDrag } from "../exercises/presentation/useCameraDrag";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import {
  athletic,
  type StandingFigure,
} from "../exercises/illustration/physique";

const woman = defineModel<boolean>("woman", { required: true });
const profiles = ref({ male: { ...athletic }, female: { ...athletic } });
const profile = computed(() => profiles.value[woman.value ? "female" : "male"]);
const angle = ref(0);
const guides = ref(false);
const drag = useCameraDrag(180);
const camera = computed(() => ({ azimuthDeg: angle.value, elevationDeg: 0 }));
const figure = computed<StandingFigure>(() => ({
  woman: woman.value,
  physique: profile.value,
  trail: false,
}));
const controls = computed(() => ({
  upper: t("Плечи и грудь", "Shoulders and chest"),
  waist: t("Сужение талии", "Waist taper"),
  lower: t("Бёдра и ягодицы", "Hips and glutes"),
}));
function activate(event: MouseEvent) {
  if (event.detail === 0)
    angle.value = angle.value >= 180 ? 0 : Math.min(180, angle.value + 45);
}
function reset() {
  Object.assign(profile.value, athletic);
  angle.value = 0;
}
</script>
<template>
  <main class="proportions">
    <section class="intro">
      <h1>{{ t("Пропорции тела", "Body proportions") }}</h1>
      <div class="tools">
        <div class="pair">
          <button :aria-pressed="!woman" @click="woman = false">
            {{ t("Мужчина", "Male") }}
          </button>
          <button :aria-pressed="woman" @click="woman = true">
            {{ t("Женщина", "Female") }}
          </button>
        </div>
        <button :aria-pressed="guides" @click="guides = !guides">
          <i class="dash" />{{ t("Ориентиры", "Guides") }}
        </button>
      </div>
    </section>
    <div class="layout-switch">
      <a :href="woman ? '/lab?woman' : '/lab'">{{
        t("← К упражнениям", "← Back to exercises")
      }}</a>
      <div class="quick-views" role="group" :aria-label="t('Ракурс', 'View')">
        <button
          v-for="a in [0, 20, 45, 70, 90, 135, 180]"
          :key="a"
          :aria-pressed="angle === a"
          @click="angle = a"
        >
          {{ a }}°
        </button>
      </div>
    </div>
    <div class="stage single">
      <button
        :aria-label="t('Поворот модели, ', 'Model rotation, ') + angle + '°'"
        @pointerdown="drag.start($event, angle)"
        @pointermove="drag.move($event, (a) => (angle = a))"
        @lostpointercapture="drag.finish"
        @keydown.left.prevent="angle = Math.max(0, angle - 5)"
        @keydown.right.prevent="angle = Math.min(180, angle + 5)"
        @click="activate"
      >
        <span class="angle">{{ angle }}°</span>
        <ContourFigure class="figure" :figure :camera>
          <g
            v-if="guides"
            stroke="var(--indicator)"
            stroke-opacity=".5"
            stroke-width=".85"
            stroke-dasharray="4 4"
          >
            <path
              v-for="y in [-108, -42, 7, 101]"
              :key="y"
              :d="`M-100 ${y}h200`"
            />
            <path d="M0 -209V211" />
          </g>
        </ContourFigure>
      </button>
    </div>
    <div class="player">
      <span>{{ t("Поворот", "Rotation") }}</span>
      <input
        :aria-label="t('Поворот', 'Rotation')"
        type="range"
        min="0"
        max="180"
        v-model.number="angle"
      />
      <span class="value">{{ angle }}°</span>
    </div>
    <section class="settings">
      <div>
        <h2>{{ t("Атлетичная модель", "Athletic build") }}</h2>
        <p>
          {{
            t("0% — базовая · 100% — атлетичная", "0% baseline · 100% athletic")
          }}
        </p>
      </div>
      <label v-for="(name, key) in controls" :key="key"
        >{{ name }}
        <span class="value">{{ Math.round(profile[key] * 100) }}%</span>
        <input
          :aria-label="name"
          type="range"
          min="0"
          max="1.5"
          step=".05"
          v-model.number="profile[key]"
      /></label>
      <button class="reset" @click="reset">
        {{ t("↺ Сбросить", "↺ Reset") }}
      </button>
    </section>
  </main>
</template>
<style scoped>
.layout-switch a:hover {
  text-decoration: underline;
}
.proportions .figure {
  height: clamp(375px, 55svh, 700px);
}
.proportions .player {
  display: flex;
  gap: 18px;
  padding: 10px 22px;
}
.proportions .player input {
  flex: 1;
  min-width: 0;
}
.proportions .settings {
  gap: 2%;
  margin-top: 18px;
}
@media (max-width: 700px) {
  .proportions .figure {
    height: clamp(270px, 88vw, 450px);
  }
  .proportions .quick-views {
    width: 100%;
    justify-content: space-between;
  }
  .proportions .player {
    padding: 7px 12px;
  }
  .proportions .settings {
    gap: 8px 12px;
  }
}
</style>
