<script setup lang="ts">
import { computed } from "vue";
type Point = { x: number; y: number };
const props = defineProps<{
  points: readonly Point[];
  progress: number;
  hand: Point;
}>();
const pathData = (points: readonly Point[]) =>
  "M" + points.map(({ x, y }) => [x, y].join(",")).join("L");
const trace = computed(() => pathData(props.points));
const covered = computed(() => {
  const count = Math.ceil(props.progress * (props.points.length - 1));
  return pathData([...props.points.slice(0, count), props.hand]);
});
const ends = computed(() => [
  props.points[0]!,
  props.points[props.points.length - 1]!,
]);
</script>
<template>
  <g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path
      :d="trace"
      stroke="var(--trail-guide)"
      stroke-dasharray="1 6"
      stroke-width="2.2"
    />
    <path :d="covered" stroke="var(--trail)" stroke-width="3" />
    <circle
      v-for="(point, i) in ends"
      :key="i"
      :cx="point.x"
      :cy="point.y"
      r="4"
      fill="#fff8de"
      stroke="var(--trail-end)"
      stroke-width="2.3"
    />
  </g>
</template>
