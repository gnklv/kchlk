<script setup lang="ts" generic="T extends string">
import type { IconName } from "./icons";
import UiIcon from "./UiIcon.vue";
defineProps<{
  label: string;
  items: readonly {
    id: T;
    label: string;
    icon: IconName;
    count?: number;
    breakAt?: number;
  }[];
}>();
const current = defineModel<T>({ required: true });
</script>
<template>
  <nav :aria-label="label">
    <button
      v-for="item in items"
      type="button"
      :key="item.id"
      :aria-current="current === item.id ? 'page' : undefined"
      @click="current = item.id"
    >
      <UiIcon :name="item.icon" /><sup v-if="item.count">{{ item.count }}</sup
      ><span v-if="item.breakAt"
        >{{ item.label.slice(0, item.breakAt) }}<wbr />{{
          item.label.slice(item.breakAt)
        }}</span
      ><span v-else>{{ item.label }}</span>
    </button>
  </nav>
</template>
<style scoped>
sup {
  position: absolute;
  top: 6px;
  left: calc(50% + 12px);
}
nav {
  display: flex;
  border-block: 1px solid var(--border);
  background: var(--surface);
}
button {
  position: relative;
  flex: 1;
  min-width: 0;
  cursor: pointer;
  color: var(--muted);
  border: 0;
  background: none;
  font: 600 0.75rem var(--font-body);
  padding: var(--space-3) 2px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  place-items: start center;
  text-wrap: balance;
  gap: var(--space-2);
}
button[aria-current] {
  color: var(--indicator);
}
button[aria-current]:before {
  content: "";
  position: absolute;
  top: 0;
  background: var(--accent);
  width: 48px;
  height: 4px;
  transform: skew(-15deg);
  box-shadow: inset 0 0 0 1px var(--accent-edge);
}
</style>
