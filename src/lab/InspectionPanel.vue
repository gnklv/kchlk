<script setup lang="ts">
import { computed } from "vue";
import type { Camera } from "../exercises/presentation/projection";
import type { InspectionPose } from "../exercises/domain/inspection";
import type { validateCycle } from "./validation";
import SkeletonLayer from "./SkeletonLayer.vue";
const props = defineProps<{
  raise?: boolean;
  pulldown?: boolean;
  pose: InspectionPose | null;
  camera: Camera;
  strip: { index: number; pose: InspectionPose | null }[];
  checks: ReturnType<typeof validateCycle>;
  frame: number;
  frameCount: number;
}>();
defineEmits<{ seek: [frame: number] }>();
const passed = computed(() => props.checks.filter((c) => !c.failed).length);
</script>
<template>
  <section class="inspection" aria-label="Проверка движения">
    <div class="steps">
      <button
        aria-label="Предыдущий кадр"
        :disabled="frame === 0"
        @click="$emit('seek', frame - 1)"
      >
        ‹
      </button>
      <strong>Кадр {{ frame }} / {{ frameCount }}</strong>
      <button
        aria-label="Следующий кадр"
        :disabled="frame === frameCount"
        @click="$emit('seek', frame + 1)"
      >
        ›
      </button>
      <span>30 кадр/с</span>
      <div class="legends">
        <span class="legend">Суставы</span
        ><span class="legend contact">Контакты</span>
      </div>
    </div>
    <div class="readings">
      <div v-for="angle in pose?.angles" :key="angle.name">
        {{ angle.name.replace("Тазобедренный сустав", "Бедро")
        }}<strong>{{ Math.round(angle.degrees) }}°</strong>
      </div>
    </div>
    <p>
      Углы в пространстве. Для плеча и бедра отсчёт от оси корпуса, для локтя и
      колена — от прямой конечности.
    </p>
    <h2>Повторение · {{ camera.azimuthDeg }}°</h2>
    <div class="strip" role="group" aria-label="12 кадров выбранной камеры">
      <button
        v-for="item in strip"
        :key="item.index"
        :aria-label="'Кадр ' + item.index"
        :aria-current="frame === item.index ? 'step' : undefined"
        @click="$emit('seek', item.index)"
      >
        <svg
          :viewBox="
            raise
              ? '-217 -190 434 434'
              : pulldown
                ? '-180 -265 360 430'
                : '-180 -165 360 405'
          "
          aria-hidden="true"
        >
          <SkeletonLayer v-if="item.pose" :pose="item.pose" :camera mini />
          <text v-else x="0" y="120" font-size="180" text-anchor="middle">
            !
          </text>
        </svg>
        {{ item.index }}
      </button>
    </div>
    <details :open="passed !== checks.length">
      <summary>
        Геометрия · пройдено {{ passed }} из {{ checks.length }}
      </summary>
      <p>
        Проверено кадров с учётом начала и конца — {{ frameCount + 1 }}. Допуск
        — 10⁻⁶ единицы модели. Опору отслеживаем по голеностопу.
      </p>
      <div
        v-for="c in checks"
        :key="c.label"
        class="check"
        :class="{ failed: c.failed }"
      >
        <strong>{{ c.failed ? "Ошибка" : "✓" }} {{ c.label }}</strong>
        <template v-if="c.failed">
          <span
            >{{ c.name }}
            <template
              v-if="Number.isFinite(c.error) && c.label !== 'Расчёт позы'"
              >· {{ c.error.toPrecision(3) }}</template
            ></span
          >
          <button @click="$emit('seek', c.frame)">Кадр {{ c.frame }} ↗</button>
        </template>
        <span v-else-if="c.name">В пределах допуска</span>
      </div>
    </details>
  </section>
</template>
