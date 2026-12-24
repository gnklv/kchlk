<script setup lang="ts">
import { t } from "../preferences";
import ExerciseNotes from "../profile/ExerciseNotes.vue";
import type { TrainingPreferences } from "../profile/profile";
import type { Entry, Journal } from "./log";
import { needsStation } from "./results";
import { clock, plannedRest, type LiveCommand } from "./live";
import SetGroups from "./SetGroups.vue";
import type { GroupCommand } from "./setGroups";
import WarmupPicker from "./WarmupPicker.vue";
import { warmupKind, type WarmupRow } from "./warmup";
defineProps<{
  entry: Entry;
  journal: Journal;
  disabled: boolean;
  gym?: TrainingPreferences["gym"];
  pending?: string;
  replacement: boolean;
}>();
const emit = defineEmits<{
  station: [value: string];
  control: [command: LiveCommand];
  group: [command: GroupCommand];
  warmup: [rows: WarmupRow[], weight?: number];
}>();
</script>
<template>
  <component :is="journal.live ? 'details' : 'div'" class="setup">
    <summary v-if="journal.live">
      {{
        needsStation(entry.id)
          ? t("Тренажёр и настройки", "Machine and setup")
          : warmupKind(entry.id)
            ? t("Разминка и настройки", "Warm-up and setup")
            : t("Заметки и настройки", "Notes and setup")
      }}<span v-if="entry.station"> · {{ entry.station }}</span>
    </summary>
    <div class="stack">
      <label class="station" v-if="needsStation(entry.id)"
        >{{ t("Тренажёр · для сравнения", "Machine · for comparison") }}
        <input
          :value="entry.station"
          maxlength="48"
          :placeholder="t('Например, блок № 3', 'e.g. cable #3')"
          :disabled="!!entry.decision || entry.sets.some((s) => s.done)"
          @input="$emit('station', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <ExerciseNotes
        :id="entry.id"
        :entry
        @station="$emit('station', $event)"
      />
      <details
        v-if="
          journal.live &&
          plannedRest(journal, pending ?? entry.sets[0]!.setId) === undefined
        "
        class="preset"
      >
        <summary>
          {{ t("Отдых между подходами", "Rest between sets") }} ·
          {{
            journal.live.freeRest
              ? clock(journal.live.freeRest)
              : t("Выкл.", "Off")
          }}
        </summary>
        <div class="wrap">
          <button
            class="pill"
            v-for="seconds in [0, 30, 60, 90, 120, 180]"
            :key="seconds"
            :aria-pressed="journal.live.freeRest === seconds"
            @click="emit('control', { kind: 'freeRest', seconds })"
          >
            {{ seconds ? clock(seconds) : t("Выкл.", "Off") }}
          </button>
        </div>
      </details>
      <SetGroups
        :entry
        :draft="journal.draft"
        :disabled
        @change="emit('group', $event)"
      />
      <WarmupPicker
        :replacement
        :gym
        v-if="warmupKind(entry.id)"
        :entry
        :disabled
        @add="(rows, weight) => emit('warmup', rows, weight)"
      /></div
  ></component>
</template>
<style scoped>
.setup {
  min-width: 0;
  overflow-wrap: anywhere;
}
summary {
  font: var(--type-label);
  cursor: pointer;
  padding: 12px 0;
  min-height: 44px;
}
.setup > summary {
  color: var(--muted);
}
.station {
  display: grid;
  gap: 7px;
  min-width: 0;
  color: var(--muted);
  font-size: 13px;
}
input {
  min-width: 0;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--muted);
  border-radius: var(--radius);
  font: 16px var(--font-body);
  min-height: 44px;
  padding: 8px;
}
.preset button {
  min-height: 44px;
}
</style>
