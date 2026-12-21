<script setup lang="ts">
import { t, locale } from "../preferences";
import { defaultPairs, plateSizes } from "./warmup";
const pairs = defineModel<number[]>({ required: true });
function adjust(i: number, by: number) {
  pairs.value = pairs.value.map((n, k) => (k === i ? n + by : n));
}
</script>
<template>
  <details>
    <summary>
      {{ t("Пар дисков", "Plate pairs") }} ·
      {{ pairs.reduce((a, b) => a + b, 0) }}
    </summary>
    <small>{{
      t(
        "Число пар каждого веса. Настройки сохраняются на устройстве.",
        "Pairs per size. Saved on this device.",
      )
    }}</small>
    <div class="stock">
      <div v-for="(size, i) in plateSizes" :key="size">
        <strong>{{ size.toLocaleString(locale) }} {{ t("кг", "kg") }}</strong>
        <div class="counter">
          <button
            class="plain"
            type="button"
            :aria-label="t('Убрать пару ', 'Remove pair ') + size"
            :disabled="!pairs[i]"
            @click="adjust(i, -1)"
          >
            −
          </button>
          {{ pairs[i] }}
          <button
            class="plain"
            type="button"
            :aria-label="t('Добавить пару ', 'Add pair ') + size"
            :disabled="pairs[i] === 10"
            @click="adjust(i, 1)"
          >
            +
          </button>
        </div>
      </div>
    </div>
    <button type="button" class="plain" @click="pairs = [...defaultPairs]">
      {{ t("Вернуть стандартный набор", "Reset plate inventory") }}
    </button>
  </details>
</template>
<style scoped>
summary {
  font: var(--type-label);
  cursor: pointer;
  padding: 10px 0;
}
.stock {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 10px 0;
}
.stock > div {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 10px;
}
.counter {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.counter {
  margin-top: 4px;
  font: var(--type-label);
  background: var(--bg);
  border-radius: 10px;
  gap: 0;
}
.counter button {
  font-size: 20px;
  min-width: 36px;
}
</style>
