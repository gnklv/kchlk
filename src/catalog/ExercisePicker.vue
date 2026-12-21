<script setup lang="ts">
import { computed, ref } from "vue";
import type { ExerciseId } from "../exercises/library";
import { emptyFilters, search, subtitle, title } from "./catalog";
import { t } from "../preferences";
import UiIcon from "../ui/UiIcon.vue";

const props = defineProps<{
  options: readonly ExerciseId[];
  value?: ExerciseId | "";
  label: string;
  disabled?: boolean;
  variant?: "compact" | "heading";
}>();
const emit = defineEmits<{ pick: [id: ExerciseId] }>();
const dialog = ref<HTMLDialogElement>();
const list = ref<HTMLElement>();
const query = ref("");
const open = ref(false);
const results = computed(() => {
  if (!query.value.trim()) return props.options;
  const matches = new Set(
    search({ ...emptyFilters(), query: query.value }, []),
  );
  return props.options.filter((id) => matches.has(id));
});
function show() {
  query.value = "";
  open.value = true;
  dialog.value?.showModal();
  dialog.value?.querySelector("input")?.focus();
}
function pick(id: ExerciseId) {
  dialog.value?.close();
  if (id !== props.value) emit("pick", id);
}
function move(event: KeyboardEvent, offset: number) {
  const rows = Array.from(list.value?.querySelectorAll("button") ?? []);
  const index = rows.indexOf(event.target as HTMLButtonElement);
  if (index === 0 && offset < 0) dialog.value?.querySelector("input")?.focus();
  else rows[index + offset]?.focus();
}
</script>
<template>
  <button
    type="button"
    class="picker"
    :class="variant"
    :disabled
    aria-haspopup="dialog"
    :aria-label="value ? label + ' · ' + title(value) : label"
    @click="show"
  >
    <span>{{ value ? title(value) : label }}</span><UiIcon name="right" />
  </button>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="drawer choices"
      :aria-label="label"
      @close="open = false"
      @keydown.down.prevent="move($event, 1)"
      @keydown.up.prevent="move($event, -1)"
    >
      <header>
        <h2>{{ label }}</h2>
        <button
          type="button"
          class="round"
          :aria-label="t('Закрыть', 'Close')"
          @click="dialog?.close()"
        >
          <UiIcon name="close" />
        </button>
      </header>
      <label v-if="options.length > 6"
        ><UiIcon name="find" /><input
          type="search"
          v-model="query"
          :placeholder="
            t('Упражнение, мышца, инвентарь', 'Exercise, muscle, equipment')
          "
          :aria-label="t('Поиск', 'Search')"
          @input="list?.scrollTo(0, 0)"
          @keydown.enter.prevent="results[0] && pick(results[0])"
      /></label>
      <div ref="list" class="results">
        <template v-if="open">
          <button
            v-for="id in results"
            :key="id"
            type="button"
            :aria-current="id === value"
            :data-choice="id"
            @click="pick(id)"
          >
            <span
              >{{ title(id) }}<small>{{ subtitle(id) }}</small></span
            >
            <UiIcon v-if="id === value" name="check" />
          </button>
          <p v-if="!results.length" role="status">
            {{ t("Ничего не найдено", "No matches") }}
          </p>
        </template>
      </div>
    </dialog>
  </Teleport>
</template>
<style scoped>
.picker,
header,
label,
.results button {
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
}
.picker {
  min-width: 0;
  flex: 1;
  justify-content: space-between;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  min-height: 48px;
  padding: 10px 12px;
  font: 600 16px var(--font-body);
  color: var(--text);
}
.picker svg {
  flex: none;
  transform: rotate(90deg);
  width: 18px;
}
.compact {
  width: fit-content;
  background: var(--panel);
  font-size: 14px;
  min-height: 44px;
}
.heading {
  font: inherit;
  text-transform: inherit;
  padding: 0;
  border: none;
  background: transparent;
}
.choices[open] {
  display: flex;
  flex-direction: column;
  max-height: 85dvh;
  padding: 16px 18px calc(12px + env(safe-area-inset-bottom));
  gap: 12px;
  overflow: hidden;
}
header {
  justify-content: space-between;
}
h2 {
  font-size: 25px;
  margin: 0;
}
label {
  background: var(--panel);
  padding: 0 12px;
  border-radius: var(--radius);
  color: var(--muted);
}
label:focus-within {
  box-shadow: inset 0 0 0 2px var(--focus);
}
input {
  min-width: 0;
  flex: 1;
  font: 16px var(--font-body);
  color: var(--text);
  background: transparent;
  outline: none;
  border: 0;
  height: 48px;
}
.results {
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding: 5px;
}
.results button {
  padding: 12px;
  width: 100%;
  justify-content: space-between;
  font: 600 16px var(--font-body);
  color: var(--text);
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--border);
  outline-offset: -3px;
}
.results button:hover,
.results button:focus-visible {
  background: var(--panel);
}
.results button[aria-current="true"] {
  background: var(--selected);
  border-radius: var(--radius);
  border-color: transparent;
}
.results svg {
  flex: none;
  background: var(--accent);
  color: var(--on-accent);
  border-radius: 50%;
  box-shadow: var(--outline);
  padding: 3px;
}
small {
  display: block;
  margin-top: 4px;
  color: var(--muted);
  font: var(--type-label);
}
</style>
