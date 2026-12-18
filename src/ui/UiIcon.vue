<script setup lang="ts">
import { icons, type IconName } from "./icons";
defineProps<{ name: IconName; filled?: boolean }>();
</script>
<template>
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    :fill="filled ? 'currentColor' : 'none'"
    aria-hidden="true"
  >
    <path :d="icons[name]" />
  </svg>
</template>
