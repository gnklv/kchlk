<script setup lang="ts">
import { computed } from "vue";
import { getDumbbellBicepsCurlArm } from "../exercises/domain/dumbbellBicepsCurl";
import {
  createProjection,
  type Camera,
  type Point3,
} from "../exercises/presentation/projection";
import { getFigureProportions } from "./proportions";
import { buildFigure, segment } from "./figure";

const props = defineProps<{
  camera: Camera;
  arm: ReturnType<typeof getDumbbellBicepsCurlArm>;
  woman: boolean;
  trail: boolean;
  muscle: boolean;
  path: readonly Point3[];
}>();
const body = computed(() => buildFigure(props.camera, props.woman));
const project = computed(() => createProjection(props.camera));
const skin = computed(() => (props.woman ? "#efac80" : "#cb845b"));
const shade = computed(() => (props.woman ? "#ce805c" : "#a76142"));
const trace = computed(() =>
  props.path
    .map((p) => {
      const { x, y } = project.value(p);
      return [x, y].join(",");
    })
    .join(" "),
);
const pose = computed(() => {
  const { shoulder, elbow, grip, progress } = props.arm;
  const p = project.value;
  const a = p(shoulder),
    b = p(elbow),
    hand = p(grip);
  const onUpperArm = (t: number) =>
    p([
      shoulder[0] + t * (elbow[0] - shoulder[0]) + 3,
      shoulder[1] + t * (elbow[1] - shoulder[1]),
      shoulder[2] + t * (elbow[2] - shoulder[2]) + 4,
    ]);
  const start = onUpperArm(0.16),
    end = onUpperArm(0.9 - 0.18 * progress);
  const plate = (x: number) => p([grip[0] + x, grip[1], grip[2]]);
  const left = plate(-19),
    right = plate(19);
  const angle =
    (Math.atan2(left.y - right.y, left.x - right.x) * 180) / Math.PI;
  const plateWidth = 5 + 10 * body.value.side;
  return {
    upper: segment(a, b, getFigureProportions(props.woman).armRadius, 10, 3),
    lower: segment(b, hand, 11, 7, 4),
    muscle: segment(start, end, 5, 3, 8 + 5 * progress),
    hand,
    left,
    right,
    angle,
    plateWidth,
  };
});
</script>
<template>
  <svg viewBox="-127 -222 268 459" aria-hidden="true">
    <ellipse
      v-for="(leg, i) in body.legs"
      :key="'shadow' + i"
      :cx="leg.shadow.x"
      :cy="leg.shadow.y"
      rx="47"
      ry="6"
      fill="#d7d6c7"
    />
    <path :d="body.shoulders" :fill="skin" />
    <path :d="body.farArm" :fill="shade" />
    <circle :cx="body.hand.x" :cy="body.hand.y" r="10" :fill="shade" />
    <g v-for="(leg, i) in body.legs" :key="i" :fill="i ? '#386655' : '#295044'">
      <path v-if="!body.nearHip || i === 0" :d="leg.thigh" />
      <path :d="leg.calf" />
      <path :d="leg.shoe" fill="#fffef7" stroke="#244239" stroke-width="2" />
    </g>
    <path :d="body.body" :fill="skin" />
    <path :d="body.pants" fill="#386655" />
    <path v-if="body.nearHip" :d="body.nearHip" fill="#386655" />
    <path :d="body.neck" :fill="shade" />
    <path :d="body.shirt" fill="#fffef8" />
    <circle
      v-if="woman"
      :cx="body.bun.x"
      :cy="body.bun.y"
      r="16"
      fill="#20372e"
    />
    <path :d="body.face" :fill="skin" />
    <path :d="body.hair" fill="#20372e" />
    <ellipse
      :cx="body.ear.x"
      :cy="body.ear.y"
      :rx="4 * body.side"
      ry="6"
      :fill="skin"
    />
    <polyline
      v-if="trail"
      :points="trace"
      fill="none"
      stroke="#bc7324"
      stroke-width="3.2"
      stroke-linecap="round"
      stroke-dasharray="1 8"
    />
    <path :d="pose.upper" :fill="skin" />
    <path v-if="muscle" :d="pose.muscle" fill="#f44e29" />
    <path :d="pose.lower" :fill="skin" />
    <g
      :transform="`translate(${pose.hand.x} ${pose.hand.y}) rotate(${pose.angle})`"
    >
      <rect x="-18" y="-4" width="36" height="8" rx="3" fill="#657870" />
      <rect x="-10" y="-9" width="20" height="18" rx="6" :fill="skin" />
    </g>
    <g
      v-for="(plate, i) in [pose.left, pose.right]"
      :key="i"
      :transform="`translate(${plate.x} ${plate.y}) rotate(${pose.angle})`"
    >
      <ellipse :rx="pose.plateWidth" ry="17" fill="#1e312d" />
      <ellipse :rx="pose.plateWidth * 0.72" ry="13" fill="#465952" />
      <ellipse :rx="pose.plateWidth * 0.32" ry="5" fill="#8a9990" />
    </g>
  </svg>
</template>
