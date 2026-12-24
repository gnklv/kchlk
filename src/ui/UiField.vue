<script setup lang="ts">
import { useId } from "vue";
defineProps<{
  label: string;
  error?: string;
  enterHint?: "next" | "done";
  mode?: "numeric" | "decimal";
  disabled?: boolean;
}>();
const value = defineModel<string>({ required: true });
const id = useId();
</script>
<template>
  <label
    >{{ label }}
    <input
      v-model="value"
      type="text"
      :inputmode="mode"
      :enterkeyhint="enterHint"
      :disabled
      :aria-invalid="!!error"
      :aria-describedby="error ? id : undefined"
    />
    <span v-if="error" :id="id">{{ error }}</span>
  </label>
</template>
<style scoped>
label {
  display: grid;
  gap: var(--space-2);
  font: var(--type-label);
  min-width: 0;
  color: var(--muted);
}
input {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  min-height: 48px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--muted);
  border-radius: var(--radius);
  background: var(--bg);
  color: var(--text);
  font: 600 1.125rem var(--font-body);
  font-variant-numeric: tabular-nums;
}
input:disabled {
  background: var(--control);
  border-color: var(--border);
  color: var(--muted);
}
input[aria-invalid="true"] {
  border: 2px solid var(--error);
}
span {
  color: var(--error);
  font-size: 13px;
}
</style>
