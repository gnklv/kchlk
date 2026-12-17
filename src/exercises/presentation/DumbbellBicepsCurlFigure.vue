<script setup lang="ts">
import HairDetail from "./HairDetail.vue";
import { curlFrame } from "./framing";
import { flexion } from "../domain/body";
import { innerBend } from "./limb";
import { computed, useId } from "vue";
import { getDumbbellBicepsCurlArm } from "../domain/dumbbellBicepsCurl";
import { createProjection, type Camera, type Point3 } from "./projection";
import { getFigureProportions } from "../domain/proportions";
import { buildUpperArm, buildForearm } from "./armAnatomy";
import MovementTrail from "./MovementTrail.vue";
import { buildFigure } from "./figure";

const armClip = useId();
const props = defineProps<{
  camera: Camera;
  description?: string;
  arm: ReturnType<typeof getDumbbellBicepsCurlArm>;
  woman: boolean;
  closeUp: boolean;
  trail: boolean;
  muscle: boolean;
  path: readonly Point3[];
}>();
const body = computed(() => buildFigure(props.camera, props.woman));
const project = computed(() => createProjection(props.camera));
const skin = "#efac80";
const shade = "#ce805c";
const points = computed(() => props.path.map(project.value));
const pose = computed(() => {
  const { shoulder, elbow, grip } = props.arm;
  const p = project.value;
  const a = p(shoulder),
    b = p(elbow),
    hand = p(grip);
  const plate = (x: number) => p([grip[0] + x, grip[1], grip[2]]);
  const left = plate(-19),
    right = plate(19);
  const angle =
    (Math.atan2(left.y - right.y, left.x - right.x) * 180) / Math.PI;
  const plateWidth = 5 + 10 * body.value.side;
  return {
    elbowBend: innerBend(a, b, hand, 10),
    upper: buildUpperArm(
      a,
      b,
      flexion(shoulder, elbow, grip),
      getFigureProportions(props.woman).armRadius,
      body.value.side,
    ),
    lower: buildForearm(b, hand),
    elbow: b,
    hand,
    left,
    right,
    angle,
    plateWidth,
  };
});
const viewBox = computed(() =>
  curlFrame(props.camera, props.closeUp, props.arm.elbow),
);
</script>
<template>
  <svg
    :viewBox="viewBox"
    :aria-hidden="!description"
    :role="description ? 'img' : undefined"
    :aria-label="description"
  >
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
    <path
      v-for="(part, index) in body.farArm"
      :key="'arm' + index"
      :d="part"
      :fill="skin"
    />
    <circle :cx="body.hand.x" :cy="body.hand.y" r="10" :fill="skin" />
    <g v-for="(leg, i) in body.legs" :key="i" :fill="i ? '#386655' : '#295044'">
      <path v-if="!body.nearHip || i === 0" :d="leg.thigh" />
      <path :d="leg.calf" />
      <path :d="leg.shoe" fill="#fffef7" stroke="#244239" stroke-width="2" />
    </g>
    <path :d="body.body" :fill="skin" />
    <path :d="body.pants" fill="#386655" />
    <path v-if="body.nearHip" :d="body.nearHip" fill="#386655" />
    <path :d="body.neck" :fill="skin" />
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
    <HairDetail
      include-bun
      v-if="woman"
      :outline="body.hair"
      :center="body.crown"
      :bun="body.bun"
      :side="body.side"
    />
    <ellipse
      :cx="body.ear.x"
      :cy="body.ear.y"
      :rx="4 * body.side"
      ry="6"
      :fill="skin"
    />
    <path :d="pose.elbowBend" :fill="skin" />
    <g :transform="pose.upper.transform">
      <path :d="pose.upper.outline" :fill="skin" />
      <clipPath :id="armClip"><path :d="pose.upper.outline" /></clipPath>
      <g :clip-path="`url(#${armClip})`">
        <path :d="pose.upper.tendon" fill="#ffe0b7" opacity=".65" />
        <path :d="pose.upper.shoulderShade" :fill="shade" opacity=".53" />
        <path :d="pose.upper.backShade" :fill="shade" opacity=".62" />
        <path
          :d="pose.upper.biceps"
          :fill="muscle ? '#f44e29' : shade"
          :opacity="muscle ? 1 : 0.24"
        />
        <path v-if="muscle" :d="pose.upper.highlight" fill="#ffb483" />
      </g>
    </g>
    <circle :cx="pose.elbow.x" :cy="pose.elbow.y" r="10" :fill="skin" />
    <g :transform="pose.lower.transform">
      <path :d="pose.lower.outline" :fill="skin" />
      <path :d="pose.lower.shadow" :fill="shade" opacity=".6" />
    </g>
    <MovementTrail
      v-if="trail"
      :points
      :progress="arm.progress"
      :hand="pose.hand"
    />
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
    <slot />
  </svg>
</template>
