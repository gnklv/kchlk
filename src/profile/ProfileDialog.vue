<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  toRaw,
} from "vue";
import { t, locale } from "../preferences";
import UiButton from "../ui/UiButton.vue";
import UiIcon from "../ui/UiIcon.vue";
import UiSegments from "../ui/UiSegments.vue";
import {
  capacityExercises,
  character,
  durations,
  equipment,
  goals,
  levels,
  setCharacter,
  setSex,
  sexes,
  type Profile,
  type Snapshot,
} from "./profile";
import { label } from "./labels";
import GymEditor from "./GymEditor.vue";
import StandingModel from "./StandingModel.vue";
import PriorityMap from "./PriorityMap.vue";
import CapacityEditor from "./CapacityEditor.vue";
import Measurements from "./Measurements.vue";
import type { useProfile } from "./useProfile";
const { state, first } = defineProps<{
  state: ReturnType<typeof useProfile>;
  first: boolean;
}>();
const emit = defineEmits<{ close: [browse?: boolean] }>();
const { snapshot, busy, error, save, refresh } = state;
const panel = ref<HTMLDialogElement>();
const content = ref<HTMLElement>();
const heading = ref<HTMLElement>();
const abilities = ref<HTMLDetailsElement>();
const metrics = ref<InstanceType<typeof Measurements>>();
const valid = ref(true);
const initial = () => structuredClone(snapshot.value);
const draft = ref<Snapshot>(initial());
const profile = computed(() => draft.value.profile);
const training = computed(() => profile.value.training);
const model = computed(() => character(profile.value));
const existing = computed(() => !!snapshot.value.profile.sex);
const step = ref(existing.value ? 0 : 1);
const editing = ref(false);
const titles = computed(() => [
  t("Профиль", "Profile"),
  editing.value ? t("Пол", "Sex") : t("Настроим тренировки", "Set up workouts"),
  t("Твоя цель", "Your goal"),
  t("На чём акцент?", "Your focus"),
  t("Режим и инвентарь", "Schedule and gear"),
  t("Параметры тела", "Body measurements"),
  t("Мои залы", "My gyms"),
  t("Мои возможности", "My abilities"),
]);
const stale = computed(
  () =>
    draft.value.revision !== snapshot.value.revision ||
    error.value === "conflict",
);
const missingGear = computed(
  () => step.value === 4 && !training.value.gear.length,
);
const review = computed(
  () => !valid.value && (step.value === 2 || step.value === 7),
);
const blocked = computed(
  () =>
    busy.value ||
    stale.value ||
    error.value === "load" ||
    !profile.value.sex ||
    missingGear.value ||
    (!valid.value && step.value !== 1 && !review.value),
);
function navigate(n: number) {
  step.value = n;
  if (editing.value || n === 0) valid.value = true;
  nextTick(() => {
    content.value?.scrollTo(0, 0);
    heading.value?.focus({ preventScroll: true });
  });
}
function edit(n: number) {
  editing.value = true;
  navigate(n);
}
function close() {
  if (busy.value) return;
  if (editing.value) {
    draft.value = initial();
    editing.value = false;
    navigate(0);
  } else emit("close");
}
function back() {
  if (busy.value) return;
  if (!editing.value && step.value > 1) navigate(step.value - 1);
  else close();
}
async function reload() {
  error.value = undefined;
  await refresh();
  if (error.value) return;
  draft.value = initial();
  editing.value = false;
  valid.value = true;
  navigate(existing.value ? 0 : 1);
}
async function submit() {
  if (blocked.value) return;
  if (review.value) {
    if (abilities.value) abilities.value.open = true;
    await nextTick();
    const field = content.value?.querySelector<HTMLInputElement>(
      'input[aria-invalid="true"]',
    );
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
    return;
  }
  if (step.value === 0 && model.value === character(snapshot.value.profile)) {
    emit("close");
    return;
  }
  if (!editing.value && step.value > 0 && step.value < 4) {
    navigate(step.value + 1);
    return;
  }
  const next: Profile = structuredClone(toRaw(profile.value));
  if (step.value === 6) next.gyms?.forEach((g) => (g.name = g.name.trim()));
  if (!next.sex || !next.training.gear.length || stale.value) return;
  if (step.value === 5 && !metrics.value?.apply(next)) return;
  if (!(await save(next, draft.value.revision))) return;
  if (!editing.value) emit("close");
  else {
    draft.value = initial();
    editing.value = false;
    navigate(0);
  }
}
function toggleGear(id: (typeof equipment)[number]) {
  const gear = training.value.gear;
  training.value.gear = gear.includes(id)
    ? gear.filter((g) => g !== id)
    : [...gear, id];
}
onMounted(() => {
  panel.value?.showModal();
  heading.value?.focus({ preventScroll: true });
});
onBeforeUnmount(() => panel.value?.close());
</script>
<template>
  <dialog
    ref="panel"
    aria-labelledby="profile-name"
    class="profile"
    @cancel.prevent="back"
    @click.self="close"
  >
    <div class="frame">
      <header class="row">
        <button
          v-if="step > 1 || editing"
          class="plain"
          :disabled="busy"
          :aria-label="t('Назад', 'Back')"
          @click="back"
        >
          <UiIcon name="back" />
        </button>
        <small v-if="step && !editing"
          >{{ t("Шаг", "Step") }} {{ step }} / 4</small
        >
        <button
          class="plain end"
          :disabled="busy"
          :aria-label="
            first
              ? t('К упражнениям', 'Browse exercises')
              : t('Закрыть', 'Close')
          "
          @click="emit('close', first)"
        >
          <template v-if="first">{{
            t("К упражнениям", "Browse exercises")
          }}</template><UiIcon v-else name="close" />
        </button>
      </header>
      <div class="progress" v-if="step && !editing">
        <i v-for="n in 4" :key="n" :class="{ filled: n <= step }" />
      </div>
      <div class="content" ref="content" :inert="busy">
        <h1 ref="heading" tabindex="-1" autofocus id="profile-name">
          {{ titles[step] }}
        </h1>
        <template v-if="step === 0">
          <div class="summary">
            <StandingModel :model :angle="24" />
            <div>
              <small>{{ t("Цель", "Goal") }}</small><strong>{{
                label(training.goal)
              }}</strong
              ><small>{{ t("Приоритет", "Focus") }}</small
              ><strong>{{ label(training.priority) }}</strong>
              <small>{{ t("В неделю", "Weekly") }}</small><strong
                >{{ training.days }} × {{ training.minutes }}
                {{ t("мин", "min") }}</strong
              >
            </div>
          </div>
          <h3>{{ t("Модель в упражнениях", "Exercise model") }}</h3>
          <UiSegments
            :model-value="model"
            @update:model-value="setCharacter(profile, $event)"
            :label="t('Модель', 'Model')"
            :options="
              [
                { value: 'male', label: t('Мужчина', 'Male') },
                { value: 'female', label: t('Женщина', 'Female') },
              ] as const
            "
          />
          <p>
            {{
              t(
                "Выбор модели не меняет пол в профиле.",
                "Changing the model keeps your profile sex unchanged.",
              )
            }}
          </p>
          <button
            v-for="(value, i) in [
              label(profile.sex!),
              label(training.level),
              label(training.priority),
              training.gear.map(label).join(' · '),
              profile.weights[0]
                ? profile.weights[0].kg.toLocaleString(locale) + t(' кг', ' kg')
                : t('Добавить', 'Add'),
              profile.gyms?.find((g) => g.id === profile.activeGymId)?.name ??
                t('Без зала', 'No gym'),
              training.capacity
                ? Object.keys(training.capacity).length +
                  ' / ' +
                  capacityExercises.length
                : t('Указать', 'Set up'),
            ]"
            class="plain setting"
            @click="edit(i + 1)"
            :key="i"
          >
            <span>{{
              [
                t("Пол", "Sex"),
                t("Цель и опыт", "Goal and experience"),
                t("Приоритет", "Focus"),
                t("Режим и инвентарь", "Schedule and gear"),
                t("Параметры тела", "Measurements"),
                t("Мои залы", "My gyms"),
                t("Мои возможности", "My abilities"),
              ][i]
            }}</span><small>{{ value }}</small
            ><UiIcon name="right" />
          </button>
        </template>
        <template v-else-if="step === 1">
          <p>
            {{
              t(
                "Выбери пол. Модель для упражнений можно сменить в профиле.",
                "Select your sex. You can change the exercise model in your profile.",
              )
            }}
          </p>
          <div class="duo">
            <button
              class="plain option"
              v-for="sex in sexes"
              :key="sex"
              :aria-pressed="profile.sex === sex"
              @click="setSex(profile, sex)"
            >
              <StandingModel :model="sex" :angle="sex === 'male' ? 30 : 15" />{{
                label(sex)
              }}<UiIcon v-if="profile.sex === sex" name="check" />
            </button>
          </div>
          <p v-if="!editing">
            {{
              t(
                "Дальше уточним цель, опыт и доступный инвентарь, чтобы подобрать программу.",
                "Next, we’ll use your goal, experience and equipment to find a program.",
              )
            }}
          </p></template
        >
        <template v-else-if="step === 2">
          <button
            class="plain option"
            v-for="g in goals"
            :key="g"
            :aria-pressed="training.goal === g"
            @click="training.goal = g"
          >
            {{ label(g) }}
          </button>
          <h2>{{ t("Опыт в зале", "Experience") }}</h2>
          <button
            class="plain option"
            v-for="l in levels"
            :key="l"
            :aria-pressed="training.level === l"
            @click="training.level = l"
          >
            {{ label(l) }}
          </button>
        </template>
        <PriorityMap
          v-else-if="step === 3"
          v-model="training.priority"
          :model
        />
        <template v-else-if="step === 4">
          <div class="schedule">
            <h3>{{ t("Тренировок в неделю", "Workouts per week") }}</h3>
            <UiSegments
              v-model="training.days"
              :options="
                [1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))
              "
              :label="t('Тренировок в неделю', 'Workouts per week')"
            />
            <p v-if="training.days < 2 || training.days > 4">
              {{
                t(
                  "Готовые программы рассчитаны на 2–4 дня в неделю. Для своего расписания собери программу вручную.",
                  "Starter programs cover 2–4 days per week. Build your own for this schedule.",
                )
              }}
            </p>
            <h3>{{ t("Длительность, мин", "Duration, min") }}</h3>
            <UiSegments
              v-model="training.minutes"
              :options="durations.map((n) => ({ value: n, label: String(n) }))"
              :label="t('Длительность, мин', 'Duration, min')"
            />
            <h2>
              {{
                profile.activeGymId
                  ? t("Инвентарь без зала", "Gear without a gym")
                  : t("Доступный инвентарь", "Available equipment")
              }}
            </h2>
            <div class="gear">
              <button
                class="plain option"
                v-for="g in equipment"
                :key="g"
                :aria-pressed="training.gear.includes(g)"
                @click="toggleGear(g)"
              >
                {{ label(g)
                }}<UiIcon name="check" v-if="training.gear.includes(g)" />
              </button>
            </div>
          </div>
        </template>
        <CapacityEditor
          v-else-if="step === 7"
          v-model="training.capacity"
          v-model:valid="valid"
        />
        <GymEditor v-else-if="step === 6" :profile @valid="valid = $event" />
        <Measurements v-else :profile ref="metrics" v-model="valid" />
        <details
          v-if="!existing"
          v-show="step === 2"
          :key="draft.revision"
          ref="abilities"
          class="abilities"
        >
          <summary>
            {{ t("Мои возможности · по желанию", "My abilities · optional") }}
            <span v-if="!valid" role="alert">{{
              t("Проверь введённые значения", "Check your answers")
            }}</span>
          </summary>
          <CapacityEditor v-model="training.capacity" v-model:valid="valid" />
        </details>
      </div>
      <footer>
        <div v-if="missingGear" role="alert">
          {{
            t(
              "Выбери хотя бы один вариант. Без инвентаря — «Свой вес».",
              "Choose at least one option. For no equipment, select Bodyweight.",
            )
          }}
        </div>
        <div v-if="stale || error" role="alert">
          {{
            stale
              ? t(
                  "Профиль изменён в другой вкладке. Загрузи актуальную версию перед редактированием.",
                  "Profile changed in another tab. Reload the saved version before editing.",
                )
              : t("Не удалось сохранить профиль.", "Could not save profile.")
          }}<button
            v-if="stale || error === 'load'"
            class="plain"
            @click="reload"
          >
            {{ t("Загрузить", "Reload") }}
          </button>
        </div>
        <UiButton :busy :disabled="blocked" @click="submit">{{
          review
            ? t("Исправить ответ", "Review answer")
            : editing
              ? t("Сохранить", "Save")
              : step === 0
                ? model === character(snapshot.profile)
                  ? t("Готово", "Done")
                  : t("Сохранить", "Save")
                : step === 4
                  ? t("Сохранить профиль", "Save profile")
                  : t("Дальше", "Next")
        }}</UiButton>
      </footer>
    </div>
  </dialog>
