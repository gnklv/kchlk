<script setup lang="ts">
import type { SquatDynamics } from "../../exercises/domain/squatDynamics";
import type { BicepsDynamics } from "../../exercises/domain/bicepsDynamics";
import Ponytail from "../../exercises/presentation/Ponytail.vue";
import HairDetail from "../../exercises/presentation/HairDetail.vue";
import { shortHair, sweptHair } from "../../exercises/presentation/hair";
import { anteriorVisibility } from "./muscleSurface";
import { createTorso } from "../../exercises/domain/body";
import MuscleLayer from "./MuscleLayer.vue";
import { projectSquatMuscles } from "./squatMuscles";
import { projectBiceps } from "./biceps";
import { fabricFolds, fabricStripes } from "./fabric";
import { bodyDetails } from "./details";
import { computed, useId } from "vue";
import {
  createProjection,
  type Camera,
} from "../../exercises/presentation/projection";
import { squatFrame, curlFrame } from "../../exercises/presentation/framing";
import MovementTrail from "../../exercises/presentation/MovementTrail.vue";
import { buildSolids, type Figure } from "./model";
import { standingBody, type StandingFigure } from "./physique";
import { getFigureProportions } from "../../exercises/domain/proportions";
import { createIllustrator } from "./surface";
const props = defineProps<{
  camera: Camera;
  deep?: boolean;
  dynamics?: BicepsDynamics | SquatDynamics;
  figure: Figure | StandingFigure;
}>();
const illustrate = createIllustrator();
const solids = computed(() =>
  "physique" in props.figure
    ? standingBody(props.figure)
    : buildSolids(props.figure, props.dynamics),
);
const image = computed(() => illustrate(solids.value, props.camera));
const id = useId();
const biceps = computed(() => {
  const f = props.figure;
  if (
    !("arm" in f) ||
    !f.muscle ||
    !anteriorVisibility(props.camera.azimuthDeg)
  )
    return;
  const arm = solids.value.find((part) => part.biceps);
  if (arm?.group && image.value.masks.has(arm.group))
    return projectBiceps(arm, props.camera);
});
const skinLayers = [
  { width: 3.6, opacity: 0.09 },
  { width: 2.2, opacity: 0.17 },
  { width: 1.15, opacity: 0.58 },
];
const squatLayers = computed(() => {
  const f = props.figure;
  if (!("pose" in f) || !f.muscle) return [];
  return projectSquatMuscles(
    solids.value,
    props.camera,
    props.deep,
    props.dynamics && "glutes" in props.dynamics ? props.dynamics : undefined,
  ).filter(({ groups }) => groups.some((g) => image.value.masks.has(g)));
});
const fold = computed(() =>
  props.figure.woman ? fabricFolds(solids.value, props.camera) : undefined,
);
const stripes = computed(() =>
  fabricStripes(solids.value, props.camera).filter((s) =>
    image.value.masks.has(s.group),
  ),
);
const strokes = computed(() =>
  bodyDetails(props.figure, props.camera, solids.value).filter((s) =>
    image.value.masks.has(s.group),
  ),
);
const skinOutline = computed(
  () => image.value.paths.find((r) => r.color === "#efac80")?.path ?? "",
);
const viewBox = computed(() => {
  const f = props.figure;
  if ("physique" in f) return "-103 -220 206 450";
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
    back: Math.max(0, -Math.cos((props.camera.azimuthDeg * Math.PI) / 180)),
    base: p(base),
    hair: (f.woman ? sweptHair : shortHair)(props.camera, base, turn),
    tie: p(local.point(0, 45, -20)),
    detail: {
      center: p(local.point(0, 40, 0)),

      side,
      tilt: (turn * side * 180) / Math.PI,
    },
  };
});
const shadows = computed(() => {
  const squat = "pose" in props.figure;
  const foot =
    "physique" in props.figure
      ? getFigureProportions(props.figure.woman).hipOffset + 10
      : squat
        ? 55
        : 45;
  const project = createProjection(props.camera);
  return [-1, 1].map((sign) =>
    project([sign * foot, squat ? -211 : -210, squat ? 12 : 10]),
  );
});
const trail = computed(() => {
  const project = createProjection(props.camera);
  const f = props.figure;
  if (!f.trail) return;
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
    <Ponytail
      v-if="figure.woman"
      :root="head.tie"
      :side="head.detail.side"
      :tilt="head.detail.tilt"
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
      <clipPath
        v-for="layer in squatLayers"
        :key="layer.key"
        :id="id + '-surface-' + layer.key"
      >
        <path
          v-for="group in layer.groups"
          :key="group"
          :d="image.masks.get(group)"
          clip-rule="evenodd"
        />
      </clipPath>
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
    <path
      v-for="stripe in stripes"
      :key="stripe.group"
      :d="stripe.d"
      :fill="stripe.color"
      :opacity="stripe.group === 'top' ? 0.45 : squatLayers.length ? 0.3 : 0.52"
      :clip-path="`url(#${id}${stripe.group})`"
    />
    <g
      v-if="fold && image.masks.has(fold.group)"
      :clip-path="`url(#${id}${fold.group})`"
      :fill="fold.color"
      :opacity="fold.opacity"
    >
      <path
        :d="fold.d"
        :stroke="fold.color"
        stroke-width="2"
        stroke-linejoin="round"
        opacity=".18"
      />
      <path :d="fold.d" />
    </g>
    <g :clip-path="`url(#${id}-skin)`">
      <g
        v-if="!('pose' in figure) && image.masks.has('torso')"
        :opacity="0.33 * head.detail.side ** 2"
        :clip-path="`url(#${id}torso)`"
        stroke="#a95537"
        stroke-width="2.4"
        fill="none"
      >
        <path
          v-for="part in ['deltoid', 'upper-arm1', 'forearm1', 'hand1']"
          :key="part"
          :d="image.masks.get(part)"
        />
      </g>
      <g
        v-for="layer in skinLayers"
        :key="layer.width"
        :opacity="layer.opacity"
        :stroke-width="layer.width"
        fill="none"
        stroke-linecap="round"
      >
        <path
          v-for="(s, i) in strokes"
          :key="i"
          :d="s.d"
          :opacity="s.opacity"
          :stroke="s.color"
          :clip-path="`url(#${id + s.group})`"
        />
      </g>
      <MuscleLayer
        v-if="biceps"
        :opacity="anteriorVisibility(camera.azimuthDeg)"
        :muscle="biceps"
        :torque="
          dynamics && 'relativeTorque' in dynamics
            ? dynamics.relativeTorque
            : undefined
        "
        :clip-path="`url(#${id}upper-arm1)`"
      />
    </g>
    <MuscleLayer
      v-for="layer in squatLayers"
      :key="layer.key"
      :muscle="layer.muscle"
      :torque="layer.torque"
      :opacity="layer.opacity"
      :clip-path="`url(#${id}-surface-${layer.key})`"
    />
    <g fill="#20372e">
      <path :d="head.hair" />
      <path
        v-if="!figure.woman && head.back"
        :transform="`translate(${head.base.x} ${head.base.y})`"
        :d="`M-21 -30 Q-24 -46 0 -46 Q24 -46 21 -30 L18 ${-30 + head.back * 17} Q0 ${-27 + head.back * 25} -18 ${-30 + head.back * 17}Z`"
      />
    </g>
    <HairDetail
      v-bind="head.detail"
      :woman="figure.woman"
      :back="head.back"
      :outline="head.hair"
    />
    <Ponytail
      v-if="figure.woman && head.back"
      :root="head.tie"
      :side="head.detail.side"
      :opacity="Math.min(1, head.back * 2)"
    />
    <MovementTrail v-if="trail" v-bind="trail" />
    <slot />
  </svg>
</template>
