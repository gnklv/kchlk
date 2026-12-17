<script setup lang="ts">
import { torqueColour } from "./torqueColour";
import { computed, useId } from "vue";
import type { ProjectedMuscle } from "./muscleSurface";
const props = defineProps<{ muscle: ProjectedMuscle; torque?: number }>();
const colour = computed(() => torqueColour(props.torque ?? 0));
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
        <stop
          :stop-color="muscle.throughFabric ? '#b9553d' : '#ffcf9f'"
          stop-opacity="0"
        />
        <stop offset=".29" :stop-color="colour" />
        <stop offset=".52" :stop-color="colour" />
        <stop offset=".7" :stop-color="colour" />
        <stop
          offset="1"
          :stop-color="muscle.throughFabric ? '#cd5939' : '#ffe1b7'"
          stop-opacity="0"
        />
      </linearGradient>
    </defs>
    <g
      :fill="`url(#${id})`"
      :opacity="muscle.throughFabric ? 0.84 + 0.05 * muscle.swell : 0.88"
    >
      <path
        v-for="(layer, index) in muscle.layers"
        :key="index"
        :d="layer.d"
        :opacity="layer.opacity"
      />
    </g>
    <path
      v-if="muscle.deepArea"
      :d="muscle.deepArea"
      fill="#9c3227"
      opacity=".48"
    />
    <path
      v-for="(d, i) in muscle.divisions"
      :key="'division' + i"
      :d="d"
      fill="#822a1c"
      opacity=".48"
    />
    <path
      v-for="(d, i) in muscle.fibres"
      :key="i"
      :d="d"
      fill="#ffdaa3"
      opacity=".39"
    />
  </g>
</template>
