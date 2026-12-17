<script setup lang="ts">
import { computed } from "vue";
import type { InspectionPose } from "../exercises/domain/inspection";
import {
  createProjection,
  type Camera,
} from "../exercises/presentation/projection";
const props = defineProps<{
  pose: InspectionPose;
  camera: Camera;
  mini?: boolean;
}>();
const project = computed(() => createProjection(props.camera));
const lines = computed(() =>
  props.pose.bones
    .map(([a, b]) => {
      const start = project.value(a),
        end = project.value(b);
      return `M${start.x} ${start.y}L${end.x} ${end.y}`;
    })
    .join(""),
);
const joints = computed(() =>
  props.pose.angles.map(({ point }) => project.value(point)),
);
const contacts = computed(() =>
  props.pose.contacts.map(({ point }) => project.value(point)),
);
</script>
<template>
  <g
    class="skeleton"
    aria-hidden="true"
    pointer-events="none"
    stroke="#123f38"
    stroke-linecap="round"
    fill="none"
  >
    <path v-if="!mini" :d="lines" stroke="#fffef7" stroke-width="6" />
    <path :d="lines" :stroke-width="mini ? 11 : 3" />
    <circle
      v-for="(p, i) in joints"
      :key="i"
      :cx="p.x"
      :cy="p.y"
      :r="mini ? 8 : 5.5"
      fill="#fffef7"
      :stroke-width="mini ? 5 : 2.8"
    />
    <rect
      v-for="(p, i) in contacts"
      :key="'c' + i"
      :x="p.x - (mini ? 10 : 7)"
      :y="p.y - (mini ? 10 : 7)"
      :width="mini ? 20 : 14"
      :height="mini ? 20 : 14"
      rx="3"
      fill="#f7b548"
      stroke-width="2.5"
    />
  </g>
</template>
