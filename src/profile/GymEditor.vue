<script setup lang="ts">
import { computed, watch } from "vue";
import { t } from "../preferences";
import { createId } from "../platform/storage/database";
import UiButton from "../ui/UiButton.vue";
import UiField from "../ui/UiField.vue";
import PlateInventory from "../training/PlateInventory.vue";
import { supportNames } from "../programs/presentation/supportNames";
import { catalogIds, manifests } from "../exercises/library";
import { label } from "./labels";
import { equipment, type Profile } from "./profile";
import { kg } from "../training/warmup";
import { newGym, validGyms, supports, type Gym } from "./gyms";
const props = defineProps<{ profile: Profile }>();
const emit = defineEmits<{ valid: [value: boolean] }>();
const gyms = computed(() => props.profile.gyms ?? []);
const selected = computed(() =>
  gyms.value.find((g) => g.id === props.profile.activeGymId),
);
const valid = computed(() => validGyms(props.profile, equipment));
watch(valid, (v) => emit("valid", v), { immediate: true });

const stations = computed(() =>
  supports.filter((s) =>
    catalogIds.some(
      (id) =>
        selected.value?.gear.includes(manifests[id].gear) &&
        manifests[id].supports.some((k) => k === s),
    ),
  ),
);
const loadLabels = computed(() => ({
  totalBarbell: t("Гриф, кг", "Bar, kg"),
  ez: t("EZ-гриф, кг", "EZ bar, kg"),
  perDumbbell: t("Шаг гантелей, кг", "Dumbbell step, kg"),
  stack: t("Шаг блока, кг", "Stack step, kg"),
  plates: t("Шаг дисков, кг", "Machine plate step, kg"),
}));
function showLoad(gym: Gym, key: keyof Gym["loads"]) {
  if (!kg(gym.loads[key]) && (key !== "ez" || gym.loads.ez)) return true;
  if (key === "ez" || key === "totalBarbell") return gym.gear.includes("bar");
  if (key === "perDumbbell") return gym.gear.includes("dumbbell");
  return (
    gym.gear.includes("machine") ||
    (key === "stack" && gym.gear.includes("cable"))
  );
}
function toggle<T>(values: T[], id: T) {
  const index = values.indexOf(id);
  if (index < 0) values.push(id);
  else values.splice(index, 1);
}
function select(id?: string) {
  props.profile.activeGymId = id;
}
function add() {
  const gym = newGym(createId(), props.profile.training.gear);
  props.profile.gyms ??= [];
  props.profile.gyms.push(gym);
  select(gym.id);
}
function remove(gym: Gym) {
  if (
    gym.name.trim() &&
    !confirm(
      t(
        "Удалить зал и настройки его тренажёров после сохранения? История тренировок сохранится.",
        "Remove this gym and its machine settings on save? Workout history will be kept.",
      ),
    )
  )
    return;
  if (props.profile.machineSetups)
    props.profile.machineSetups = props.profile.machineSetups.filter(
      (s) => s.gymId !== gym.id,
    );
  gyms.value.splice(gyms.value.indexOf(gym), 1);
  select();
}
</script>
<template>
  <p>
    {{
      t(
        "Выберите зал для новых тренировок. Начатая тренировка останется в прежнем зале.",
        "Choose a gym for new workouts. The current workout keeps its original gym.",
      )
    }}
  </p>
  <div class="wrap">
    <button
      class="pill"
      type="button"
      :disabled="!valid"
      :aria-pressed="!selected"
      @click="select()"
    >
      {{ t("Без зала", "No gym") }}
    </button>
    <button
      v-for="gym in gyms"
      :key="gym.id"
      type="button"
      class="pill"
      :disabled="!valid && gym !== selected"
      :aria-pressed="gym === selected"
      @click="select(gym.id)"
    >
      {{ gym.name.trim() || t("Новый зал", "New gym") }}
    </button>
  </div>
  <UiButton icon="plus" variant="secondary" :disabled="!valid" @click="add">{{
    t("Добавить зал", "Add gym")
  }}</UiButton>
  <section v-if="selected" :key="selected.id">
    <label
      >{{ t("Название", "Gym name")
      }}<input
        v-model="selected.name"
        maxlength="48"
        :placeholder="t('Например, рядом с домом', 'e.g. Near home')"
    /></label>
    <h3>{{ t("Оборудование", "Equipment") }}</h3>
    <div class="wrap">
      <button
        v-for="g in equipment"
        type="button"
        :key="g"
        class="pill"
        :aria-pressed="selected.gear.includes(g)"
        @click="toggle(selected.gear, g)"
      >
        {{ label(g) }}
      </button>
    </div>
    <details v-if="stations.length">
      <summary>
        {{ t("Скамьи, стойки и тренажёры", "Benches, racks and stations") }} ·
        {{ stations.filter((s) => !selected?.unavailable.includes(s)).length }}
        / {{ stations.length }}
      </summary>
      <small>{{
        t(
          "Оставьте выделенным то, что есть в зале.",
          "Keep available items selected.",
        )
      }}</small>
      <div class="wrap">
        <button
          v-for="s in stations"
          :key="s"
          class="pill"
          type="button"
          :aria-pressed="!selected.unavailable.includes(s)"
          @click="toggle(selected.unavailable, s)"
        >
          {{ supportNames[s] }}
        </button>
      </div>
    </details>
    <div class="fields">
      <template v-for="(text, key) in loadLabels" :key="key">
        <UiField
          v-if="showLoad(selected, key)"
          :label="text"
          v-model="selected.loads[key]"
          mode="decimal"
          :error="
            kg(selected.loads[key]) || (key === 'ez' && !selected.loads[key])
              ? undefined
              : t('От 0,001 до 1000 кг', '0.001 to 1000 kg')
          "
        />
      </template>
    </div>
    <small v-if="selected.gear.includes('bar')">{{
      t(
        "Укажите вес грифа с замками. EZ-гриф можно пропустить.",
        "Include collars in the bar weight. EZ bar is optional.",
      )
    }}</small>
    <PlateInventory
      v-if="selected.gear.includes('bar')"
      v-model="selected.pairs"
    />
    <p v-if="!valid" role="alert">
      {{
        t(
          "Укажите уникальное название, выберите оборудование и проверьте веса.",
          "Enter a unique name, select equipment and check loads.",
        )
      }}
    </p>
    <button type="button" class="plain delete" @click="remove(selected)">
      {{ t("Удалить зал", "Delete gym") }}
    </button>
  </section>
  <small v-else>{{
    t(
      "Без зала используются инвентарь из профиля и настройки калькулятора на этом устройстве.",
      "Without a gym, the app uses profile gear and this device’s calculator settings.",
    )
  }}</small>
</template>
<style scoped>
h3 {
  margin: 0;
}
section {
  margin-top: 16px;
  display: grid;
  gap: 14px;
  grid-template-columns: minmax(0, 1fr);
}
.wrap {
  margin: 10px 0;
}
.pill {
  height: auto;
  white-space: normal;
  overflow-wrap: anywhere;
  max-width: 100%;
}
summary,
label {
  font: var(--type-label);
  cursor: pointer;
}
summary {
  padding: 12px 0;
}
input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin-top: 6px;
  background: var(--bg);
  color: inherit;
  border: 1px solid var(--muted);
  border-radius: var(--radius);
  padding: 12px;
  font: var(--type-body);
}
.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.delete,
[role="alert"] {
  color: var(--error);
}
small {
  display: block;
  margin-top: 8px;
}
</style>
