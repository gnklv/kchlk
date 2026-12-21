<script setup lang="ts">
import { computed } from "vue";
import { athletic } from "../../exercises/illustration/physique";
import ContourFigure from "../../exercises/illustration/ContourFigure.vue";
import {
  loadRegions,
  regionDetails,
} from "../../exercises/illustration/loadRegions";
import type { RegionLoad } from "../domain/recoveryMap";
const props = defineProps<{
  woman: boolean;
  back: boolean;
  rows: RegionLoad[];
  date: string;
}>();
const emit = defineEmits<{ pick: [row: RegionLoad] }>();
const figure = computed(() => ({
  woman: props.woman,
  physique: athletic,
  trail: false as const,
}));
const camera = computed(() => ({
  azimuthDeg: props.back ? 180 : 0,
  elevationDeg: 0,
}));
const regions = computed(() => loadRegions(props.woman));
const layers = computed(() =>
  props.rows
    .flatMap((row) => {
      const region = regions.value[row.muscle];
      if (region.back !== props.back) return [];
      return (
        row.side === "both" ? [1, -1] : [row.side === "right" ? 1 : -1]
      ).flatMap((sign) =>
        region.groups.map((group) => ({
          group: group === "body" ? group : group + sign,
          key: row.muscle + sign + group,
          row,
          muscle: row.muscle,
          path: region.path,
          scale: sign * (props.back ? 1 : -1) * (region.scale ?? 1),
          fill: row.date === props.date ? "work" : "rest",
        })),
      );
    })
    .reverse(),
);
</script>
<template>
  <ContourFigure :camera :figure>
    <template #overlay="{ prefix, masks }">
      <defs>
        <radialGradient
          v-for="kind in ['work', 'rest']"
          :key="kind"
          :id="prefix + kind"
          r=".68"
        >
          <stop
            :stop-color="kind === 'work' ? 'var(--load)' : 'var(--accent)'"
          />
          <stop
            offset=".42"
            :stop-color="kind === 'work' ? 'var(--load)' : 'var(--accent)'"
          />
          <stop
            offset="1"
            :stop-color="kind === 'work' ? '#d44420' : '#d5a81a'"
            stop-opacity=".6"
          />
        </radialGradient>
      </defs>
      <g
        v-for="layer in layers"
        :key="layer.key"
        :clip-path="
          layer.group === 'body' ? undefined : `url(#${prefix + layer.group})`
        "
      >
        <path
          v-if="layer.group === 'body' || masks.has(layer.group)"
          :data-target="layer.muscle"
          :transform="`scale(${layer.scale} 1)`"
          :d="layer.path"
          :fill="`url(#${prefix + layer.fill})`"
          style="cursor: pointer"
          @click="emit('pick', layer.row)"
          stroke="#482719"
          stroke-width=".85"
          stroke-linejoin="round"
        />
        <path
          v-if="regionDetails[layer.muscle]"
          :transform="`scale(${layer.scale} 1)`"
          :d="regionDetails[layer.muscle]"
          fill="none"
          stroke="#813d20"
          opacity=".32"
          pointer-events="none"
          stroke-width="1.45"
          stroke-linecap="round"
        />
      </g>
    </template>
  </ContourFigure>
</template>
