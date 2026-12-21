<script setup lang="ts">
import { computed } from "vue";
import type { Session } from "../../training/log";
import type { ProgramState } from "../domain/programState";
import { recoveryNotice } from "../domain/autoSchedule";
import { t } from "../../preferences";
import { formatPlanDate } from "./formatPlanDate";
import { muscleLabel } from "./recoveryText";
import UiIcon from "../../ui/UiIcon.vue";
const props = defineProps<{
  state: ProgramState;
  sessions: Session[];
  today: string;
  id: string;
  disabled: boolean;
  calendar?: boolean;
  dated: boolean;
}>();
const emit = defineEmits<{ open: []; move: [date: string] }>();
const notice = computed(() =>
  recoveryNotice(props.state, props.sessions, props.today, props.id),
);
</script>
<template>
  <div v-if="notice" class="notice" aria-live="polite">
    <b
      >{{
        t(
          "По журналу автоплан предлагает паузу до ",
          "Based on logged work, consider waiting until ",
        )
      }}{{ formatPlanDate(notice.earliest) }}</b
    >
    <small>{{ notice.muscles.map(muscleLabel).join(" · ") }}</small>
    <button v-if="!calendar" class="plain" :disabled @click="emit('open')">
      {{ t("Проверить даты", "Review dates") }}<UiIcon name="right" />
    </button>
    <button
      v-else-if="notice.suggested"
      class="plain"
      :disabled
      @click="emit('move', notice.suggested)"
    >
      <UiIcon name="calendar" />{{
        dated ? t("Перенести на", "Move to") : t("Назначить на", "Schedule for")
      }}
      {{
        formatPlanDate(notice.suggested, {
          weekday: "short",
          day: "numeric",
          month: "long",
        })
      }}
    </button>
    <template v-else
      ><small>{{
        t(
          "До следующего занятия нет подходящей даты.",
          "No suitable date before the next workout.",
        )
      }}</small>
      <button class="plain" :disabled @click="emit('open')">
        {{ t("Открыть автоплан", "Open auto schedule")
        }}<UiIcon name="right" /></button
    ></template>
  </div>
</template>
<style scoped>
.notice {
  padding: 12px 14px;
  margin-bottom: 12px;
  border-radius: var(--radius);
  font: var(--type-label);
  background: var(--surface);
  border: 1px solid var(--border);
}
small {
  display: block;
  margin-top: 4px;
}
.notice button {
  margin: 4px 0 -5px;
  gap: 6px;
  text-align: left;
}
</style>
