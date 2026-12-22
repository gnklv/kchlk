<script setup lang="ts">
import { ref } from "vue";
import { t } from "../preferences";
import { title } from "../catalog/catalog";
import { timed } from "../training/log";
import {
  capacityExercises,
  type Capacity,
  type CapacityExercise,
} from "./profile";

const capacity = defineModel<Capacity | undefined>({ required: true });
const valid = defineModel<boolean>("valid", { required: true });
const fields = ref(
  capacityExercises.map((id) => ({
    id,
    text: String(capacity.value?.[id] ?? ""),
  })),
);
function invalid(text: string) {
  return text !== "" && (!/^\d+$/.test(text) || Number(text) > 3600);
}
function update(id: CapacityExercise, text: string) {
  const field = fields.value.find((item) => item.id === id)!;
  field.text = text;
  // The parent echoes v-model updates on the next render.
  const hasErrors = fields.value.some((item) => invalid(item.text));
  valid.value = !hasErrors;
  if (hasErrors) return;
  const next: Capacity = {};
  for (const item of fields.value)
    if (item.text !== "") next[item.id] = Number(item.text);
  capacity.value = Object.keys(next).length ? next : undefined;
}
</script>
<template>
  <div class="capacity">
    <p>
      {{
        t(
          "Сколько повторов или секунд даётся с запасом в каждом подходе? Для боковой планки укажи время более слабой стороны.",
          "How many reps or seconds can you comfortably repeat in each set? For side planks, use the shorter side.",
        )
      }}
    </p>
    <p>
      {{
        t(
          "Оставь поле пустым, чтобы учитывать журнал. Укажи 0, чтобы исключить упражнение из автоподбора. Сохранённые программы не изменятся.",
          "Leave a field blank to use your history. Enter 0 to exclude a movement from automatic selection. Saved plans stay unchanged.",
        )
      }}
    </p>
    <label v-for="field in fields" :key="field.id">
      <span>{{ title(field.id) }}</span>
      <input
        type="text"
        inputmode="numeric"
        autocomplete="off"
        placeholder="—"
        :value="field.text"
        :aria-invalid="invalid(field.text)"
        @input="
          update(field.id, ($event.target as HTMLInputElement).value.trim())
        "
      />
      <small>{{ timed(field.id) ? t("с", "s") : t("повт.", "reps") }}</small>
      <small v-if="invalid(field.text)" role="alert">{{
        t(
          "Введи целое число от 0 до 3600.",
          "Enter a whole number from 0 to 3600.",
        )
      }}</small>
    </label>
  </div>
</template>
<style scoped>
label {
  display: grid;
  grid-template-columns: 1fr 76px 44px;
  gap: 10px;
  align-items: center;
  padding: 10px 0;
  border-top: 1px solid var(--border);
  font-size: 15px;
}
input {
  width: 100%;
  min-width: 0;
  min-height: 46px;
  border-radius: var(--radius);
  border: 1px solid var(--muted);
  text-align: center;
  color: var(--text);
  background: var(--panel);
  font: 600 18px var(--font-body);
}
input:focus-visible {
  outline: 2px solid var(--indicator);
  outline-offset: 2px;
}
small {
  color: var(--muted);
}
[role="alert"] {
  grid-column: 1/-1;
  color: var(--error);
}
</style>
