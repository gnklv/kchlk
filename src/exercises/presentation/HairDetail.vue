<script setup lang="ts">
import { useId } from "vue";
import type { Point } from "./figure";
defineProps<{
  outline: string;
  center: Point;
  bun: Point;
  side: number;
  tilt?: number;
  includeBun?: boolean;
}>();
const id = useId();
</script>
<template>
  <g fill="#496459" opacity=".82">
    <clipPath :id="id">
      <circle v-if="includeBun" :cx="bun.x" :cy="bun.y" r="16" />
      <path :d="outline" clip-rule="evenodd" />
    </clipPath>
    <g :clip-path="`url(#${id})`">
      <g :transform="`translate(${center.x} ${center.y}) rotate(${tilt ?? 0})`">
        <path
          :d="`M${5 + side * 16} -3 Q${-3 + side * 4} -13 -18 ${-4 + side * 3} Q-3 -17 ${5 + side * 16} -3Z`"
        />
        <path
          :d="`M${-4 + side * 20} 6 Q-6 ${-7 + side * 15} ${-21 - side * 3} 1 Q-7 ${-3 + side * 15} ${-4 + side * 20} 6Z`"
        />
      </g>
      <g :transform="`translate(${bun.x} ${bun.y})`" :opacity="side ** 2">
        <path d="M-10 5C-14 -9 1 -15 8 -7C-1 -11 -10 -6 -10 5Z" />
        <path d="M-7 8 Q-9 -3 3 -6 Q-6 -1 -7 8Z" />
      </g>
    </g>
  </g>
</template>
