<script setup lang="ts">
import UiIcon from "../ui/UiIcon.vue";
import { t } from "../preferences";
defineProps<{ offset: number; size: number; total: number }>();
defineEmits<{ turn: [delta: number] }>();
</script>
<template>
  <div v-if="total > size" class="row pager">
    <button
      type="button"
      class="plain"
      :aria-label="t('Более новые тренировки', 'Newer workouts')"
      :disabled="!offset"
      @click="$emit('turn', -1)"
    >
      <UiIcon name="back" />
    </button>
    <span
      >{{ offset + 1 }}–{{ Math.min(offset + size, total) }} {{ t("из", "of") }}
      {{ total }}</span
    >
    <button
      type="button"
      class="plain"
      :aria-label="t('Более старые тренировки', 'Older workouts')"
      :disabled="offset + size >= total"
      @click="$emit('turn', 1)"
    >
      <UiIcon name="right" />
    </button>
  </div>
</template>
<style scoped>
.pager {
  justify-content: space-between;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}
.pager button {
  min-width: 44px;
  min-height: 44px;
}
</style>
