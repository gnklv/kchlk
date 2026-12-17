<script setup lang="ts">
import { computed } from "vue";
import { getDumbbellBicepsCurlPose } from "../domain/dumbbellBicepsCurl";
import womanSide from "./art/woman-side.svg";
import womanFront from "./art/woman-front.svg";
import manSide from "./art/man-side.svg";
import manFront from "./art/man-front.svg";

const props = defineProps<{
  cycle: number;
  front: boolean;
  woman: boolean;
  muscle: boolean;
  trail: boolean;
}>();
const body = computed(() =>
  props.woman
    ? props.front
      ? womanFront
      : womanSide
    : props.front
      ? manFront
      : manSide,
);
const pose = computed(() => getDumbbellBicepsCurlPose(props.cycle));
const skin = computed(() => (props.woman ? "#efad84" : "#c88760"));
const hand = computed(() => [
  props.front ? -3 : pose.value.forward,
  pose.value.down,
]);
const length = computed(() => Math.hypot(...hand.value));
const rotation = computed(
  () =>
    (-Math.atan2(props.front ? -3 : pose.value.forward, pose.value.down) *
      180) /
    Math.PI,
);
const start = getDumbbellBicepsCurlPose(0);
const end = getDumbbellBicepsCurlPose(0.5);
const arc = computed(() =>
  props.front
    ? `M-3 ${start.down}V${end.down}`
    : `M${start.forward} ${start.down} A73 73 0 0 0 ${end.forward} ${end.down}`,
);
</script>
<template>
  <svg
    viewBox="85 35 350 460"
    role="img"
    :aria-label="
      'Сгибание руки с гантелью, вид ' + (front ? 'спереди' : 'сбоку')
    "
  >
    <image :href="body" width="500" height="500" />
    <g
      :transform="front ? 'translate(200 214)' : 'translate(253 214)'"
      :fill="skin"
    >
      <path
        v-if="trail"
        :d="arc"
        fill="none"
        stroke="#b97730"
        stroke-width="2.8"
        stroke-dasharray="3 5"
      />
      <path
        :transform="front ? 'rotate(5.36)' : 'rotate(-2.68)'"
        :d="
          woman
            ? 'M-14 -64a14 14 0 0 1 28 0L10 0H-10Z'
            : 'M-17 -64a17 17 0 0 1 34 0L10 0H-10Z'
        "
      />
      <g
        v-if="muscle"
        :transform="`translate(${front ? 6 : 3} -54) scale(${1 + 0.35 * pose.progress} ${1 - 0.28 * pose.progress})`"
      >
        <path d="M0 0C12 14 10 38 1 49C-7 31 -8 18 0 0" fill="#f74b23" />
        <path d="M2 8 Q9 26 2 40" stroke="#ffd2ae" fill="none" />
      </g>
      <circle r="11" />
      <path
        :d="`M-11 0 A11 11 0 0 1 11 0 Q12 ${length * 0.3} 6 ${length} h-12 Z`"
        :transform="`rotate(${rotation})`"
      />
      <g :transform="`translate(${hand})`">
        <g v-if="front">
          <rect x="-23" y="-3" width="46" height="6" fill="#87968e" />
          <rect
            v-for="x in [-26, 14]"
            :key="x"
            :x="x"
            y="-16"
            width="12"
            height="32"
            rx="3"
            fill="#20312f"
          />
          <rect x="-11" y="-8" width="22" height="16" rx="5" />
          <path d="M-6 -6V1M0 -6V1M6 -6V1" stroke="#a6634b" />
        </g>
        <g v-else>
          <circle r="19" fill="#20312f" />
          <circle r="14" fill="#425451" />
          <circle r="7" fill="#87968e" />
          <circle r="4" fill="#20312f" />
        </g>
      </g>
    </g>
  </svg>
</template>
