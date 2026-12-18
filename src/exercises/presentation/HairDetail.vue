<script setup lang="ts">
import { useId } from "vue";
import type { Point } from "./projection";
const props = defineProps<{
  outline: string;
  center: Point;
  woman: boolean;
  side: number;
  tilt?: number;
  back?: number;
}>();
const id = useId();
function templeX() {
  const front = Math.sqrt(Math.max(0, 1 - props.side ** 2));
  return -21 * front + 5 * props.side;
}
</script>
<template>
  <g fill="var(--hair-light)" opacity=".8">
    <clipPath :id="id">
      <path :d="outline" clip-rule="evenodd" />
    </clipPath>
    <g :clip-path="`url(#${id})`">
      <g :transform="`translate(${center.x} ${center.y}) rotate(${tilt ?? 0})`">
        <template v-if="woman">
          <path
            :d="`M${9 + side * 12} -2 Q${-3 + side * 4} -15 -18 ${-4 + side * 4} Q-3 -18 ${9 + side * 12} -2Z`"
          />
          <path
            :d="`M${-6 + side * 23} 5 Q-6 ${-6 + side * 14} ${-22 - side * 2} 1 Q-7 ${-3 + side * 14} ${-6 + side * 23} 5Z`"
          />
          <path :opacity="side" d="M-22 6Q-17 17 -3 15Q-17 20 -22 6" />
        </template>
        <path
          v-else
          d="M-16 -1Q-10 -14 11 -12Q-8 -10 -16 -1 M-9 1Q-3 -7 17 -8Q0 -5 -9 1"
        />
      </g>
    </g>
  </g>
  <g
    v-if="woman && !back"
    fill="var(--hair)"
    :transform="`translate(${center.x} ${center.y}) rotate(${tilt ?? 0})`"
  >
    <path
      :transform="`translate(${templeX()} ${side * 4}) scale(${1 - side ** 4})`"
      d="M2 3C-2 11 5 16 1 22C3 15 -4 13 -2 4L0 0Z"
    />
  </g>
</template>
