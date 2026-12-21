<script setup lang="ts">
import { t } from "../preferences";
import type { DraftSet, DraftPatch } from "./log";
defineProps<{ set: DraftSet; planned: boolean }>();
const emit = defineEmits<{ update: [patch: DraftPatch] }>();
</script>
<template>
  <details>
    <summary>
      {{ t("О подходе", "Set details")
      }}<template v-if="set.warmup"> · {{ t("Разминка", "Warm-up") }}</template
      ><template v-if="set.rir !== undefined"> · RIR {{ set.rir }}</template
      ><span v-if="set.pain !== undefined" :class="{ pain: set.pain }">
        · {{ set.pain ? t("Боль", "Pain") : t("Без боли", "No pain") }}</span
      >
    </summary>
    <fieldset v-if="set.seconds === undefined">
      <legend>
        {{
          t(
            "Сколько повторов осталось в запасе (RIR)?",
            "How many reps were left in reserve (RIR)?",
          )
        }}
      </legend>
      <div class="ratings">
        <button
          v-for="n in 11"
          :key="n"
          type="button"
          class="pill"
          :aria-pressed="set.rir === n - 1"
          @click="
            emit('update', { rir: set.rir === n - 1 ? undefined : n - 1 })
          "
        >
          {{ n - 1 }}
        </button>
      </div>
    </fieldset>
    <fieldset>
      <legend>{{ t("Была боль?", "Any pain?") }}</legend>
      <div class="wrap">
        <button
          type="button"
          class="pill"
          v-for="answer in [false, true]"
          :key="String(answer)"
          :aria-pressed="set.pain === answer"
          @click="
            emit('update', { pain: set.pain === answer ? undefined : answer })
          "
        >
          {{ answer ? t("Да", "Yes") : t("Нет", "No") }}
        </button>
      </div>
    </fieldset>
    <label v-if="!planned"
      ><input
        type="checkbox"
        :checked="!!set.warmup"
        @change="emit('update', { warmup: !set.warmup })"
      />{{ t("Разминочный подход", "Warm-up set") }}</label
    >
  </details>
</template>
<style scoped>
details {
  font: var(--type-label);
  margin-top: 4px;
}
summary {
  cursor: pointer;
  color: var(--muted);
  padding: 7px 0;
}
.pain {
  color: var(--error);
}
fieldset {
  border: 0;
  padding: 0;
  min-width: 0;
  margin: 6px 0 10px;
}
legend {
  padding: 0;
  margin-bottom: 6px;
}
.ratings {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(44px, 1fr));
  gap: 6px;
}
button {
  min-height: 44px;
  min-width: 48px;
}
.ratings button {
  padding: 0;
  min-width: 0;
}
label {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 44px;
}
input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--indicator);
}
</style>
