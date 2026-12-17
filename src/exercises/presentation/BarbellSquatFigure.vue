<script setup lang="ts">
import HairDetail from "./HairDetail.vue";
import { squatFrame } from "./framing";
import { lengths, flexion } from "../domain/body";
import { computed, useId } from "vue";
import type { getBarbellSquatPose } from "../domain/barbellSquat";
import { innerBend, limbOutline, detailVisibility } from "./limb";
import { buildFigure } from "./figure";
import { createProjection, type Camera, type Point3 } from "./projection";
import { getFigureProportions } from "../domain/proportions";
import MovementTrail from "./MovementTrail.vue";

const uid = useId();
type SquatPose = ReturnType<typeof getBarbellSquatPose>;
const props = defineProps<{
  pose: SquatPose;
  camera: Camera;
  woman: boolean;
  muscle: boolean;
  trail: boolean;
  closeUp: boolean;
  description?: string;
  path: readonly Point3[];
}>();
const body = computed(() => buildFigure(props.camera, props.woman));
const project = computed(() => createProjection(props.camera));
const points = computed(() => props.path.map(project.value));
const bar = computed(() => {
  const p = project.value;
  const left = p(props.pose.left.tip),
    right = p(props.pose.right.tip);
  const angle =
    (Math.atan2(left.y - right.y, left.x - right.x) * 180) / Math.PI;
  const foreshortening = Math.abs(
    Math.sin((props.camera.azimuthDeg * Math.PI) / 180) *
      Math.cos((props.camera.elevationDeg * Math.PI) / 180),
  );
  return { left, right, angle, width: 6 + 24 * foreshortening };
});
const trunk = computed(() => {
  const origin = project.value(props.pose.center);
  const left = project.value(props.pose.left.shoulder);
  const right = project.value(props.pose.right.shoulder);
  const dx = (left.x + right.x) / 2 - origin.x;
  const dy = (left.y + right.y) / 2 - origin.y;
  const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const elevation = (props.camera.elevationDeg * Math.PI) / 180;
  const shorten = Math.hypot(dx, dy) / (lengths.torso * Math.cos(elevation));
  // Match the shoulder midpoint in every view, keeping the head at full size.
  return {
    base: `translate(${origin.x} ${origin.y}) rotate(${angle}) scale(1 ${shorten})`,
    head: `translate(0 ${-121 * Math.cos(elevation)}) rotate(${-angle * 0.55}) scale(1 ${1 / shorten}) translate(0 ${121 * Math.cos(elevation)})`,
  };
});
// Foreshortened thighs share one continuous waistband in frontal views.
const frontal = computed(() => Math.max(0, 1 - props.camera.azimuthDeg / 40));
const pelvis = computed(() => {
  const center = project.value(props.pose.center);
  const { waist, hipOffset, thighRadius } = getFigureProportions(props.woman);
  const side = body.value.side;
  const pitch = props.pose.pitch;
  const width = (waist + 2) * (1 - side ** 2) + 30 * side ** 2;
  const height = 32 * Math.cos(pitch);
  const shift = height * Math.tan(pitch) * side;
  const half = Math.hypot(
    (hipOffset + thighRadius - 5) *
      Math.cos((props.camera.azimuthDeg * Math.PI) / 180),
    29 * side,
  );
  const x = center.x,
    y = center.y;
  const profile = props.woman ? side ** 2 : 0;
  const left = x + shift - width + 7 * profile,
    right = x + shift + width;
  const belt = `M${left} ${y - height} Q${x + shift} ${y - height + 6} ${right} ${y - height}
    Q${x + half} ${y} ${x + half - 4} ${y + 8}`;
  if (!profile)
    return `${belt}
    C${x + half - 12} ${y + 22} ${x - half} ${y + 32} ${x - half} ${y + 3}
    Q${x - half} ${y - 9} ${left} ${y - height}Z`;

  // The rear contour rolls upwards as the thigh approaches horizontal.
  // Both curves meet at the widest point with a vertical tangent.
  const bend = props.pose.progress;
  const back = x - half - profile * (11 - 2 * bend);
  const peak = y + 3 + profile * (5 - 6 * bend);
  const joinX = x - half + profile * (13 + 34 * bend);
  const joinY =
    y + 3 + profile * (41 - 17 * bend - 6 * Math.sin(Math.PI * bend));
  const lower = joinY - profile * 13 * (1 - bend);
  const upper = y - height + 11 - 16 * profile * bend;
  return `${belt}
    C${x + half - 12} ${y + 22} ${x - half + profile * (22 + 35 * bend)} ${y + 32 - 18 * profile} ${joinX} ${joinY}
    C${joinX - profile * (7 + 21 * bend)} ${lower} ${back} ${peak + profile * 19} ${back} ${peak}
    C${back} ${peak - 8 - 10 * profile} ${left - profile * (2 + 22 * bend)} ${upper} ${left} ${y - height}Z`;
});
const limbs = computed(() => {
  const p = project.value;
  const { armRadius, thighRadius } = getFigureProportions(props.woman);
  return [props.pose.left, props.pose.right].map((leg, i) => {
    const dir = i ? 1 : -1;
    const hip = p(leg.hip),
      knee = p(leg.knee),
      ankle = p(leg.ankle);
    const hand = p(leg.grip),
      elbow = p(leg.elbow),
      shoulder = p(leg.shoulder);
    const kneeFlexion = flexion(leg.hip, leg.knee, leg.ankle);
    const dx = knee.x - hip.x,
      dy = knee.y - hip.y;
    const angle = (Math.atan2(-dx, dy) * 180) / Math.PI;
    const thighLength = Math.hypot(dx, dy);
    const heel = p([dir * 49, -200, -7]),
      toe = p([dir * 62, -203, 30]);
    const shoeWidth = Math.abs(toe.x - heel.x);
    const shoeDrop = toe.y - heel.y;
    const profile = detailVisibility(shoeWidth, 5);
    const soleStart = 10 + (shoeDrop - 3) * (1 - profile);
    const shoeDirection = toe.x < heel.x ? -1 : 1;
    const sole = shoeDrop + 7;
    const shoe = `M-10 -9 Q0 -6 9 -10 Q${shoeWidth * 0.6 + 9} ${shoeDrop - 5} ${shoeWidth + 10 - 5 * profile} ${shoeDrop - 4} Q${shoeWidth + 12} ${shoeDrop - 2} ${shoeWidth + 9} ${sole} L-10 ${soleStart} Q-13 5 -10 -9Z`;
    const clavicle = p(leg.clavicle);
    // As the shoulder comes forward the arm covers more of the armhole.
    const seam = shoulder.x + armRadius * (0.05 + 1.95 * body.value.side);
    const top = shoulder.y - armRadius;
    const armhole = `M-300 -300 H${seam + 13} V${top - 5} C${seam - 4} ${top + 2} ${seam + 2} ${top + armRadius} ${seam - 6} ${top + armRadius * 2.7} L${seam + 35} ${top + armRadius * 5} V300 H-300Z`;
    return {
      armhole,
      kneeFlexion,
      collar: limbOutline(clavicle, shoulder, 11, armRadius),
      shoulderBend: innerBend(clavicle, shoulder, elbow, armRadius * 0.8),
      elbowBend: innerBend(shoulder, elbow, hand, 9),
      kneeBend: innerBend(hip, knee, ankle, 14),
      shoeDirection,
      heel,
      shoeWidth,
      shoeDrop,
      soleStart,

      hip,
      knee,
      hand,
      plate: p(leg.plate),
      shadow: p([dir * 55, -211, 12]),
      shoe,
      calf: limbOutline(knee, ankle, 14, 8, [7, -3, 3, -2]),
      thigh: limbOutline(hip, knee, thighRadius - 4 * frontal.value, 15, [
        3 + 3 * kneeFlexion,
        -3,
        5 + 4 * kneeFlexion,
        3,
      ]),
      upper: limbOutline(shoulder, elbow, armRadius, 9, [1, 4, 3, -2]),
      forearm: limbOutline(elbow, hand, 9, 6, [6, -2, 4, -1]),
      quadVisibility: detailVisibility(thighLength, 15),
      quad: `translate(${hip.x} ${hip.y}) rotate(${angle}) scale(${1 - 0.35 * frontal.value * kneeFlexion} ${thighLength / 100})`,
    };
  });
});
const gluteWidth = computed(() => Math.max(0, (body.value.side - 0.55) / 0.45));
const viewBox = computed(() => squatFrame(props.camera, props.closeUp));
</script>
<template>
  <svg
    :viewBox
    :aria-hidden="!description"
    :role="description ? 'img' : undefined"
    :aria-label="description"
  >
    <defs>
      <clipPath :id="uid + '-armhole'">
        <path :d="limbs[1]!.armhole" />
      </clipPath>
      <g v-for="(arm, i) in limbs" :id="uid + '-' + i" :key="i">
        <g>
          <g fill="#efac80">
            <path :d="arm.collar" />
            <path :d="arm.upper" />
            <path :d="arm.elbowBend" />
            <path :d="arm.forearm" />
          </g>
          <g
            :transform="`translate(${arm.hand.x} ${arm.hand.y}) rotate(${bar.angle})`"
          >
            <path
              d="M-10 4V-5Q-10 -9 -5 -9H6Q11 -9 11 -3V4Q7 11 0 9Q-8 9 -10 4"
              fill="#efac80"
            />
            <path
              d="M-5 -8V0 M0 -8V1 M5 -8V0 M-7 4Q0 7 8 3"
              stroke="#bc714c"
              stroke-width="1.3"
              fill="none"
              stroke-linecap="round"
            />
          </g>
        </g>
        <g
          :transform="`translate(${arm.plate.x} ${arm.plate.y}) rotate(${bar.angle})`"
        >
          <ellipse :rx="bar.width" ry="31" fill="#1e312d" />
          <ellipse :rx="bar.width * 0.79" ry="25" fill="#405851" />
          <ellipse :rx="bar.width * 0.42" ry="13" fill="#253b34" />
          <ellipse :rx="bar.width * 0.2" ry="6" fill="#a2aea6" />
        </g>
      </g>
    </defs>
    <ellipse
      v-for="(leg, i) in limbs"
      :key="i"
      :cx="leg.shadow.x"
      :cy="leg.shadow.y"
      rx="48"
      ry="6"
      fill="#d7d6c7"
    />
    <path
      :d="`M${bar.left.x} ${bar.left.y}L${bar.right.x} ${bar.right.y}`"
      stroke="#72817b"
      stroke-width="7"
      stroke-linecap="round"
    />
    <g
      v-for="(leg, i) in limbs"
      :key="'leg' + i"
      :fill="i ? '#315d4e' : '#254c40'"
    >
      <path :d="leg.calf" />
      <path :d="leg.kneeBend" />
      <g
        :transform="`translate(${leg.heel.x} ${leg.heel.y}) scale(${leg.shoeDirection} 1)`"
      >
        <path
          :d="leg.shoe"
          fill="#fffef7"
          stroke="#244239"
          stroke-width="1.5"
        />
        <path
          :d="`M-10 ${leg.soleStart - 1}L${leg.shoeWidth + 9} ${leg.shoeDrop + 6}`"
          stroke="#183e34"
          stroke-width="3"
        />
      </g>
    </g>
    <use :href="'#' + uid + '-0'" />
    <use :href="'#' + uid + '-1'" />
    <path
      v-for="(arm, i) in limbs"
      :key="'collar' + i"
      :d="arm.shoulderBend"
      fill="#efac80"
    />
    <g :transform="trunk.base">
      <path v-if="woman" :d="body.body" fill="#efac80" />
      <path
        v-if="!woman"
        d="M-29 -61 L-29 -19 Q0 -6 29 -19 L29 -61Z"
        fill="#fffef8"
      />

      <path :d="body.neck" fill="#efac80" />
      <path :d="body.shirt" fill="#fffef8" />
      <g :transform="trunk.head">
        <circle
          v-if="woman"
          :cx="body.bun.x"
          :cy="body.bun.y"
          r="16"
          fill="#20372e"
        />
        <path :d="body.face" fill="#efac80" />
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
          fill="#efac80"
        />
      </g>
    </g>
    <path :d="pelvis" fill="#386655" />
    <g v-for="(leg, i) in limbs" :key="'thigh' + i">
      <path :d="leg.thigh" :fill="i ? '#386655' : '#295044'" />
      <path v-if="!i" :d="leg.thigh" fill="#386655" :opacity="1 - body.side" />
      <g v-if="muscle">
        <clipPath :id="uid + '-thigh-' + i"><path :d="leg.thigh" /></clipPath>
        <g :clip-path="`url(#${uid}-thigh-${i})`">
          <g
            v-if="leg.quadVisibility > 0"
            :transform="leg.quad"
            :opacity="leg.quadVisibility"
          >
            <path
              :d="`M-1 9 C${19 + 3 * leg.kneeFlexion} 19 15 65 5 83 C-6 71 -11 36 -1 9Z`"
              fill="#f44e29"
            />
            <path d="M4 19Q16 43 6 75Q11 43 4 19" fill="#ffb483" />
          </g>
          <g
            v-if="i"
            :transform="`translate(${leg.hip.x} ${leg.hip.y}) rotate(${pose.progress * 28}) scale(${gluteWidth} 1)`"
          >
            <path
              d="M-5 -22 C-26 -18 -32 4 -13 14 Q1 11 5 -4 Q4 -15 -5 -22Z"
              fill="#f44e29"
            />
            <path d="M-8 -17Q-25 -6 -15 9Q-21 -4 -8 -17" fill="#ffb483" />
          </g>
        </g>
      </g>
    </g>
    <MovementTrail
      v-if="trail"
      :points
      :progress="pose.progress"
      :hand="bar.right"
    />
    <use :href="'#' + uid + '-1'" :clip-path="`url(#${uid}-armhole)`" />
    <slot />
  </svg>
</template>
