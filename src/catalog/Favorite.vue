<script setup lang="ts">
import UiIcon from "../ui/UiIcon.vue";
defineProps<{ label: string; active: boolean }>();
</script>
<template>
  <button class="plain star" :aria-label="label" :aria-pressed="active">
    <UiIcon name="star" :filled="active" />
  </button>
</template>
<style scoped>
.star[aria-pressed="true"] svg {
  color: var(--accent);
  stroke: var(--accent-edge);
}
</style>
