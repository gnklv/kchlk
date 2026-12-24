<script setup lang="ts" generic="T extends string | number">
import UiIcon from "./UiIcon.vue";
import type { IconName } from "./icons";
defineProps<{
  label: string;
  options: readonly { value: T; label: string; icon?: IconName }[];
}>();
const model = defineModel<T>({ required: true });
</script>
<template>
  <div role="group" :aria-label="label">
    <button
      v-for="item in options"
      :key="item.value"
      type="button"
      :aria-label="item.label"
      :title="item.label"
      :aria-pressed="model === item.value"
      @click="model = item.value"
    >
      <UiIcon v-if="item.icon" :name="item.icon" /><template v-else>{{
        item.label
      }}</template>
    </button>
  </div>
</template>
<style scoped>
div {
  display: flex;
  flex-wrap: wrap;
  padding: var(--space-1);
  background: var(--control);
  border-radius: 14px;
}
button {
  font: var(--type-label);
  padding: var(--space-2);
  min-width: var(--touch);
  min-height: var(--touch);
  flex: 1 1 min-content;
  max-width: 100%;
  display: grid;
  place-items: center;
  cursor: pointer;
  border: none;
  background: transparent;
  color: var(--text);
  border-radius: var(--radius);
}
button[aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
button:hover:not([aria-pressed="true"]) {
  background: var(--border);
}
</style>
