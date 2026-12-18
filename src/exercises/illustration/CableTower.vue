<script setup lang="ts">
import { computed } from "vue";

import type { CableDrive } from "../equipment/cable";
import { createProjection, type Camera } from "../presentation/projection";
const props = defineProps<{
  camera: Camera;
  pose: CableDrive;
}>();
// Draw the tower as a muted cutaway behind the moving figure. In the
// end-on views the uprights would otherwise obscure the spine or face.
const tower = computed(() => {
  const p = createProjection(props.camera);
  const [, y, z] = props.pose.pulley;
  const low = props.pose.station === "low";
  const direction = z < 0 ? -1 : 1;
  const towerZ = low ? direction * 278 : Math.max(191, z + 41);
  const { floorY, stackLift } = props.pose;
  const side = Math.sin((props.camera.azimuthDeg * Math.PI) / 180);

  const near = p([0, y, z + (low ? 0 : 10)]),
    far = p([0, low ? 178 : y, towerZ - direction * 10]);
  const base = p([0, floorY + 5, towerZ]);
  // Four moving plates rest one unit above the six fixed plates.
  const weight = {
    x: base.x,
    y:
      base.y -
      67 -
      stackLift * Math.cos((props.camera.elevationDeg * Math.PI) / 180),
  };
  return {
    frame: low ? `V${far.y} H${far.x}` : `L${far.x} ${far.y}`,
    cable: low ? `V${far.y - 10} H${far.x}` : `L${far.x} ${far.y - 10}`,
    near,
    far,
    base,
    weight,
    opacity: Math.min(1, Math.max(0, (side - 0.3) / 0.45)),
    radius: Math.max(5, 10 * side),
  };
});
</script>
<template>
  <g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <g :opacity="tower.opacity">
      <path
        :d="`M${tower.near.x} ${tower.near.y} ${tower.frame} H${tower.base.x + 20} V${tower.base.y} h-42`"
        stroke="var(--frame)"
        stroke-width="9"
      />
      <path
        :d="`M${tower.near.x} ${tower.near.y - 10} ${tower.cable} Q${tower.base.x} ${tower.far.y - 10} ${tower.base.x} ${tower.far.y} V${tower.weight.y}`"
        stroke="var(--steel-shadow)"
        stroke-width="2"
      />
      <path
        v-for="dx in [-11, 11]"
        :key="dx"
        :d="`M${tower.base.x + dx} ${tower.far.y + 9} V${tower.base.y}`"
        stroke="var(--steel)"
        stroke-width="2.5"
      />
      <rect
        v-for="i in 6"
        :key="i"
        :x="tower.base.x - 17"
        :y="tower.base.y - 8 * i - 3"
        width="34"
        height="7"
        rx="2"
        fill="var(--steel)"
      />
      <g :transform="`translate(${tower.weight.x} ${tower.weight.y})`">
        <rect
          v-for="i in 4"
          :key="i"
          x="-17"
          :y="(i - 3) * 8"
          width="34"
          height="7"
          rx="2"
          fill="var(--plate)"
        />
        <circle cx="5" cy="3.5" r="2.4" fill="#e8b065" />
      </g>
    </g>
    <path
      :opacity="1 - tower.opacity"
      :d="`M${tower.near.x - 13} ${tower.near.y - 12} h26 m-13 0 v12`"
      stroke="var(--steel)"
      stroke-width="5"
    />
    <g
      v-for="(wheel, i) in [tower.near, tower.far]"
      :key="i"
      :opacity="i ? tower.opacity : 1"
    >
      <ellipse
        :cx="wheel.x"
        :cy="wheel.y"
        :rx="tower.radius"
        ry="10"
        fill="var(--plate)"
      />
      <circle :cx="wheel.x" :cy="wheel.y" r="3" fill="var(--chrome)" />
    </g>
  </g>
</template>