</template>
<style scoped>
.profile {
  width: min(100%, 460px);
  max-width: none;
  max-height: none;
  height: 100dvh;
}
.frame {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: env(safe-area-inset-top) 18px env(safe-area-inset-bottom);
}
header {
  padding: 8px 0;
}
header button {
  border-radius: 50px;
}
.end {
  margin-left: auto;
}
.content {
  overflow: auto;
  outline: none;
  flex: 1;
  padding: 12px 4px;
  margin: 0 -4px;
}
.progress {
  display: flex;
  gap: 5px;
  height: 4px;
}
.progress i {
  flex: 1;
  transform: skew(-15deg);
  background: var(--control);
}
.progress .filled {
  background: var(--indicator);
}
.gear {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.gear button {
  padding: 12px 10px;
  margin: 0;
  overflow-wrap: anywhere;
  text-align: left;
}
.gear svg {
  width: 18px;
  height: 18px;
  flex: none;
  color: var(--indicator);
}
.abilities span {
  display: block;
  margin-top: 6px;
}
footer [role="alert"] {
  margin-bottom: 10px;
}
h1:focus {
  outline: none;
}
h1 {
  font-size: clamp(30px, 9vw, 39px);
  margin: 6px 0 14px;
}
h2 {
  margin: 24px 0 14px;
}
h3 {
  font: bold 16px var(--font-body);
  margin: 22px 0 12px;
}
.content :deep(p) {
  font: 15px/1.4 var(--font-body);
  margin: 12px 0 18px;
  color: var(--muted);
}
.option {
  background: var(--panel);
  width: 100%;
  border-radius: 14px;
  justify-content: space-between;
  padding: 15px 16px;
  margin-bottom: 9px;
  font-size: 16px;
}
.option[aria-pressed="true"] {
  background: var(--selected);
  box-shadow: inset 0 0 0 2px var(--indicator);
}
.content > .option[aria-pressed="true"]:after {
  content: "✓";
  color: var(--indicator);
}
.duo {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.duo button {
  position: relative;
  flex-direction: column;
  padding: 10px 0;
}
.duo svg:first-child {
  height: clamp(180px, 32dvh, 310px);
  width: 100%;
}
.duo svg:nth-of-type(2) {
  position: absolute;
  right: 10px;
  top: 12px;
  color: var(--indicator);
}
footer {
  padding: 10px 0 16px;
}
footer > button {
  width: 100%;
}
.summary {
  display: grid;
  grid-template-columns: 45% 1fr;
  align-items: center;
  background: var(--panel);
  padding: 10px 12px 10px 0;
  border-radius: 18px;
}
.summary svg {
  width: 100%;
  height: 208px;
}
strong,
small {
  display: block;
}
.summary strong + small {
  margin-top: 12px;
}
.abilities summary {
  padding: 16px 0;
  cursor: pointer;
  font: var(--type-label);
}
.setting {
  justify-content: start;
  width: 100%;
  border-top: 1px solid var(--border);
  gap: 12px;
  text-align: left;
  padding: 12px 0;
  min-height: 54px;
}
.setting small {
  text-align: right;
  margin-left: auto;
  max-width: 46%;
}
.setting svg {
  width: 17px;
  flex: none;
}
[role="alert"] {
  font-size: 14px;
  color: var(--error);
}
@media (max-height: 720px) {
  .schedule h2,
  .schedule h3 {
    margin: 12px 0 8px;
  }
  .schedule h2 {
    font-size: 24px;
  }
  .schedule p {
    margin: 8px 0;
    font-size: 14px;
  }
  .gear button {
    padding-block: 8px;
    min-height: 44px;
  }
}
@media (min-width: 600px) {
  .profile {
    height: min(850px, 94dvh);
    border-radius: 24px;
  }
}
</style>
