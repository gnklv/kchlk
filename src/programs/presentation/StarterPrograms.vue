<script setup lang="ts">
import {
  catalogIds,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import { retainStarterChoices } from "./starterChoices";
import UiField from "../../ui/UiField.vue";
import type { StarterEdition } from "../starterCatalog";
import { supportNames } from "./supportNames";
import { useToday } from "./useToday";
import VolumeEvidence from "./VolumeEvidence.vue";
import { feedbackPolicy } from "../../training/feedback";
import { timingText } from "./timingText";
import { replacementKey } from "./replacementContext";
import VariationOffer from "./VariationOffer.vue";
import WeeklyLoad from "./WeeklyLoad.vue";
import { rankWeek } from "../domain/rankWeek";
import { computed, ref, nextTick, watch, inject, useId } from "vue";
import {
  starterPreview,
  movementDays,
  pressAlternative,
  starterOptions,
  starterMatch,
  type Support,
} from "../starterPrograms";
import { title } from "../../catalog/catalog";
import {
  emptyProfile,
  equipment,
  goals,
  levels,
  type TrainingPreferences,
} from "../../profile/profile";
import { label } from "../../profile/labels";
import { t } from "../../preferences";
import {
  timed,
  requiresSide,
  type Entry,
  type Session,
} from "../../training/log";
import type { ProgramInput, ProgramState } from "../domain/programState";
import UiButton from "../../ui/UiButton.vue";
import UiSegments from "../../ui/UiSegments.vue";
import UiIcon from "../../ui/UiIcon.vue";
const headingId = useId();
const props = defineProps<{
  preferences?: TrainingPreferences;
  state?: ProgramState;
  sessions: Session[];
  draft: Entry[];
  disabled: boolean;
}>();
const emit = defineEmits<{ apply: [input: ProgramInput] }>();
const defaults = () => props.preferences ?? emptyProfile().training;
const settings = ref({ ...defaults(), gear: [...defaults().gear] });
const frequency = ref(3);
const edition = ref<StarterEdition>("auto");
const unavailable = ref<Support[]>([]);
const chosen = ref<string>();
const confirmed = ref(false);
const dialog = ref<HTMLDialogElement>();
const today = useToday();
const accepted = ref<string[]>([]);
const context = inject(replacementKey, undefined);
const request = computed(() => ({ ...settings.value, days: frequency.value }));
function rank(p: TrainingPreferences) {
  return starterOptions(
    { ...p, edition: edition.value },
    props.sessions,
    unavailable.value,
    props.state,
    today.value,
    props.draft,
    context?.value.favorites,
  );
}
const options = computed(() => rank(request.value));
const fallback = computed(() => {
  if (edition.value !== "auto" || !request.value.gear.length) return;
  const match = starterMatch(request.value, options.value, rank);
  return match?.kind === "exact" ? undefined : match;
});
let search:
  | {
      gear: TrainingPreferences["gear"];
      days: number;
      top: number;
      source: string;
    }
  | undefined;
function remember(source: string) {
  search = {
    gear: [...settings.value.gear],
    days: frequency.value,
    top: dialog.value?.scrollTop ?? 0,
    source,
  };
}
function previewFallback() {
  const match = fallback.value;
  if (!match) return;
  remember("fallback");
  settings.value.gear = [...match.preferences.gear];
  frequency.value = match.preferences.days;
  choose(match.plan.id);
}
const list = computed(() => options.value.filter((o) => !o.distance));
const supports = computed(() =>
  edition.value === "auto"
    ? [
        ...new Set(
          catalogIds
            .filter((id) => settings.value.gear.includes(manifests[id].gear))
            .flatMap((id) => manifests[id].supports),
        ),
      ]
    : [
        ...new Set(
          list.value
            .filter((o) => !o.missing.length)
            .flatMap((o) => o.supports),
        ),
      ],
);
function toggleSupport(id: Support) {
  unavailable.value = unavailable.value.includes(id)
    ? unavailable.value.filter((x) => x !== id)
    : [...unavailable.value, id];
}
const selected = computed(() => list.value.find((o) => o.id === chosen.value));
const alternative = computed(() =>
  selected.value?.coverage.press === 0
    ? pressAlternative(list.value, frequency.value, settings.value.minutes)
    : undefined,
);
const movementNames = computed(() => ({
  press: t("Жимы на грудь и плечи", "Chest and shoulder presses"),
  pull: t("Тяги на спину", "Rows and vertical pulls"),
  knee: t("Приседания, выпады и жим ногами", "Squats, lunges and leg presses"),
  posterior: t(
    "Разгибание бедра и сгибание ног",
    "Hip extension and leg curls",
  ),
}));
const vary = ref(false);
watch(vary, () => {
  confirmed.value = false;
});
const extras = ref<Partial<Record<number, ExerciseId>>>({});
const queries = ref<string[]>([]);
const expanded = ref<boolean[]>([]);
function suggestions(i: number) {
  const query = queries.value[i]?.trim().toLowerCase();
  const items = ranked.value[i] ?? [];
  return query
    ? items.filter((row) =>
        title(row.slot.exerciseId).toLowerCase().includes(query),
      )
    : expanded.value[i]
      ? items
      : items.filter((row) => row.suggested).slice(0, 3);
}
function setExtra(i: number, id?: ExerciseId) {
  extras.value[i] = id;
  confirmed.value = false;
  queries.value[i] = "";
  expanded.value[i] = false;
}
const preview = computed(() =>
  selected.value
    ? starterPreview(selected.value, accepted.value, extras.value, vary.value)
    : [],
);
const ranked = computed(() => {
  const plan = selected.value;
  if (!plan) return [];
  const pools = plan.days.map((day) =>
    vary.value
      ? day.extras.filter((row) => row.slot.exerciseId !== plan.variation?.to)
      : day.extras,
  );
  if (
    !vary.value &&
    !accepted.value.length &&
    !Object.values(extras.value).some(Boolean)
  )
    return pools;
  return rankWeek(preview.value, pools, plan.history, extras.value);
});
const ids = computed(() =>
  preview.value.map((day) => day.slots.map((slot) => slot.exerciseId)),
);
const coverage = computed(() => movementDays(ids.value));
const required = computed(() => ids.value.flat().map((id) => manifests[id]));
const gear = computed(() => [...new Set(required.value.map((m) => m.gear))]);
const setup = computed(() => [
  ...new Set(required.value.flatMap((m) => m.supports)),
]);
function choose(id?: string) {
  chosen.value = id;
  confirmed.value = false;
  nextTick(() => {
    dialog.value?.scrollTo(0, 0);
    dialog.value?.querySelector("h2")?.focus({ preventScroll: true });
  });
}
function open() {
  search = undefined;
  edition.value = "auto";
  const p = defaults();
  settings.value = { ...p, gear: [...p.gear] };
  unavailable.value = [...(p.gym?.unavailable ?? [])];
  frequency.value = Math.min(4, Math.max(2, p.days));
  choose();
  dialog.value?.showModal();
}
function toggle(item: TrainingPreferences["gear"][number]) {
  const gear = settings.value.gear;
  settings.value.gear = gear.includes(item)
    ? gear.filter((g) => g !== item)
    : [...gear, item];
}
function back() {
  if (!chosen.value) return dialog.value?.close();
  const previous = search;
  search = undefined;
  if (!previous) return choose();
  settings.value.gear = previous.gear;
  frequency.value = previous.days;
  chosen.value = undefined;
  nextTick(() => {
    const panel = dialog.value;
    if (!panel) return;
    const source = panel.querySelector<HTMLButtonElement>(
      `[data-starter="${CSS.escape(previous.source)}"]`,
    );
    panel.scrollTop = previous.top;
    (source ?? panel.querySelector("h2"))?.focus({ preventScroll: true });
  });
}
const previewChanged = ref(false);
watch(selected, (current, previous) => {
  if (current && previous && current.id === previous.id) {
    const kept = retainStarterChoices(
      previous,
      current,
      accepted.value,
      extras.value,
      vary.value,
    );
    if (kept.invalidated) {
      accepted.value = kept.accepted;
      extras.value = kept.extras;
      vary.value = kept.vary;
      confirmed.value = false;
      previewChanged.value = true;
    }
    return;
  }
  previewChanged.value = false;
  vary.value = false;
  confirmed.value = false;
  accepted.value = [];
  extras.value = {};
  expanded.value = [];
  queries.value = selected.value?.days.map(() => "") ?? [];
});
function apply() {
  const item = selected.value;
  if (props.disabled || !item || item.blocked || !confirmed.value) return;
  dialog.value?.close();
  emit("apply", {
    name:
      t(...item.title) +
      (edition.value === "auto"
        ? t(" · Авто", " · Auto")
        : item.note
          ? t(" · Вариант 2", " · Option 2")
          : "") +
      " · " +
      label(settings.value.goal),
    days: preview.value.map(({ slots }) => ({ slots })),
  });
}
</script>
<template>
  <slot :open="open"
    ><UiButton :disabled icon="list" @click="open">{{
      t("Готовые программы", "Starter programs")
    }}</UiButton></slot
  >
  <dialog
    class="drawer starters"
    ref="dialog"
    :aria-labelledby="headingId"
    @cancel.prevent="back"
  >
    <header class="row">
      <h2 :id="headingId" tabindex="-1" autofocus>
        {{
          selected
            ? t(...selected.title)
            : t("Готовые программы", "Starter programs")
        }}
      </h2>
      <button
        type="button"
        class="round"
        :aria-label="selected ? t('Назад', 'Back') : t('Закрыть', 'Close')"
        @click="back"
      >
        <UiIcon :name="selected ? 'back' : 'close'" />
      </button>
    </header>
    <div class="stack" v-show="!selected">
      <details class="settings">
        <summary>
          {{ label(settings.goal) }} · {{ label(settings.level)
          }}<small>{{
            settings.gear.map(label).join(" · ") ||
            t("Выберите инвентарь", "Select equipment")
          }}</small>
        </summary>
        <div
          v-for="field in ['goal', 'level'] as const"
          :key="field"
          class="wrap"
        >
          <button
            type="button"
            class="pill"
            v-for="item in field === 'goal' ? goals : levels"
            :key="item"
            :aria-pressed="settings[field] === item"
            @click="Object.assign(settings, { [field]: item })"
          >
            {{ label(item) }}
          </button>
        </div>
        <div class="wrap">
          <button
            type="button"
            class="pill"
            v-for="g in equipment"
            :key="g"
            :aria-pressed="settings.gear.includes(g)"
            @click="toggle(g)"
          >
            {{ label(g) }}
          </button>
        </div>
        <small>{{
          t(
            "Изменения действуют только для этого подбора.",
            "Changes here only affect this preview.",
          )
        }}</small>
      </details>
      <UiSegments
        v-model="frequency"
        :label="t('Тренировок в неделю', 'Days per week')"
        :options="
          [2, 3, 4].map((value) => ({
            value,
            label: value + t(' дня', ' days'),
          }))
        "
      />
      <UiSegments
        v-model="edition"
        :label="t('Версия программы', 'Program edition')"
        :options="[
          { value: 'auto', label: t('Авто', 'Auto') },
          { value: 'original', label: t('Исходные', 'Originals') },
          { value: 'alternate', label: t('Новые варианты', 'New variants') },
        ]"
      />
      <small v-if="edition === 'auto'">{{
        t(
          "Учитываем инвентарь, время и журнал. Комфортные повторы и время планки можно указать в профиле в разделе «Мои возможности».",
          "Matched to your equipment, time and history. Set comfortable reps and hold times in Profile → My abilities.",
        )
      }}</small>
      <details v-if="supports.length || unavailable.length" class="settings">
        <summary>
          {{ t("Чего нет в зале?", "Unavailable equipment")
          }}<small v-if="unavailable.length">{{
            unavailable.map((k) => supportNames[k] ?? k).join(" · ")
          }}</small>
        </summary>
        <div class="wrap">
          <button
            type="button"
            class="pill"
            v-for="k in new Set([...supports, ...unavailable])"
            :key="k"
            :aria-pressed="unavailable.includes(k)"
            @click="toggleSupport(k)"
          >
            {{ supportNames[k] ?? k }}
          </button>
        </div>
        <small>{{
          t(
            "Отметьте то, чего нет. Настройки действуют до закрытия подбора.",
            "Select missing items. These exclusions reset when you close the picker.",
          )
        }}</small>
      </details>
      <small v-if="preferences"
        >{{ preferences.gym?.name ?? t("В профиле", "Profile") }} ·
        {{ preferences.days }} × {{ settings.minutes }} {{ t("мин", "min") }} ·
        {{ label(settings.priority) }}</small
      >
      <small v-if="settings.days < 2 || settings.days > 4">{{
        t(
          "Пока доступны шаблоны на 2–4 дня. Число дней можно изменить в редакторе.",
          "Templates cover 2–4 days. Adjust the number of days in the editor.",
        )
      }}</small>
      <small v-if="list.some((p) => !p.blocked && p.familiar.length)">{{
        t(
          "При равных условиях выше программы с большей долей знакомых упражнений.",
          "When other criteria match, a higher share of familiar exercises ranks first.",
        )
      }}</small>
      <section v-if="fallback" class="stack">
        <strong
          >{{ t("Ближайший вариант", "Closest match") }} ·
          {{ t(...fallback.plan.title) }}</strong
        >
        <small v-if="fallback.preferences.days !== frequency">
          {{
            t(
              "С вашим инвентарём подойдёт другое расписание.",
              "Your equipment works with a different schedule.",
            )
          }}
          {{ t("Тренировок в неделю", "Days per week") }} · {{ frequency }} →
          {{ fallback.preferences.days }}
        </small>
        <small v-if="'gear' in fallback && fallback.gear">
          {{
            t(
              "Для этого варианта понадобится дополнительный инвентарь.",
              "This option requires additional equipment.",
            )
          }}
          {{ label(fallback.gear) }}.
        </small>
        <small v-if="fallback.plan.minutes > settings.minutes"
          >{{
            t(
              "Самая длинная тренировка превышает лимит на",
              "The longest session exceeds your limit by",
            )
          }}
          {{ fallback.plan.minutes - settings.minutes }}
          {{ t("мин", "min") }}.</small
        >
        <small
          >{{ fallback.plan.days.map((d) => d.minutes).join(" / ") }}
          {{ t("мин", "min") }} ·
          {{
            t("Профиль не изменится.", "Your profile stays unchanged.")
          }}</small
        >
        <small v-if="fallback.plan.supports.length"
          >{{ t("Также потребуется", "Also required") }} ·
          {{
            fallback.plan.supports.map((k) => supportNames[k] ?? k).join(", ")
          }}</small
        >
        <UiButton
          variant="secondary"
          data-starter="fallback"
          @click="previewFallback"
          >{{
            "gear" in fallback && fallback.gear
              ? t("Посмотреть с этим инвентарём", "Preview with this equipment")
              : t("Посмотреть программу", "Preview plan")
          }}</UiButton
        >
      </section>
      <small v-else-if="!list.some((p) => !p.blocked)">{{
        t(
          "Нет совпадений. Проверьте инвентарь выше или выберите другое число дней.",
          "No matches. Review equipment above or try a different frequency.",
        )
      }}</small>
      <button
        type="button"
        class="card"
        v-for="item in list"
        :key="item.id"
        :disabled="item.blocked"
        :data-starter="item.id"
        @click="
          remember(item.id);
          choose(item.id);
        "
      >
        <span class="row"
          ><b>{{ t(...item.title) }}</b
          ><UiIcon v-if="!item.blocked" name="right"
        /></span>
        <small v-if="edition === 'auto'" class="match">{{
          item.adapted
            ? t("С заменами", "With substitutions")
            : item.note
              ? t("Вариант 2", "Option 2")
              : t("Исходная", "Original")
        }}</small>
        <small v-if="item.note">{{ t(...item.note) }}</small>
        <small>{{ item.gear.map(label).join(" · ") }}</small>
        <small v-if="!item.coverage.press" class="match">{{
          t("Без жимов на грудь и плечи", "No chest or shoulder presses")
        }}</small>
        <small v-if="!item.blocked && item.familiar.length" class="match"
          >{{
            t("Знакомые в основе программы", "Familiar exercises in base plan")
          }}
          · {{ item.familiar.length }} / {{ item.exerciseCount }}</small
        >
        <small
          v-if="
            !item.blocked &&
            item.days.some((day) => day.adjustments.some(Boolean))
          "
          >{{
            t("Есть вариант с меньшим объёмом", "Lower-volume option available")
          }}</small
        >
        <small v-if="item.missing.length"
          >{{ t("Не выбрано", "Missing") }} ·
          {{ item.missing.map(label).join(", ") }}</small
        >
        <small v-if="item.absent.length"
          >{{ t("Недоступно", "Unavailable") }} ·
          {{ item.absent.map((k) => supportNames[k] ?? k).join(", ") }}</small
        >
        <small v-if="item.beyondCapacity.length"
          >{{ t("Исключено в профиле", "Excluded in profile") }} ·
          {{ item.beyondCapacity.map(title).join(", ") }}</small
        >
        <small v-if="item.pain.length"
          >{{
            t(
              "Подбор приостановлен из-за отметки о боли",
              "Selection paused due to reported pain",
            )
          }}
          · {{ item.pain.map(title).join(", ") }}</small
        >
        <span class="time" v-if="!item.blocked"
          >{{ item.days.map((d) => d.minutes).join(" / ") }}
          {{ t("мин", "min") }}
          <span v-if="item.minutes > settings.minutes">{{
            t("Дольше лимита", "Over budget")
          }}</span></span
        >
      </button>
      <small>{{
        t(
          "Шаблоны для самостоятельного выбора. Экспертная проверка ещё не завершена.",
          "Choose a template to review. Specialist review is pending.",
        )
      }}</small>
    </div>
    <div v-if="selected" class="stack">
      <strong v-if="selected.note && !vary">{{ t(...selected.note) }}</strong>
      <p>{{ label(settings.goal) }} · {{ label(settings.level) }}</p>
      <small>{{
        t(
          "Рабочие подходы × повторы или секунды. RIR — сколько повторов оставить в запасе. Вес выберите самостоятельно.",
          "Work sets × reps or seconds. RIR is reps left in reserve. Choose loads yourself.",
        )
      }}</small>
      <VariationOffer
        v-if="
          selected.variation &&
          !Object.values(extras).includes(selected.variation.to)
        "
        :change="selected.variation"
        v-model="vary"
        :disabled
      />
      <WeeklyLoad :days="preview" :history="selected.history" />
      <div class="settings" v-if="!coverage.press">
        <strong>{{
          t("Без жимов на грудь и плечи", "No chest or shoulder presses")
        }}</strong>
        <small>{{
          t(
            "Для груди есть сведение рук. В этом движении нет разгибания локтя, как в жиме.",
            "Chest flyes are included. They do not involve the elbow extension of a press.",
          )
        }}</small>
        <UiButton
          v-if="alternative"
          variant="ghost"
          @click="choose(alternative.id)"
          >{{ t("Вариант с жимом", "With presses") }} ·
          {{ t(...alternative.title) }}</UiButton
        >
      </div>
      <details class="settings">
        <summary>
          {{ t("Движения по дням недели", "Movement frequency") }}
        </summary>
        <small>{{
          t(
            "Сколько тренировок включают движение. Несколько упражнений за день считаются один раз.",
            "Workouts that include each movement. Multiple exercises on one day count once.",
          )
        }}</small>
        <div class="frequency" v-for="(name, key) in movementNames" :key="key">
          <span>{{ name }}</span><strong
            >{{ coverage[key] }} / {{ selected.days.length }}</strong
          >
        </div>
      </details>
      <details class="settings" v-if="selected.familiar.length">
        <summary>
          {{
            t("Знакомые в основе программы", "Familiar exercises in base plan")
          }}
          · {{ selected.familiar.length }} / {{ selected.exerciseCount }}
        </summary>
        <small
          >{{
            t(
              "Выполнялись хотя бы в два разных дня за последние",
              "Logged on at least two days in the last",
            )
          }}
          {{ feedbackPolicy.days }} {{ t("дней", "days") }}</small
        >
        <p>{{ selected.familiar.map(title).join(", ") }}</p>
      </details>
      <details class="settings">
        <summary>
          {{ t("Как рассчитано время", "How time is estimated") }}
        </summary>
        <small>{{ timingText() }}</small>
      </details>
      <p v-if="preview.some((d) => d.minutes > settings.minutes)">
        {{
          t(
            "Некоторые дни дольше лимита. Измените объём в редакторе.",
            "Some days exceed your time budget. Adjust the work in the editor.",
          )
        }}
      </p>
      <section v-for="(day, i) in preview" :key="i">
        <div class="row">
          <b>{{ t("День", "Day") }} {{ i + 1 }}</b
          ><b>≈ {{ day.minutes }} {{ t("мин", "min") }}</b>
        </div>
        <div v-for="(s, j) in day.slots" :key="s.exerciseId">
          <div class="line">
            <span
              >{{ title(s.exerciseId)
              }}<small
                >{{ t("Отдых", "Rest") }} {{ s.restSeconds }} {{ t("с", "s")
                }}<template v-if="s.targetRir">
                  · RIR {{ s.targetRir }}</template
                ></small
              ></span
            >
            <strong
              >{{ s.sets }} × {{ s.min }}–{{ s.max
              }}{{ timed(s.exerciseId) ? t(" с", " s") : ""
              }}<small v-if="requiresSide(s.exerciseId)">{{
                t("на сторону", "per side")
              }}</small></strong
            >
          </div>
          <small
            v-if="
              selected.days[i]!.slots[j]?.exerciseId === s.exerciseId &&
              selected.days[i]!.abilities[j] === 'profile'
            "
            >{{
              t(
                "Минимум учитывает твои возможности из профиля.",
                "The minimum accounts for your profile.",
              )
            }}</small
          >
          <small
            v-else-if="
              selected.days[i]!.slots[j]?.exerciseId === s.exerciseId &&
              selected.days[i]!.abilities[j] === 'history'
            "
            >{{
              t(
                "Минимум учитывает последние две тренировки.",
                "Based on the last two logged sessions.",
              )
            }}</small
          >
          <template v-if="selected.days[i]!.adjustments[j]">
            <VolumeEvidence
              :rows="selected.days[i]!.adjustments[j]!"
              :target="s.targetRir!"
            />
            <label class="adjust"
              ><input
                type="checkbox"
                v-model="accepted"
                :value="i + '-' + j"
              />{{ t("Убрать один подход", "Remove one set") }} ·
              {{ selected.days[i]!.slots[j]!.sets }} →
              {{ selected.days[i]!.slots[j]!.sets - 1 }}</label
            >
          </template>
        </div>
        <template v-if="edition === 'auto'">
          <UiButton v-if="extras[i]" variant="ghost" @click="setExtra(i)">{{
            t("Убрать дополнение", "Remove extra exercise")
          }}</UiButton>
          <details v-else-if="ranked[i]?.length ?? 0" class="settings extras">
            <summary>
              {{ t("Дополнить день", "Add an exercise") }} ·
              {{ ranked[i]?.length ?? 0 }}
            </summary>
            <small>{{
              t(
                "Подбор учитывает нагрузку за неделю и первые предложения для других дней. Выбор упражнения обновит рекомендации.",
                "Suggestions account for weekly workload and first picks on other days. Choosing an exercise updates the list.",
              )
            }}</small>
            <UiField
              :model-value="queries[i] ?? ''"
              @update:model-value="queries[i] = $event"
              :label="t('Найти упражнение', 'Find exercise')"
            />
            <button
              type="button"
              class="card"
              v-for="row in suggestions(i)"
              :key="row.slot.exerciseId"
              @click="setExtra(i, row.slot.exerciseId)"
            >
              <b>+ {{ title(row.slot.exerciseId) }}</b>
              <small v-if="row.overlap">{{
                t("Мало времени на восстановление", "Short recovery interval")
              }}</small>
              <small v-if="row.capacity !== 'open'">
                {{ row.slot.sets }} × {{ row.slot.min }}–{{ row.slot.max
                }}{{ timed(row.slot.exerciseId) ? t(" с", " s") : "" }} ·
                {{
                  row.capacity === "below"
                    ? t(
                        "Выше указанного или выполненного уровня. Можно изменить цель в редакторе.",
                        "Above your reported or logged ability. Adjust the target in the editor.",
                      )
                    : row.capacity === "unknown"
                      ? t(
                          "Проверьте, посильна ли цель",
                          "Check the target before adding",
                        )
                      : row.capacity === "profile"
                        ? t("По данным профиля", "Based on your profile")
                        : t(
                            "По результатам тренировок",
                            "Based on logged results",
                          )
                }}
              </small>
              <small v-if="row.outsideKit">{{
                t("Другой инвентарь", "Different equipment")
              }}</small>
              <small
                >{{ label(manifests[row.slot.exerciseId].gear) }} ·
                {{ row.minutes - selected.days[i]!.minutes + day.minutes }}
                {{ t("мин всего", "min total") }}</small
              >
            </button>
            <UiButton
              variant="ghost"
              v-if="
                !queries[i]?.trim() &&
                (expanded[i] ||
                  (ranked[i]?.length ?? 0) > suggestions(i).length)
              "
              @click="expanded[i] = !expanded[i]"
              >{{
                expanded[i]
                  ? t("Свернуть", "Show less")
                  : t("Показать все", "Show all")
              }}</UiButton
            >
            <small v-if="!suggestions(i).length">{{
              queries[i]?.trim()
                ? t("Нет подходящих упражнений", "No matching exercises")
                : t(
                    "Можно оставить день без дополнений.",
                    "You can leave this day as planned.",
                  )
            }}</small>
          </details>
          <small v-else>{{
            t(
              "Нет дополнений с учётом времени и инвентаря.",
              "No additions fit your time and equipment.",
            )
          }}</small>
        </template>
      </section>
      <div class="settings">
        <b>{{ t("Что понадобится", "Equipment checklist") }}</b>
        <p>
          {{
            [
              ...gear.map(label),
              ...setup.map((k) => supportNames[k] ?? k),
            ].join(" · ")
          }}
        </p>
        <p v-if="previewChanged" role="alert">
          {{
            selected.blocked
              ? t(
                  "После обновления журнала программа недоступна. Выберите другую программу.",
                  "This program is unavailable after the journal update. Choose another program.",
                )
              : t(
                  "Программа изменилась после обновления журнала. Проверьте упражнения и подтвердите инвентарь ещё раз.",
                  "The program changed after the journal update. Review the exercises and confirm your equipment again.",
                )
          }}
        </p>
        <label
          ><input
            type="checkbox"
            v-model="confirmed"
            @change="previewChanged = false"
            :disabled="selected.blocked"
          />{{ t("Всё оборудование доступно", "I have this equipment") }}</label
        >
      </div>
      <small>{{
        t(
          "Шаблон ещё не проверен специалистом. Проверьте упражнения и нагрузку перед сохранением.",
          "Specialist review is pending. Review exercises and workload before saving.",
        )
      }}</small>
      <UiButton
        :disabled="disabled || !confirmed || selected.blocked"
        @click="apply"
        >{{ t("Открыть в редакторе", "Open in editor") }}</UiButton
      >
      <UiButton variant="secondary" @click="back">{{
        t("К списку программ", "Back to programs")
      }}</UiButton>
    </div>
  </dialog>
