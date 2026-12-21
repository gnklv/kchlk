<script setup lang="ts">
import { t } from "../preferences";
import { noteLimit } from "./sessionRatings";
defineProps<{ value?: string; disabled?: boolean }>();
defineEmits<{ note: [text: string] }>();
</script>
<template>
  <details class="workout-note">
    <summary>
      {{ t("Комментарий к тренировке", "Workout note")
      }}<small v-if="value">{{ value }}</small>
    </summary>
    <label
      >{{ t("Только для этого занятия", "Just for this session") }}
      <textarea
        :disabled
        :value
        :maxlength="noteLimit"
        rows="3"
        @input="$emit('note', ($event.target as HTMLTextAreaElement).value)"
      />
    </label>
  </details>
</template>
<style scoped>
.workout-note {
  min-width: 0;
  border-block: 1px solid var(--border);
}
summary {
  cursor: pointer;
  font: var(--type-label);
  padding: 14px 0;
  min-height: 44px;
}
small {
  display: block;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin-top: 6px;
  font: var(--type-body);
  color: var(--muted);
}
details[open] small {
  display: none;
}
label {
  display: grid;
  gap: 6px;
  color: var(--muted);
  padding-bottom: 12px;
}
textarea {
  width: 100%;
  resize: vertical;
  padding: 12px;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font: inherit;
  font-size: 16px;
  color: var(--text);
}
</style>
