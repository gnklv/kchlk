<script setup lang="ts">
import HairDetail from "../../exercises/presentation/HairDetail.vue";
import { shortHair } from "../../exercises/presentation/hair";
import { createTorso } from "../../exercises/domain/body";
import { bodyDetails } from "./details";
import { computed, useId } from "vue";
import {
  createProjection,
  type Camera,
} from "../../exercises/presentation/projection";
import { squatFrame, curlFrame } from "../../exercises/presentation/framing";
import MovementTrail from "../../exercises/presentation/MovementTrail.vue";
import { buildSolids, type Figure } from "./model";
import { createIllustrator } from "./surface";
const props = defineProps<{ camera: Camera; figure: Figure }>();
const illustrate = createIllustrator();
const solids = computed(() => buildSolids(props.figure));
const image = computed(() => illustrate(solids.value, props.camera));
const id = useId();
const skinLayers = [
  { width: 3.6, opacity: 0.09 },
  { width: 2.2, opacity: 0.17 },
  { width: 1.15, opacity: 0.58 },
];
const strokes = computed(() => {
  const details = bodyDetails(props.figure, props.camera, solids.value).filter(
    (s) => image.value.masks.has(s.group),
  );
  return {
    skin: details.filter((s) => !s.group.startsWith("muscle")),
    highlights: details.filter((s) => s.group.startsWith("muscle")),
  };
});
const skinOutline = computed(
  () => image.value.paths.find((r) => r.color === "#efac80")?.path ?? "",
);
const viewBox = computed(() => {
  const f = props.figure;
  return "pose" in f
    ? squatFrame(props.camera, f.closeUp)
    : curlFrame(props.camera, f.closeUp, f.arm.elbow);
});
const head = computed(() => {
  const f = props.figure;

  const pitch = "pose" in f ? f.pose.pitch : 0;
  const trunk = createTorso("pose" in f ? f.pose.center : [0, 0, 0], pitch, 0);
  const base = trunk.point(0, 142, 3);
  const turn = pitch * 0.36;
  const local = createTorso(base, turn, 0);
  const p = createProjection(props.camera);
  const side = Math.sin((props.camera.azimuthDeg * Math.PI) / 180);
  return {
    hair: shortHair(props.camera, base, turn),
    detail: {
      outline:
        image.value.paths.find((region) => region.color === "#20372e")?.path ??
        "",
      center: p(local.point(0, 40, 0)),
      bun: p(local.point(0, 43, -26)),
      side,
      tilt: (turn * side * 180) / Math.PI,
    },
  };
});
const shadows = computed(() => {
  const squat = "pose" in props.figure;
  const project = createProjection(props.camera);
  return [-1, 1].map((sign) =>
    project([sign * (squat ? 55 : 45), squat ? -211 : -210, squat ? 12 : 10]),
  );
});
const trail = computed(() => {
  const project = createProjection(props.camera);
  const f = props.figure;
  const position = "pose" in f ? f.pose.right.tip : f.arm.grip;
  return {
    progress: "pose" in f ? f.pose.progress : f.arm.progress,
    points: f.path.map(project),
    hand: project(position),
  };
});
</script>
<template>
  <svg :viewBox aria-hidden="true">
    <ellipse
      v-for="(p, i) in shadows"
      :key="i"
      :cx="p.x"
      :cy="p.y"
      rx="47"
      ry="6"
      fill="#d7d6c7"
    />
    <g fill-rule="evenodd" stroke-width=".85" stroke-linejoin="round">
      <path
        v-for="{ color, path } in image.paths"
        :key="color"
        :d="path"
        :fill="color"
        :stroke="color === '#fffef7' || color === '#faf9ee' ? '#244239' : color"
        :stroke-width="
          color === '#fffef7' || color === '#faf9ee' ? 1.4 : undefined
        "
      />
    </g>
    <defs>
      <clipPath :id="id + '-skin'">
        <path :d="skinOutline" clip-rule="evenodd" />
      </clipPath>
      <clipPath
        v-for="[group, path] in image.masks"
        :key="group"
        :id="id + group"
      >
        <path :d="path" clip-rule="evenodd" />
      </clipPath>
    </defs>
    <g :clip-path="`url(#${id}-skin)`">
      <g
        v-for="layer in skinLayers"
        :key="layer.width"
        :opacity="layer.opacity"
        :stroke-width="layer.width"
        fill="none"
        stroke-linecap="round"
      >
        <path
          v-for="(s, i) in strokes.skin"
          :key="i"
          :d="s.d"
          :opacity="s.opacity"
          :stroke="s.color"
          :clip-path="`url(#${id + s.group})`"
        />
      </g>
    </g>
    <g fill="none" stroke-width="1.45" stroke-linecap="round">
      <path
        v-for="(s, i) in strokes.highlights"
        :key="i"
        :d="s.d"
        :opacity="s.opacity"
        :stroke="s.color"
        :clip-path="`url(#${id + s.group})`"
      />
    </g>
    <HairDetail v-if="figure.woman" v-bind="head.detail" />
    <path v-else :d="head.hair" fill="#20372e" />
    <MovementTrail v-if="figure.trail" v-bind="trail" />
    <slot />
  </svg>
</template>
