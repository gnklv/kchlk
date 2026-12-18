<script setup lang="ts">
import { computed, ref } from "vue";
import { locale, t } from "../preferences";
import UiIcon from "../ui/UiIcon.vue";
import UiField from "../ui/UiField.vue";
import { parseMeasurement, type Profile } from "./profile";
const { profile } = defineProps<{ profile: Profile }>();
const weights = ref([...profile.weights]);
const year = ref(profile.birthYear?.toString() ?? "");
const height = ref(profile.heightCm?.toString() ?? "");
const kg = ref("");
const valid = defineModel<boolean>({ required: true });
const errors = computed(() => {
  const y = parseMeasurement(year.value),
    h = parseMeasurement(height.value),
    w = parseMeasurement(kg.value);
  return {
    year:
      y !== null &&
      (!/^\d{4}$/.test(year.value) || y < 1900 || y > new Date().getFullYear()),
    height: h !== null && !(h > 0 && h <= 300),
    kg: w !== null && !(w > 0 && w <= 1000),
  };
});
function validate() {
  valid.value = !Object.values(errors.value).some(Boolean);
}
function apply(next: Profile) {
  if (Object.values(errors.value).some(Boolean)) return false;
  next.birthYear = parseMeasurement(year.value);
  next.heightCm = parseMeasurement(height.value);
  const weight = parseMeasurement(kg.value);
  next.weights = weights.value.map(({ at, kg }) => ({ at, kg }));
  if (weight !== null) next.weights.unshift({ at: Date.now(), kg: weight });
  return true;
}
defineExpose({ apply });
</script>
<template>
  <div class="stack">
    <p>
      {{
        t(
          "Все поля необязательны. Новый вес добавится в историю измерений.",
          "All fields are optional. Each new weight is added to your history.",
        )
      }}
    </p>
    <UiField
      :label="t('Год рождения', 'Birth year')"
      v-model="year"
      mode="numeric"
      @update:model-value="validate"
      :error="
        errors.year
          ? t(
              'Укажи год от 1900 до текущего',
              'Enter a year from 1900 to this year',
            )
          : undefined
      "
    />
    <UiField
      :label="t('Рост, см', 'Height, cm')"
      v-model="height"
      mode="decimal"
      @update:model-value="validate"
      :error="
        errors.height
          ? t('Проверь рост в сантиметрах', 'Check height in centimeters')
          : undefined
      "
    />
    <UiField
      :label="t('Новый вес, кг', 'New weight, kg')"
      v-model="kg"
      mode="decimal"
      @update:model-value="validate"
      :error="
        errors.kg
          ? t('Проверь вес в килограммах', 'Check weight in kilograms')
          : undefined
      "
    />
    <template v-if="weights.length"
      ><h3>{{ t("История веса", "Weight history") }}</h3>
      <div class="row" v-for="(w, i) in weights" :key="i">
        <small>{{ new Date(w.at).toLocaleDateString(locale) }}</small><b
          >{{ w.kg.toLocaleString(locale) }} {{ t("кг", "kg") }}</b
        ><button
          class="plain"
          style="margin-left: auto"
          :aria-label="t('Удалить замер', 'Remove measurement') + ' ' + w.kg"
          @click="weights.splice(i, 1)"
        >
          <UiIcon name="remove" />
        </button></div
    ></template>
  </div>
</template>
