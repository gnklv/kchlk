<script setup lang="ts">
import { athletic } from "../exercises/illustration/physique";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import type { Sex } from "./profile";
defineProps<{ model: Sex; angle: number }>();
</script>
<template>
  <ContourFigure
    :figure="{ woman: model === 'female', physique: athletic, trail: false }"
    :camera="{ azimuthDeg: angle, elevationDeg: 0 }"
  />
</template>
