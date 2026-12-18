<script setup lang="ts">
import { muscleNames, type MuscleRoles } from "../domain/muscleRoles";
defineProps<{ roles: MuscleRoles; bench: boolean }>();
const groups = [
  ["primary", "Основные"],
  ["secondary", "Вспомогательные"],
  ["stabilizers", "Стабилизаторы"],
] as const;
</script>
<template>
  <details class="muscle-roles">
    <summary>Какие мышцы работают</summary>
    <dl>
      <div v-for="[key, title] in groups" :key="key">
        <dt>{{ title }}</dt>
        <dd>{{ roles[key].map((id) => muscleNames[id]).join(" · ") }}</dd>
      </div>
    </dl>
    <p>
      На модели подсвечена часть мышц.
      {{ bench ? "Цвет помогает проследить движение плеча и локтя." : "" }}
      Яркость не измеряет активность мышц.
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
  color: #52695f;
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
