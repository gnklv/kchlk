<script setup lang="ts">
import type { Point } from "./projection";
defineProps<{ root: Point; side: number; tilt?: number }>();
</script>
<template>
  <g
    :transform="`translate(${root.x} ${root.y}) rotate(${(tilt ?? 0) * 0.35 + side * 49 - 25})`"
    fill="var(--hair)"
  >
    <path
      d="M6 0C4 -10 -6 -15 -14 -9C-24 -2 -13 17 -21 26Q-16 24 -14 20Q-14 26 -19 30C-5 27 -3 16 -6 8Q-2 12 -3 18C2 10 -3 2 6 0Z"
    />
    <path
      d="M-4 -10Q-22 -14 -20 7Q-19 -10 -4 -10M-14 0C-13 7 -10 18 -18 22Q-12 16 -16 6Z"
    />
    <path
      fill="var(--hair-light)"
      d="M-1 -4C-11 -12 -16 -4 -15 9Q-14 -8 -1 -4M-8 1Q-4 18 -13 24Q-6 16 -8 1"
    />
    <path fill="var(--accent)" d="M-2 -5Q2 -1 -2 5L2 6Q6 0 2 -6Z" />
  </g>
</template>
