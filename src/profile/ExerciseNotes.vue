<script setup lang="ts">
import { computed, inject, ref, shallowRef } from "vue";
import { t } from "../preferences";
import { title } from "../catalog/catalog";
import type { ExerciseId } from "../exercises/library";
import type { Entry } from "../training/log";
import { needsStation, stationLabel } from "../training/results";
import UiButton from "../ui/UiButton.vue";
import UiIcon from "../ui/UiIcon.vue";
import { notesKey } from "./useProfile";
import { exerciseNotes, withNotes } from "./exerciseNotes";
import type { Snapshot } from "./profile";

const props = defineProps<{ id: ExerciseId; entry?: Entry }>();
defineEmits<{ station: [label: string] }>();
const { snapshot, busy, ready, save, error } = inject(notesKey)!;
const sheet = ref<HTMLDialogElement>();
const base = shallowRef<Snapshot>();
const machine = computed(() => props.entry && needsStation(props.id));
const station = computed(() => stationLabel(props.entry?.station));
const gym = computed(() => props.entry?.gym);
const saved = computed(() =>
  exerciseNotes(snapshot.value.profile, props.id, gym.value?.id, station.value),
);
const preview = computed(() => {
  const s = saved.value.setup;
  return s
    ? [
        s.seat && t("Сиденье", "Seat") + " " + s.seat,
        s.back && t("Спинка", "Backrest") + " " + s.back,
        s.details,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
});
const text = ref(""),
  seat = ref(""),
  back = ref(""),
  details = ref("");
const failed = ref(false);
function open() {
  base.value = snapshot.value;
  const note = saved.value;
  text.value = note.text;
  seat.value = note.setup?.seat ?? "";
  back.value = note.setup?.back ?? "";
  details.value = note.setup?.details ?? "";
  failed.value = false;
  sheet.value?.showModal();
}
async function commit() {
  const original = base.value;
  if (!original || busy.value) return;
  const setup =
    machine.value && station.value
      ? {
          id: props.id,
          gymId: gym.value?.id,
          station: station.value,
          seat: seat.value,
          back: back.value,
          details: details.value,
        }
      : undefined;
  const profile = withNotes(original.profile, props.id, text.value, setup);
  failed.value = !(await save(profile, original.revision));
  if (!failed.value) sheet.value?.close();
}
</script>
<template>
  <div
    v-if="
      machine &&
      entry &&
      !entry.decision &&
      !entry.sets.some((s) => s.done) &&
      saved.stations.length &&
      (!saved.setup || saved.stations.length > 1)
    "
    class="stations"
  >
    <small>{{ t("Сохранённые", "Saved") }}</small>
    <button
      v-for="s in saved.stations"
      type="button"
      class="pill"
      :key="s.station"
      :aria-pressed="station === s.station"
      @click="$emit('station', s.station)"
    >
      {{ s.station }}
    </button>
  </div>
  <button
    type="button"
    class="note-trigger"
    :disabled="!ready || busy || error === 'load'"
    aria-haspopup="dialog"
    @click="open"
  >
    <span
      >{{
        machine
          ? t("Заметки и настройки", "Notes & setup")
          : t("Заметка к упражнению", "Exercise note")
      }}
      <strong v-if="preview">{{ preview }}</strong><small v-if="saved.text">{{
        saved.text
      }}</small></span
    ><UiIcon name="right" />
  </button>
  <Teleport to="body">
    <dialog
      ref="sheet"
      class="drawer notes"
      :aria-label="title(id)"
      @cancel="busy && $event.preventDefault()"
    >
      <form @submit.prevent="commit">
        <h2>{{ title(id) }}</h2>
        <label
          >{{ t("Заметка к упражнению", "Exercise note") }}
          <textarea
            v-model="text"
            rows="3"
            maxlength="500"
            :placeholder="
              t('Подсказка для всех залов', 'A reminder for every gym')
            "
          />
        </label>
        <section v-if="machine">
          <b
            >{{ gym?.name ?? t("Без зала", "No gym") }} ·
            {{ station || t("Тренажёр", "Machine") }}</b
          >
          <template v-if="station">
            <div class="positions">
              <label
                >{{ t("Сиденье", "Seat")
                }}<input v-model="seat" maxlength="32" placeholder="6"
              /></label>
              <label
                >{{ t("Спинка", "Backrest")
                }}<input v-model="back" maxlength="32" placeholder="B2"
              /></label>
            </div>
            <label
              >{{ t("Другие настройки", "Other settings")
              }}<textarea
                v-model="details"
                rows="2"
                maxlength="250"
                :placeholder="
                  t('Рукоять, упор, высота блока', 'Handle, pad, pulley height')
                "
              />
            </label>
          </template>
          <small v-else>{{
            entry?.decision || entry?.sets.some((s) => s.done)
              ? t(
                  "В следующий раз укажите тренажёр до первого подхода.",
                  "Next time, label the machine before your first set.",
                )
              : t(
                  "Укажите тренажёр в тренировке, чтобы сохранить настройки.",
                  "Label the machine in your workout to save its settings.",
                )
          }}</small>
        </section>
        <small v-if="failed" role="alert">{{
          error === "conflict"
            ? t(
                "Профиль изменён. Скопируйте текст и откройте заметку заново.",
                "Profile changed. Copy your text and reopen the note.",
              )
            : t(
                "Не удалось сохранить. Попробуйте снова.",
                "Could not save. Try again.",
              )
        }}</small>
        <footer>
          <UiButton variant="ghost" :disabled="busy" @click="sheet?.close()">{{
            t("Отмена", "Cancel")
          }}</UiButton><UiButton type="submit" :busy>{{
            t("Сохранить", "Save")
          }}</UiButton>
        </footer>
      </form>
    </dialog>
  </Teleport>
</template>
<style scoped>
.note-trigger,
.stations {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  flex-wrap: wrap;
}
.stations button {
  min-width: 44px;
  min-height: 44px;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.stations [aria-pressed="true"] {
  box-shadow: var(--outline);
}
.note-trigger {
  width: 100%;
  background: transparent;
  border: 0;
  border-block: 1px solid var(--border);
  padding: 10px 0;
  color: var(--muted);
  text-align: left;
  cursor: pointer;
  font: var(--type-label);
}
.note-trigger span {
  flex: 1;
  min-width: 0;
}
.note-trigger strong,
.note-trigger small {
  display: block;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  color: var(--text);
  font: var(--type-body);
  margin-top: 4px;
  text-transform: none;
  letter-spacing: normal;
}
.notes {
  max-height: 92dvh;
  overflow: auto;
  overscroll-behavior: contain;
}
form,
section,
label {
  display: grid;
  gap: 10px;
  min-width: 0;
  overflow-wrap: anywhere;
}
form {
  padding: 22px 18px max(20px, env(safe-area-inset-bottom));
  gap: 18px;
}
h2 {
  margin: 0;
}
section {
  padding-top: 16px;
  border-top: 1px solid var(--border);
}
.positions,
footer {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
input,
textarea {
  width: 100%;
  min-width: 0;
  font: var(--type-body);
  font-size: 16px;
  min-height: 46px;
  resize: vertical;
  color: var(--text);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 12px;
}
</style>