</template>
<style scoped>
.starters {
  padding: 0 var(--gutter) calc(20px + env(safe-area-inset-bottom));
  max-height: 92dvh;
  overflow-wrap: anywhere;
}
.stack {
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
header {
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
  padding: 12px 0;
}
h2 {
  font-size: clamp(21px, 6vw, 28px);
}
.row,
.line {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}
.settings,
.card,
section {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 14px;
}
details.settings {
  padding-block: 4px;
}
details.settings > summary {
  padding-block: 10px;
}
.card {
  font: inherit;
  text-align: left;
  border: 1px solid var(--border);
  color: inherit;
  cursor: pointer;
}
.card:disabled {
  background: transparent;
  color: var(--muted);
  cursor: default;
}
b {
  font: var(--type-action);
}
small {
  display: block;
  margin-top: 4px;
}
.frequency {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font: var(--type-label);
  margin-top: 12px;
}
.frequency,
.line {
  flex-wrap: wrap;
}
.line span {
  flex: 1 1 9em;
}
.match {
  font: var(--type-label);
  color: var(--text);
}
.adjust {
  padding: 6px 10px;
  background: var(--bg);
  border-radius: 10px;
}
.adjust:has(:checked) {
  background: var(--accent);
  color: var(--on-accent);
}
.time {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  font: var(--type-label);
  margin-top: 10px;
}
.time span {
  color: var(--muted);
  font-size: 12px;
}
summary,
label {
  font: var(--type-label);
  cursor: pointer;
}
.wrap,
.settings p {
  margin: 12px 0;
}
.pill[aria-pressed="true"] {
  background: var(--text);
  color: var(--bg);
}
label {
  display: flex;
  gap: 10px;
  align-items: center;
  min-height: 44px;
}
input {
  width: 22px;
  height: 22px;
  accent-color: var(--text);
  flex: none;
}
.line {
  padding-top: 10px;
  margin-top: 10px;
  border-top: 1px solid var(--border);
  font: var(--type-label);
}
.line strong {
  margin-left: auto;
  text-align: right;
}
</style>
