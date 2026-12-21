<script setup lang="ts">
import { computed, useId } from "vue";
import Ponytail from "../presentation/Ponytail.vue";
import HairDetail from "../presentation/HairDetail.vue";
import MovementTrail from "../presentation/MovementTrail.vue";
import { benchCamera } from "../presentation/benchCamera";
import { createProjection, type Camera } from "../presentation/projection";
import MuscleLayer from "./MuscleLayer.vue";
import CableTower from "./CableTower.vue";
import { anteriorVisibility } from "./muscleSurface";
import { projectBiceps } from "./biceps";
import { fabricFolds, fabricStripes } from "./fabric";
import { bodyDetails } from "./details";
import type { Figure } from "./model";
import { standingBody, type StandingFigure } from "./physique";
import { createIllustrator } from "./surface";
import {
  figureTrunk,
  projectHead,
  projectShadows,
  frameBounds,
  muscleLayers,
} from "./scene";
const props = withDefaults(
  defineProps<{
    camera: Camera;
    description?: string;
    deep?: boolean;
    figure: Figure | StandingFigure;
  }>(),
  { deep: undefined },
);
const benchView = computed(() =>
  "bench" in props.figure ||
  "ezExtension" in props.figure ||
  ("fly" in props.figure && props.figure.fly.kind === "flat")
    ? benchCamera(props.camera)
    : undefined,
);
const camera = computed(() => benchView.value?.camera ?? props.camera);
// All supported views rotate through the model's right side. Use only
// visible surfaces from the depth buffer so the far arm stays behind hair.
const nearArm = ["upper-arm1", "forearm1", "hand1"];
const hairForeground = computed(() => {
  const f = props.figure;
  if ("rig" in f) return nearArm;
  if ("press" in f || "standingPress" in f)
    return [...nearArm, "near-dumbbell"];
  if ("ezExtension" in f) return [...nearArm, "barbell"];
  if ("ropeExtension" in f)
    return camera.value.azimuthDeg >= 90 ? [...nearArm, "rope"] : nearArm;
  return undefined;
});
const cable = computed(() =>
  "cablePull" in props.figure
    ? props.figure.cablePull
    : "straightArm" in props.figure
      ? props.figure.straightArm
      : "pushdown" in props.figure
        ? props.figure.pushdown
        : "ropeExtension" in props.figure
          ? props.figure.ropeExtension
          : undefined,
);
const equipmentOverHair = computed(
  () =>
    (!!benchView.value && !("ezExtension" in props.figure)) ||
    (("pullUp" in props.figure || "assisted" in props.figure) &&
      camera.value.azimuthDeg < 90) ||
    (!!cable.value && camera.value.azimuthDeg < 90),
);
// Keep the depth buffer alive across frames with the same framing.
const bufferSizes = {
  expanded: [280, -321, 285],
  ropeExtension: [300, -310],
  straightArm: [272, -300],
  pullUp: [184, -330, 292],
  lunge: [245, -236, 303],
  overhead: [184, -302],
  large: [260, -285],
  row: [258],
  cablePull: [184, -330],
  wide: [224],
  standard: [184],
} as const;
const bufferMode = computed(() => {
  const f = props.figure;
  if ("rig" in f) return "expanded";
  if ("lowCable" in f || "seatedCalf" in f || "inclineCurl" in f) return "row";
  if ("ropeExtension" in f) return "ropeExtension";
  if ("sidePlank" in f || "ezExtension" in f) return "large";
  if ("straightArm" in f) return "straightArm";
  if ("bridge" in f || "hack" in f) return "row";
  if ("fly" in f || "reverseFly" in f) return "large";
  if ("assisted" in f || "pullUp" in f) return "pullUp";
  if ("lunge" in f || "splitSquat" in f) return "lunge";
  if ("press" in f || "standingPress" in f) return "overhead";
  if (cable.value) return cable.value.station === "low" ? "row" : "cablePull";
  if (("bench" in f && f.bench.pitch) || "sled" in f) return "large";
  if (
    "plank" in f ||
    "barCurl" in f ||
    "freeRow" in f ||
    "crunch" in f ||
    "legCurl" in f
  )
    return "row";
  if (
    "seatedCurl" in f ||
    "legExtension" in f ||
    "thrust" in f ||
    "bench" in f ||
    "raise" in f
  )
    return "wide";
  return "standard";
});
const illustrate = computed(() =>
  createIllustrator(...bufferSizes[bufferMode.value]),
);
const solids = computed(() =>
  "physique" in props.figure ? standingBody(props.figure) : props.figure.solids,
);
const image = computed(() => illustrate.value(solids.value, camera.value));
const id = useId();
const biceps = computed(() => {
  const f = props.figure;
  if (
    !("arm" in f) ||
    !f.muscle ||
    !anteriorVisibility(camera.value.azimuthDeg)
  )
    return;
  const arm = solids.value.find((part) => part.biceps);
  if (arm?.group && image.value.masks.has(arm.group))
    return projectBiceps(arm, camera.value);
});
const skinLayers = [
  { width: 3.6, opacity: 0.09 },
  { width: 2.2, opacity: 0.17 },
  { width: 1.15, opacity: 0.58 },
];

