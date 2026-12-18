<script setup lang="ts">
import type { SquatDynamics } from "../domain/squatDynamics";
import type { BicepsDynamics } from "../domain/bicepsDynamics";
import Ponytail from "../presentation/Ponytail.vue";
import HairDetail from "../presentation/HairDetail.vue";
import { hairView, shortHair, sweptHair } from "../presentation/hair";
import { anteriorVisibility } from "./muscleSurface";
import { headFrame } from "./torso";
import { createTorso } from "../domain/body";
import MuscleLayer from "./MuscleLayer.vue";
import { benchCamera, benchFrame } from "../presentation/benchCamera";
import PulldownTower from "./PulldownTower.vue";
import { projectLateralRaiseMuscles } from "./lateralRaiseMuscles";
import { projectPulldownMuscles } from "./pulldownMuscles";
import { projectDeadliftMuscles } from "./deadliftMuscles";
import { projectBenchMuscles } from "./benchMuscles";
import { projectSquatMuscles } from "./squatMuscles";
import { projectBiceps } from "./biceps";
import { fabricFolds, fabricStripes } from "./fabric";
import { bodyDetails } from "./details";
import { computed, useId } from "vue";
import { createProjection, type Camera } from "../presentation/projection";
import {
  lateralRaiseFrame,
  pulldownFrame,
  deadliftFrame,
  squatFrame,
  curlFrame,
} from "../presentation/framing";
import MovementTrail from "../presentation/MovementTrail.vue";
import { buildSolids, type Figure } from "./model";
import { standingBody, type StandingFigure } from "./physique";
import { getFigureProportions } from "../domain/proportions";
import { createIllustrator } from "./surface";
const props = defineProps<{
  camera: Camera;
  description?: string;
  deep?: boolean;
  hidePlates?: boolean;
  dynamics?: BicepsDynamics | SquatDynamics;
  figure: Figure | StandingFigure;
}>();
const benchView = computed(() =>
  "bench" in props.figure ? benchCamera(props.camera) : undefined,
);
const camera = computed(() => benchView.value?.camera ?? props.camera);
const equipmentOverHair = computed(
  () =>
    !!benchView.value ||
    ("pulldown" in props.figure && camera.value.azimuthDeg < 90),
);
// Keep the depth buffer alive across frames with the same framing.
const bufferMode = computed(() =>
  "pulldown" in props.figure
    ? "pulldown"
    : "bench" in props.figure || "raise" in props.figure
      ? "wide"
      : "standard",
);
const illustrate = computed(() =>
  bufferMode.value === "pulldown"
    ? createIllustrator(184, -330)
    : createIllustrator(bufferMode.value === "wide" ? 224 : 184),
);
const solids = computed(() =>
  "physique" in props.figure
    ? standingBody(props.figure)
    : buildSolids(props.figure, props.dynamics, props.hidePlates),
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
const surfaceLayers = computed(() => {
  const f = props.figure;
  if ("raise" in f && f.muscle)
    return projectLateralRaiseMuscles(solids.value, camera.value, f.raise);
  if ("pulldown" in f && f.muscle)
    return projectPulldownMuscles(
      f.pulldown,
      f.woman,
      camera.value,
      solids.value,
    );
  if ("deadlift" in f && f.muscle)
    return projectDeadliftMuscles(
      solids.value,
      camera.value,
      f.deadlift,
      !!props.deep,
    ).filter(({ groups }) => groups.some((g) => image.value.masks.has(g)));
  if ("bench" in f && f.muscle)
    return projectBenchMuscles(solids.value, camera.value, f.bench, props.deep);
  if (!("pose" in f) || !f.muscle) return [];
  return projectSquatMuscles(
    solids.value,
    camera.value,
    props.deep,
    props.dynamics && "glutes" in props.dynamics ? props.dynamics : undefined,
  ).filter(({ groups }) => groups.some((g) => image.value.masks.has(g)));
});
const fold = computed(() =>
  props.figure.woman ? fabricFolds(solids.value, camera.value) : undefined,
);
const stripes = computed(() =>
  fabricStripes(solids.value, camera.value).filter((s) =>
    image.value.masks.has(s.group),
  ),
);
const strokes = computed(() =>
  bodyDetails(props.figure, camera.value, solids.value).filter((s) =>
    image.value.masks.has(s.group),
  ),
);
const skinOutline = computed(
  () => image.value.paths.find((r) => r.color === "#efac80")?.path ?? "",
);
const viewBox = computed(() => {
  const f = props.figure;
  if ("raise" in f) return lateralRaiseFrame(camera.value, f.closeUp);
  if ("pulldown" in f) return pulldownFrame(camera.value, f.closeUp);
  if ("deadlift" in f) return deadliftFrame(camera.value, f.closeUp);
  if ("bench" in f) return benchFrame(props.camera, f.closeUp);
  if ("physique" in f) return "-103 -220 206 450";
  return "pose" in f
    ? squatFrame(camera.value, f.closeUp)
    : curlFrame(camera.value, f.closeUp, f.arm.elbow);
});
const head = computed(() => {
  const f = props.figure;

  const pose =
    "pulldown" in f
      ? f.pulldown
      : "deadlift" in f
        ? f.deadlift
        : "pose" in f
          ? f.pose
          : undefined;
  const pitch = pose?.pitch ?? 0;
  const trunk = createTorso(
    pose?.center ?? [0, 0, 0],
    pitch,
    0,
    "pulldown" in f ? f.pulldown.extension : 0,
  );
  const local = headFrame(trunk, "deadlift" in f);
  const p = createProjection(camera.value);
  const view = hairView(p, local);
  return {
    back: view.back,
    base: p(local.point(0, 0, 0)),
    scale: view.verticalScale,
    hair: (f.woman ? sweptHair : shortHair)(view),
    tie: p(local.point(0, 45, -20)),
    detail: {
      center: p(local.point(0, 40, 0)),

      side: view.side,
      tilt: (view.tilt * 180) / Math.PI,
    },
  };
});
const shadows = computed(() => {
  if (benchView.value) return [];
  if ("pulldown" in props.figure) {
    const { left, right, floorY } = props.figure.pulldown;
    return [left, right].map(({ ankle }) =>
      createProjection(camera.value)([ankle[0], floorY, ankle[2] + 10]),
    );
  }
  const squat = "pose" in props.figure;
  const foot =
    "deadlift" in props.figure
      ? 36
      : "physique" in props.figure
        ? getFigureProportions(props.figure.woman).hipOffset + 10
        : squat
          ? 55
          : 45;
  const project = createProjection(camera.value);
  return [-1, 1].map((sign) =>
    project([sign * foot, squat ? -211 : -210, squat ? 12 : 10]),
  );
});
const trail = computed(() => {
  const project = createProjection(camera.value);
  const f = props.figure;
  if (!f.trail) return;
  const motion =
    "raise" in f
      ? f.raise
      : "pulldown" in f
        ? f.pulldown
        : "deadlift" in f
          ? f.deadlift
          : "bench" in f
            ? f.bench
            : "pose" in f
              ? f.pose
              : f.arm;
  const hand = "right" in motion ? motion.right : motion;
  const position = "tip" in hand ? hand.tip : hand.grip;
  return {
    progress: motion.progress,
    points: f.path.map(project),
    hand: project(position),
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
      <PulldownTower
        v-if="'pulldown' in figure"
        :camera
        :pose="figure.pulldown"
      />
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
          :stroke="
            color === '#fffef7' || color === '#faf9ee' ? '#244239' : color
          "
          :stroke-width="
            color === '#fffef7' || color === '#faf9ee' ? 1.4 : undefined
          "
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
      </defs>
      <path
        v-for="stripe in stripes"
        :key="stripe.group"
        :d="stripe.d"
        :fill="stripe.color"
        :opacity="
          stripe.group === 'top' ? 0.45 : surfaceLayers.length ? 0.3 : 0.52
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
        v-for="layer in surfaceLayers"
        :key="layer.key"
        :muscle="layer.muscle"
        :torque="layer.torque"
        :opacity="layer.opacity"
        :clip-path="`url(#${id}-surface-${layer.key})`"
      />
      <g
        :clip-path="equipmentOverHair ? `url(#${id}-hair-visible)` : undefined"
      >
        <g fill="#20372e">
          <path :d="head.hair" />
          <path
            v-if="!figure.woman && head.back && !('deadlift' in figure)"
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
          v-if="figure.woman && head.back"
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
