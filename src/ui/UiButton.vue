<script setup lang="ts">
import UiIcon from "./UiIcon.vue";
import type { IconName } from "./icons";
withDefaults(
  defineProps<{
    variant?: "primary" | "secondary" | "ghost";
    icon?: IconName;
    busy?: boolean;
    disabled?: boolean;
  }>(),
  { variant: "primary" },
);
</script>
<template>
  <button
    type="button"
    :class="variant"
    :disabled="disabled || busy"
    :aria-busy="busy"
  >
    <span v-if="busy" class="spinner" aria-hidden="true" /><UiIcon
      v-else-if="icon"
      :name="icon"
    /><slot />
  </button>
</template>
<style scoped>
button {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  cursor: pointer;
  min-height: var(--touch);
  border: 0;
  background: none;
  color: var(--text);
  font: var(--type-label);
  padding: var(--space-2) var(--space-4);
  transition:
    transform var(--fast),
    filter var(--fast);
}
.primary,
.secondary {
  min-height: 52px;
  font: var(--type-action);
  padding-inline: 20px;
  --fill: var(--accent);
  --edge: var(--accent-edge);
  color: var(--on-accent);
}
.secondary {
  --fill: var(--text);
  --edge: transparent;
  color: var(--bg);
}
.primary:before,
.primary:after,
.secondary:before,
.secondary:after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--edge);
  clip-path: polygon(
    var(--cut) 0,
    100% 0,
    100% calc(100% - var(--cut)),
    calc(100% - var(--cut)) 100%,
    0 100%,
    0 var(--cut)
  );
  z-index: -2;
}
.primary:after,
.secondary:after {
  inset: 1.5px;
  z-index: -1;
  background: var(--fill);
  --cut: 10px;
}
.ghost {
  border-radius: var(--radius);
}
@media (hover: hover) {
  button:enabled:hover {
    filter: brightness(0.9);
  }
  .ghost:enabled:hover {
    background: var(--control);
  }
}
button:enabled:active {
  transform: scale(0.97);
}
button:disabled {
  cursor: not-allowed;
  --fill: var(--control);
  --edge: transparent;
  color: var(--muted);
}
.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}
@media (prefers-reduced-motion: reduce) {
  .spinner {
    animation: none;
  }
}
</style>
