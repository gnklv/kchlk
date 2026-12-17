<script setup lang="ts">
import { useId } from "vue";
import type { projectBiceps } from "./biceps";
defineProps<{ muscle: NonNullable<ReturnType<typeof projectBiceps>> }>();
const id = useId();
</script>
<template>
  <g>
    <defs>
      <linearGradient
        :id="id"
        gradientUnits="userSpaceOnUse"
        :x1="muscle.start.x"
        :y1="muscle.start.y"
        :x2="muscle.end.x"
        :y2="muscle.end.y"
      >
        <stop stop-color="#ffcf9f" stop-opacity="0" />
        <stop offset=".29" stop-color="#dc5639" />
        <stop offset=".52" stop-color="#d93f26" />
        <stop offset=".7" stop-color="#ed6038" />
        <stop offset="1" stop-color="#ffe1b7" stop-opacity="0" />
      </linearGradient>
    </defs>
    <g :fill="`url(#${id})`" :opacity="0.79 + 0.26 * muscle.swell">
      <path
        v-for="(layer, index) in muscle.layers"
        :key="index"
        :d="layer.d"
        :opacity="layer.opacity"
      />
    </g>
    <path
      v-for="(d, i) in muscle.fibres"
      :key="i"
      :d="d"
      :fill="i % 2 ? '#a33827' : '#ffd098'"
      :opacity="i % 2 ? 0.21 : 0.47"
    />
  </g>
</template>
