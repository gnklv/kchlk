<script setup lang="ts">
import type { VolumeEvidence } from "../domain/personalization";
import { formatPlanDate } from "./formatPlanDate";
import { t } from "../../preferences";
defineProps<{ rows: VolumeEvidence; target: number }>();
</script>
<template>
  <div class="evidence">
    <strong
      >{{
        t(
          "В последнем подходе запас дважды был ниже цели",
          "Final-set reserve fell below target twice",
        )
      }}
      · RIR {{ target }}</strong
    >
    <small v-for="row in rows" :key="row.date"
      >{{ formatPlanDate(row.date) }} · RIR {{ row.rir
      }}<template v-if="row.exertion">
        · {{ t("нагрузка", "effort") }} {{ row.exertion }}/10</template
      ><template v-if="row.readiness">
        · {{ t("самочувствие", "readiness") }} {{ row.readiness }}/5</template
      ></small
    >
  </div>
</template>
<style scoped>
.evidence {
  padding-left: 10px;
  border-left: 3px solid var(--indicator);
  font: var(--type-label);
  margin: 10px 0;
}
small {
  display: block;
  margin-top: 4px;
}
</style>