const trunk = computed(() => figureTrunk(props.figure));
const surfaceLayers = computed(() =>
  muscleLayers(
    props.figure,
    camera.value,
    props.deep ?? "seatedCalf" in props.figure,
    image.value.masks,
  ),
);
const fold = computed(() =>
  props.figure.woman ? fabricFolds(solids.value, camera.value) : undefined,
);
const stripes = computed(() =>
  fabricStripes(solids.value, camera.value).filter((s) =>
    image.value.masks.has(s.group),
  ),
);
const strokes = computed(() =>
  bodyDetails(props.figure, camera.value, solids.value, trunk.value).filter(
    (s) => image.value.masks.has(s.group),
  ),
);
const skinOutline = computed(
  () => image.value.paths.find((r) => r.color === "var(--skin)")?.path ?? "",
);

const viewBox = computed(() => frameBounds(props.figure, props.camera));
const head = computed(() =>
  projectHead(props.figure, camera.value, trunk.value),
);
const shadows = computed(() => projectShadows(props.figure, camera.value));
const dynamics = computed(() =>
  "physique" in props.figure ? undefined : props.figure.dynamics,
);
const trajectory = computed(() =>
  "physique" in props.figure ? [] : props.figure.path,
);
const points = computed(() =>
  trajectory.value.map(createProjection(camera.value)),
);
const trail = computed(() => {
  const f = props.figure;
  if (!f.trail) return;
  return {
    progress: f.progress,
    points: points.value,
    hand: createProjection(camera.value)(f.marker),
  };
});
</script>
<template>
  <svg
    :viewBox
    :aria-hidden="!description"
    :aria-label="description"
    :role="description ? 'img' : undefined"
  >
    <g :transform="benchView ? `rotate(${benchView.roll})` : undefined">
      <CableTower v-if="cable" :camera :pose="cable" />
      <ellipse
        v-for="(p, i) in shadows"
        :key="i"
        :cx="p.x"
        :cy="p.y"
        rx="47"
        ry="6"
        fill="var(--ground)"
      />
      <Ponytail
        v-if="figure.woman && !('bridge' in figure)"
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
          :stroke="
            color === 'var(--shoe)' || color === 'var(--shoe-far)'
              ? 'var(--shoe-edge)'
              : color
          "
          paint-order="stroke fill"
        />
      </g>
      <defs>
        <clipPath
          v-for="layer in surfaceLayers"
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
        <clipPath v-if="equipmentOverHair" :id="id + '-hair-visible'">
          <path
            :d="
              'M-240 -340H240V260H-240Z ' + (image.masks.get('barbell') ?? '')
            "
            clip-rule="evenodd"
          />
        </clipPath>
        <mask
          v-if="hairForeground"
          :id="id + '-press-hair'"
          maskUnits="userSpaceOnUse"
          x="-184"
          y="-302"
          width="368"
          height="554"
        >
          <rect x="-184" y="-302" width="368" height="554" fill="white" />
          <path
            v-for="group in hairForeground"
            :key="group"
            :d="image.masks.get(group)"
            fill="black"
            fill-rule="evenodd"
            stroke="black"
            stroke-width=".85"
            stroke-linejoin="round"
          />
        </mask>
      </defs>
      <path
        v-for="stripe in stripes"
        :key="stripe.group"
        :d="stripe.d"
        :fill="stripe.color"
        :opacity="
          stripe.group === 'top' || stripe.group === 'waist'
            ? 0.96
            : surfaceLayers.length
              ? 0.3
              : 0.52
        "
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
          v-for="surface in hairForeground ? ['torso', 'face'] : ['torso']"
          :key="surface"
          v-show="!('pose' in figure) && image.masks.has(surface)"
          :opacity="0.33 * head.detail.side ** 2"
          :clip-path="`url(#${id}${surface})`"
          stroke="var(--skin-line)"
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
        <path
          v-if="image.fingers"
          :d="image.fingers"
          fill="none"
          stroke="var(--skin-line)"
          opacity=".71"
          stroke-width=".94"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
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
        v-for="layer in surfaceLayers"
        :key="layer.key"
        :muscle="layer.muscle"
        :torque="layer.torque"
        :opacity="layer.opacity"
        :clip-path="`url(#${id}-surface-${layer.key})`"
      />
      <slot name="overlay" :prefix="id" :masks="image.masks" />
      <g
        :mask="hairForeground ? `url(#${id}-press-hair)` : undefined"
        :clip-path="equipmentOverHair ? `url(#${id}-hair-visible)` : undefined"
      >
        <g fill="var(--hair)">
          <path :d="head.hair" />
          <path
            v-if="
              !figure.woman &&
              head.back &&
              !('crunch' in figure) &&
              !('sled' in figure) &&
              !('freeRow' in figure) &&
              !('dumbbellHinge' in figure) &&
              !('deadlift' in figure) &&
              !('bridge' in figure) &&
              !('hack' in figure) &&
              !('straightArm' in figure) &&
              !('thrust' in figure)
            "
            :transform="`translate(${head.base.x} ${head.base.y}) rotate(${head.detail.tilt}) scale(1 ${head.scale})`"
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
          v-if="figure.woman && head.back && !('bridge' in figure)"
          :root="head.tie"
          :side="head.detail.side"
          :tilt="head.detail.tilt"
          :opacity="Math.min(1, head.back * 2)"
        />
      </g>
      <MovementTrail v-if="trail" v-bind="trail" />
    </g>
    <slot />
  </svg>
</template>
