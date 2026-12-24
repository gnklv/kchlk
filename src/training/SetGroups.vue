<script setup lang="ts">
import { computed, ref } from "vue";
import { t } from "../preferences";
import { title } from "../catalog/catalog";
import { dropTargets, partners, peer, type GroupCommand } from "./setGroups";
import type { Entry } from "./log";
const props = defineProps<{
  entry: Entry;
  draft: Entry[];
  disabled: boolean;
}>();
const emit = defineEmits<{ change: [command: GroupCommand] }>();
const menu = ref<HTMLDetailsElement>();
const candidates = computed(() => partners(props.draft, props.entry));
const targets = computed(() => dropTargets(props.entry));
const pending = computed(() =>
  props.entry.sets.flatMap((s) => {
    const other = peer(props.draft, s);
    return other && (!s.done || !other.set.done) ? [other.entry] : [];
  }),
);
const partner = computed(() => pending.value[0]);
function choose(command: GroupCommand) {
  if (menu.value) menu.value.open = false;
  emit("change", command);
}
function rounds(other: Entry) {
  return Math.min(
    ...[props.entry, other].map((e) => e.sets.filter((s) => !s.done).length),
  );
}
</script>
<template>
  <div class="linked" v-if="partner">
    <strong>{{ t("Суперсет", "Superset") }} · {{ title(partner.id) }}</strong>
    <small
      >{{ t("Осталось пар", "Pairs left") }} · {{ pending.length }} ·
      {{ t("Отдых после пары", "Rest after each pair") }}</small
    >
    <small>{{
      t(
        "При разъединении введённые данные сохранятся.",
        "Unpairing keeps your entries.",
      )
    }}</small>
    <button
      type="button"
      class="plain"
      :disabled
      @click="choose({ kind: 'split' })"
    >
      {{ t("Разъединить оставшиеся", "Unpair remaining sets") }}
    </button>
  </div>
  <details
    v-else-if="candidates.length || targets.length"
    ref="menu"
    class="group-menu"
  >
    <summary>
      {{
        [
          candidates.length ? t("Суперсет", "Superset") : "",
          targets.length ? t("Дроп-сет", "Drop set") : "",
        ]
          .filter(Boolean)
          .join(" / ")
      }}
    </summary>
    <template v-if="candidates.length">
      <small>{{
        t(
          "Выберите второе упражнение. После первого подхода сразу откроется парный. Отдых начнётся после пары.",
          "Choose a partner exercise. Switch immediately to its paired set, then rest after the pair.",
        )
      }}</small>
      <button
        type="button"
        class="plain partner"
        v-for="e in candidates"
        :key="e.entryId"
        :disabled
        @click="choose({ kind: 'pair', partner: e.entryId })"
      >
        <span>{{ title(e.id) }}</span><small
          >{{ t("Пар", "Pairs") }} · {{ rounds(e) }}</small
        >
      </button>
    </template>
    <template v-if="targets.length">
      <small>{{
        t(
          "После какого подхода добавить снижение веса без отдыха?",
          "After which set should the load drop without rest?",
        )
      }}</small>
      <div class="wrap">
        <button
          type="button"
          class="pill"
          v-for="s in targets"
          :key="s.setId"
          :disabled
          @click="choose({ kind: 'drop', after: s.setId })"
        >
          {{ t("После №", "After #") }}{{ entry.sets.indexOf(s) + 1 }}
        </button>
      </div>
    </template>
  </details>
</template>
<style scoped>
summary {
  cursor: pointer;
  font: var(--type-label);
  padding: 12px 0;
}
.linked,
.group-menu[open] {
  padding: 10px 12px;
  background: var(--panel);
  border-radius: var(--radius);
}
.linked {
  border-inline-start: 4px solid var(--indicator);
}
small {
  display: block;
  margin: 6px 0 10px;
}
.partner {
  width: 100%;
  justify-content: space-between;
  text-align: left;
  border-bottom: 1px solid var(--border);
  margin-bottom: 8px;
}
.partner small {
  flex: none;
  margin: 0;
}
.linked button {
  min-height: var(--touch);
}
</style>
