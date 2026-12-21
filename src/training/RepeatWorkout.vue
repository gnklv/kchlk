<script setup lang="ts">
import { computed, ref, onMounted, nextTick } from "vue";
import { title, weightLabel } from "../catalog/catalog";
import { locale, t } from "../preferences";
import ProgramEditor from "../programs/presentation/ProgramEditor.vue";
import type { ProgramInput } from "../programs/domain/program";
import UiButton from "../ui/UiButton.vue";
import UiIcon from "../ui/UiIcon.vue";
import { requiresSide, type Session, type Journal } from "./log";
import { canRepeat, programSlots, repeatable } from "./repeatSession";
import { resultLabel } from "./resultLabel";
const props = defineProps<{
  session: Session;
  journal: Journal;
  disabled: boolean;
  temporary: boolean;
  error?: string;
}>();
const emit = defineEmits<{
  close: [];
  resume: [];
  repeat: [ids: string[], start: boolean];
  save: [input: ProgramInput];
}>();
const dialog = ref<HTMLDialogElement>();
const entries = ref(props.session.entries.filter(repeatable));
const omitted = props.session.entries.length - entries.value.length;
const excluded = ref<string[]>([]);
const selected = computed(() =>
  entries.value.filter((e) => !excluded.value.includes(e.entryId)),
);
const slots = computed(() => programSlots(selected.value));
const initial = ref<ProgramInput>();
const date = computed(() =>
  new Date(props.session.finishedAt).toLocaleDateString(locale.value, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }),
);
const active = computed(() => props.journal.programs?.versions.at(-1));
const blocked = computed(() => !canRepeat(props.journal));
const unavailable = computed(
  () =>
    !props.journal.sessions.some((s) =>
      s.entries.some((e) => e.entryId === props.session.entries[0]?.entryId),
    ),
);
onMounted(() => dialog.value?.showModal());
function close() {
  if (initial.value) {
    if (
      confirm(
        t(
          "Вернуться без сохранения программы?",
          "Discard program edits and go back?",
        ),
      )
    )
      initial.value = undefined;
  } else emit("close");
}
function move(index: number, by: number) {
  const [item] = entries.value.splice(index, 1);
  entries.value.splice(index + by, 0, item!);
}
function editProgram() {
  if (!slots.value) return;
  initial.value = {
    name: t("Тренировка · ", "Workout · ") + date.value,
    days: [{ slots: slots.value }],
  };
  nextTick(() => dialog.value?.scrollTo(0, 0));
}
function save(input: ProgramInput) {
  if (
    active.value &&
    !confirm(
      t(
        "Сделать новую программу активной? Она заменит будущие занятия текущей программы. История сохранится.",
        "Activate the new program? It will replace future workouts in the current program. History will be kept.",
      ),
    )
  )
    return;
  emit("save", input);
}
function copy(start: boolean) {
  emit(
    "repeat",
    selected.value.map((e) => e.entryId),
    start,
  );
}
</script>
<template>
  <dialog
    ref="dialog"
    class="drawer repeat-workout"
    :aria-label="t('Повторить тренировку', 'Repeat workout')"
    @cancel.prevent="close"
  >
    <header class="row">
      <div>
        <h2>
          {{
            initial
              ? t("Новая программа", "New program")
              : t("Повтор тренировки", "Repeat workout")
          }}
        </h2>
        <small>{{ date }}</small>
      </div>
      <button
        class="round"
        :aria-label="initial ? t('Назад', 'Back') : t('Закрыть', 'Close')"
        @click="close"
      >
        <UiIcon :name="initial ? 'back' : 'close'" />
      </button>
    </header>
    <p role="alert" v-if="error">{{ error }}</p>
    <p v-if="unavailable">
      {{
        t(
          "Тренировка больше недоступна. Откройте историю заново.",
          "Workout unavailable. Reopen history.",
        )
      }}
    </p>
    <div v-else-if="blocked" class="stack">
      <p>
        {{
          t(
            "У вас уже есть незавершённая тренировка. Завершите её перед повтором.",
            "Finish your current workout before repeating another one.",
          )
        }}
      </p>
      <UiButton @click="emit('resume')">{{
        t("К тренировке", "View workout")
      }}</UiButton>
    </div>
    <template v-else-if="initial">
      <small class="intro">{{
        t(
          "Перенесены только рабочие подходы. Проверьте цели и время отдыха.",
          "Only work sets were imported. Review targets and rest times.",
        )
      }}</small>
      <ProgramEditor
        :state="journal.programs"
        :initial
        :sessions="journal.sessions"
        :draft="[]"
        :disabled
        @save="save"
      />
    </template>
    <div class="stack" v-else>
      <small v-if="omitted"
        >{{
          t(
            "Пропущены архивные, пустые или несовместимые записи",
            "Archived, empty or incompatible entries skipped",
          )
        }}
        · {{ omitted }}</small
      >
      <template v-if="entries.length">
        <p>
          {{
            t(
              "Свободная тренировка. Прошлые результаты останутся подсказками, все подходы начнутся с пустыми полями.",
              "Free workout. Previous results appear as hints. All sets start blank.",
            )
          }}
        </p>
        <div>
          <section v-for="(entry, i) in entries" :key="entry.entryId">
            <div class="row">
              <button
                class="plain select"
                :aria-pressed="!excluded.includes(entry.entryId)"
                @click="
                  excluded = excluded.includes(entry.entryId)
                    ? excluded.filter((id) => id !== entry.entryId)
                    : [...excluded, entry.entryId]
                "
              >
                <span
                  ><UiIcon
                    v-if="!excluded.includes(entry.entryId)"
                    name="check"
                /></span>
                {{ title(entry.id) }}
              </button>
              <template v-if="entries.length > 1">
                <button
                  class="plain up"
                  :disabled="!i"
                  :aria-label="t('Выше', 'Move up') + ' · ' + title(entry.id)"
                  @click="move(i, -1)"
                >
                  <UiIcon name="right" />
                </button>
                <button
                  class="plain down"
                  :disabled="i === entries.length - 1"
                  :aria-label="t('Ниже', 'Move down') + ' · ' + title(entry.id)"
                  @click="move(i, 1)"
                >
                  <UiIcon name="right" />
                </button>
              </template>
            </div>
            <template v-if="!excluded.includes(entry.entryId)">
              <small>{{
                [entry.station, weightLabel(entry.id)]
                  .filter(Boolean)
                  .join(" · ")
              }}</small>
              <small
                v-if="requiresSide(entry.id) && entry.sets.some((s) => !s.side)"
                >{{
                  t(
                    "Сторона неизвестна. Выберите её в новой тренировке.",
                    "Side unknown. Choose it in the new workout.",
                  )
                }}</small
              >
              <div class="wrap">
                <span class="result" v-for="s in entry.sets" :key="s.setId">
                  {{
                    s.pair &&
                    selected.some((e) =>
                      e.sets.some((set) => set.setId === s.pair),
                    )
                      ? t("Суперсет · ", "Superset · ")
                      : s.drop
                        ? t("Сброс · ", "Drop · ")
                        : ""
                  }}{{ s.warmup ? t("Разминка · ", "Warm-up · ") : ""
                  }}{{
                    s.side === "left"
                      ? t("Л ", "L ")
                      : s.side === "right"
                        ? t("П ", "R ")
                        : requiresSide(entry.id)
                          ? "? "
                          : ""
                  }}{{ resultLabel(entry.id, s)
                  }}{{ s.pain ? t(" · Боль", " · Pain") : "" }}
                </span>
              </div>
            </template>
          </section>
        </div>
        <UiButton
          icon="play"
          :disabled="disabled || !selected.length"
          @click="copy(true)"
          >{{ t("Начать тренировку", "Start workout") }}</UiButton
        >
        <UiButton
          variant="secondary"
          :disabled="disabled || !selected.length"
          @click="copy(false)"
          >{{ t("Изменить до старта", "Edit before starting") }}</UiButton
        >
        <template v-if="!temporary && selected.length">
          <small
            v-if="selected.some((e) => e.sets.some((s) => s.drop || s.pair))"
            >{{
              t(
                "Повтор сохранит серии. В программу попадут обычные подходы без связок и дополнительных снижений веса.",
                "Repeating keeps groups. A new program includes regular sets without links or extra drops.",
              )
            }}</small
          >
          <UiButton
            v-if="slots"
            variant="ghost"
            icon="list"
            :disabled
            @click="editProgram"
            >{{ t("Создать программу", "Create program") }}</UiButton
          >
          <small v-else>{{
            t(
              "Для программы нужны рабочие подходы, равное число подходов на каждую сторону и не больше 20 упражнений по 20 подходов.",
              "Programs require work sets, equal counts per side and up to 20 exercises with up to 20 sets each.",
            )
          }}</small>
        </template>
      </template>
    </div>
  </dialog>
