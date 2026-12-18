<script setup lang="ts">
import { t } from "../preferences";
import { computed } from "vue";
import type { Camera } from "../exercises/presentation/projection";
import type { InspectionPose } from "../exercises/domain/inspection";
import type { validateCycle } from "./validation";
import SkeletonLayer from "./SkeletonLayer.vue";
const props = defineProps<{
  holding?: boolean;
  overhead?: boolean;
  pullUp?: boolean;
  lunge?: boolean;
  sled?: boolean;
  horizontal?: boolean;
  legExtension?: boolean;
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
const checkLabels = computed(() => ({
  lengths: t("Длины", "Lengths"),
  contacts: t("Контакты", "Contacts"),
  closure: props.holding
    ? t("Неподвижность", "Stillness")
    : t("Замыкание цикла", "Cycle closure"),
  finite: t("Расчёт позы", "Pose calculation"),
}));
// Domain diagnostics use the same landmark names for both sides.
const landmarks: Record<string, string> = {
  "Поза недостижима": "Pose unreachable",
  "Разное число точек": "Point count mismatch",
  "Нижняя часть корпуса": "Lower torso",
  "Грудной отдел": "Thoracic spine",
  Корпус: "Torso",
  Таз: "Pelvis",
  Бедро: "Thigh",
  Голень: "Lower leg",
  "Плечевой пояс": "Shoulder girdle",
  Ключица: "Clavicle",
  Плечо: "Shoulder",
  "От локтя до хвата": "Elbow to grip",
  "Тазобедренный сустав": "Hip",
  Колено: "Knee",
  Локоть: "Elbow",
  "Опора стопы": "Foot support",
  "Опора на скамью": "Bench support",
  "Опора пятки": "Heel support",
  "Опора носка": "Forefoot support",
  "Опора колена": "Knee pivot",
  Рукоять: "Handle",
  Стопа: "Foot",
  Ладонь: "Palm",
  Грудь: "Chest",
  Валик: "Leg roller",
  Сиденье: "Seat",
  Спинка: "Backrest",
  "Край скамьи": "Bench edge",
  Опора: "Support",
  Манжета: "Ankle cuff",
  Хват: "Grip",
};
function inspectionName(name: string) {
  if (name.startsWith("Сегмент "))
    return t(name, name.replace("Сегмент", "Segment"));
  const side = name.match(/ (справа|слева)$/);
  const landmark = side ? name.slice(0, side.index) : name;
  const english = landmarks[landmark];
  if (!english) return name;
  const suffix = side ? (side[1] === "справа" ? " (R)" : " (L)") : "";
  return t(name.replace("Тазобедренный сустав", "Бедро"), english + suffix);
}
</script>
<template>
  <section
    class="inspection"
    :aria-label="t('Проверка движения', 'Movement inspection')"
  >
    <div class="steps">
      <template v-if="!holding">
        <button
          :aria-label="t('Предыдущий кадр', 'Previous frame')"
          :disabled="frame === 0"
          @click="$emit('seek', frame - 1)"
        >
          ‹
        </button>
        <strong>{{ t("Кадр", "Frame") }} {{ frame }} / {{ frameCount }}</strong>
        <button
          :aria-label="t('Следующий кадр', 'Next frame')"
          :disabled="frame === frameCount"
          @click="$emit('seek', frame + 1)"
        >
          ›
        </button>
        <span>{{ t("30 кадр/с", "30 fps") }}</span>
      </template>
      <div class="legends">
        <span class="legend">{{ t("Суставы", "Joints") }}</span><span
          class="legend contact"
          >{{ t("Контакты", "Contacts") }}</span
        >
      </div>
    </div>
    <div class="readings">
      <div v-for="angle in pose?.angles" :key="angle.name">
        {{ inspectionName(angle.name)
        }}<strong>{{ Math.round(angle.degrees) }}°</strong>
      </div>
    </div>
    <p>
      {{
        t(
          "Углы в пространстве. Для плеча и бедра отсчёт от оси корпуса, для локтя и колена — от прямой конечности.",
          "3D joint angles. Shoulder and hip angles are measured from the torso axis. Elbow and knee angles are measured from a straight limb.",
        )
      }}
    </p>
    <template v-if="!holding"
      ><h2>{{ t("Повторение", "Repetition") }} · {{ camera.azimuthDeg }}°</h2>
      <div
        class="strip"
        role="group"
        :aria-label="
          t('12 кадров выбранной камеры', '12 frames from the selected camera')
        "
      >
        <button
          v-for="item in strip"
          :key="item.index"
          :aria-label="t('Кадр ', 'Frame ') + item.index"
          :aria-current="frame === item.index ? 'step' : undefined"
          @click="$emit('seek', item.index)"
        >
          <svg
            :viewBox="
              overhead
                ? '-270 -296 540 540'
                : pullUp
                  ? '-300 -310 600 600'
                  : lunge
                    ? '-253 -190 430 430'
                    : sled
                      ? '-188 -239 404 404'
                      : horizontal
                        ? '-215 -215 430 430'
                        : legExtension
                          ? '-136 -170 365 365'
                          : raise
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
    </template>
    <details :open="passed !== checks.length">
      <summary>
        {{
          t(
            `Геометрия · пройдено ${passed} из ${checks.length}`,
            `Geometry · ${passed} of ${checks.length} passed`,
          )
        }}
      </summary>
      <p>
        {{
          t(
            `Проверено кадров с учётом начала и конца — ${frameCount + 1}. Допуск — 10⁻⁶ единицы модели. Проверяем точки опоры и хвата.`,
            `Checked ${frameCount + 1} frames including both endpoints. Tolerance is 10⁻⁶ model units. Support and grip contacts are checked.`,
          )
        }}
      </p>
      <div
        v-for="c in checks"
        :key="c.id"
        class="check"
        :class="{ failed: c.failed }"
      >
        <strong
          >{{ c.failed ? t("Ошибка", "Error") : "✓" }}
          {{ checkLabels[c.id] }}</strong
        >
        <template v-if="c.failed">
          <span
            >{{ inspectionName(c.name) }}
            <template v-if="Number.isFinite(c.error) && c.id !== 'finite'"
              >· {{ c.error.toPrecision(3) }}</template
            ></span
          >
          <button @click="$emit('seek', c.frame)">
            {{ t("Кадр", "Frame") }} {{ c.frame }} ↗
          </button>
        </template>
        <span v-else-if="c.name">{{
          t("В пределах допуска", "Within tolerance")
        }}</span>
      </div>
    </details>
  </section>
</template>
