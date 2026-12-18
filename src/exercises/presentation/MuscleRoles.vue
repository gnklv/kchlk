<script setup lang="ts">
import { t } from "../../preferences";
import {
  muscleNames,
  type MuscleId,
  type MuscleRoles,
} from "../domain/muscleRoles";
defineProps<{ roles: MuscleRoles; bench: boolean }>();
const englishNames: Record<MuscleId, string> = {
  middleDeltoid: "Middle deltoid",
  supraspinatus: "Supraspinatus",
  serratusAnterior: "Serratus anterior",
  trapezius: "Trapezius",
  remainingCuff: "Infraspinatus, teres minor and subscapularis",
  latissimusDorsi: "Latissimus dorsi",
  teresMajor: "Teres major",
  posteriorDeltoid: "Posterior deltoid",
  middleTrapezius: "Middle trapezius",
  pectoralisMajor: "Pectoralis major",
  tricepsBrachii: "Triceps",
  anteriorDeltoid: "Anterior deltoid",
  rotatorCuff: "Rotator cuff",
  hamstrings: "Hamstrings",
  quadriceps: "Quadriceps",
  gluteusMaximus: "Gluteus maximus",
  adductorMagnus: "Adductor magnus",
  erectorSpinae: "Erector spinae",
  abdominals: "Abdominals",
  bicepsBrachii: "Biceps",
  brachialis: "Brachialis",
  brachioradialis: "Brachioradialis",
};
function muscleName(id: MuscleId) {
  return t(muscleNames[id], englishNames[id]);
}
const groups = [
  ["primary", "Основные", "Primary muscles"],
  ["secondary", "Вспомогательные", "Secondary muscles"],
  ["stabilizers", "Стабилизаторы", "Stabilizers"],
] as const;
</script>
<template>
  <details class="muscle-roles">
    <summary>{{ t("Какие мышцы работают", "Muscles worked") }}</summary>
    <dl>
      <div v-for="[key, ru, en] in groups" :key="key">
        <dt>{{ t(ru, en) }}</dt>
        <dd>{{ roles[key].map(muscleName).join(" · ") }}</dd>
      </div>
    </dl>
    <p>
      {{
        t(
          "На модели подсвечена часть мышц.",
          "The model highlights selected muscles.",
        )
      }}
      {{
        bench
          ? t(
              "Цвет помогает проследить движение плеча и локтя.",
              "Color helps you follow shoulder and elbow movement.",
            )
          : ""
      }}
      {{
        t(
          "Яркость не измеряет активность мышц.",
          "Brightness does not indicate muscle activity.",
        )
      }}
    </p>
  </details>
</template>
<style scoped>
.muscle-roles {
  margin-top: 8px;
  max-width: 340px;
  font-size: 14px;
  line-height: 1.35;
  grid-column: 1/-1;
}
summary {
  cursor: pointer;
  font-weight: 600;
  padding: 7px 0;
}
dl {
  margin: 4px 0 10px;
}
dl div {
  margin-top: 8px;
}
dt,
p {
  font-size: 13px;
  color: var(--muted);
}
dd {
  margin: 1px 0;
  font-weight: 600;
}
p {
  margin: 0 0 8px;
}
@media (max-width: 820px) {
  .muscle-roles {
    margin-top: 0;
    max-width: none;
  }
}
</style>