</template>
<style scoped>
dialog {
  padding: 0 var(--gutter) calc(20px + env(safe-area-inset-bottom));
  max-height: 92dvh;
  overflow-wrap: anywhere;
}
header {
  position: sticky;
  top: 0;
  z-index: 1;
  justify-content: space-between;
  padding: 14px 0;
  background: var(--bg);
}
h2 {
  font-size: clamp(22px, 6.6vw, 32px);
}
.intro {
  display: block;
  margin: 0 0 12px;
}
.stack {
  grid-template-columns: minmax(0, 1fr);
}
p {
  font: var(--type-label);
}
section {
  padding: 6px 0 12px;
  border-block-start: 1px solid var(--border);
}
section .row {
  gap: 0;
}
.select {
  flex: 1;
  text-align: left;
  justify-content: start;
  gap: 10px;
}
.select span {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  border: 1px solid var(--muted);
  flex: none;
  display: grid;
  place-items: center;
}
.select[aria-pressed="true"] span {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
  border: none;
}
.select[aria-pressed="false"] {
  color: var(--muted);
}
.up svg {
  transform: rotate(-90deg);
}
.down svg {
  transform: rotate(90deg);
}
.plain:disabled {
  opacity: 0.25;
}
.wrap {
  margin-top: 6px;
}
.result {
  font: var(--type-label);
  padding: 6px 9px;
  background: var(--panel);
  border-radius: 8px;
}
@media (max-width: 360px) {
  .stack > button:not(.ghost) {
    font-size: 20px;
  }
}
</style>
