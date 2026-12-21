<script setup lang="ts">
import { ref } from "vue";
import { t } from "../preferences";
import type { ExerciseId } from "../exercises/library";
import UiIcon from "../ui/UiIcon.vue";
import UiSegments from "../ui/UiSegments.vue";
import { title, weightLabel } from "./catalog";
import type { variantsFor } from "./variants";

defineProps<{
  id: ExerciseId;
  group: NonNullable<ReturnType<typeof variantsFor>>;
  favorites: readonly ExerciseId[];
}>();
const emit = defineEmits<{ pick: [id: ExerciseId] }>();
const sheet = ref<HTMLDialogElement>();
function select(id: ExerciseId) {
  sheet.value?.close();
  emit("pick", id);
}
</script>
<template>
  <div v-if="group.controls" class="axes">
    <UiSegments
      v-for="axis in group.controls"
      :key="axis.name[1]"
      :label="t(...axis.name)"
      :model-value="axis.selected"
      :options="
        axis.options.map(({ label }, value) => ({ label: t(...label), value }))
      "
      @update:model-value="select(axis.options[$event]!.id)"
    />
  </div>
  <template v-else>
    <button
      type="button"
      class="plain open"
      aria-haspopup="dialog"
      @click="sheet?.showModal()"
    >
      {{ t("Варианты", "Variants") }} · {{ group.ids.length
      }}<UiIcon name="right" />
    </button>
    <dialog
      class="drawer"
      ref="sheet"
      aria-labelledby="variant-heading"
      @click.self="sheet?.close()"
    >
      <div class="choices">
        <div class="row">
          <h3 id="variant-heading">
            {{ t("Варианты упражнения", "Exercise variants") }}
          </h3>
          <button
            class="plain"
            :aria-label="t('Закрыть', 'Close')"
            @click="sheet?.close()"
          >
            <UiIcon name="close" />
          </button>
        </div>
        <button
          v-for="choice in group.ids"
          :key="choice"
          class="plain option"
          :aria-pressed="choice === id"
          @click="select(choice)"
        >
          <span
            >{{ title(choice) }}<small>{{ weightLabel(choice) }}</small></span
          >
          <UiIcon v-if="favorites.includes(choice)" name="star" filled />
          <UiIcon :name="choice === id ? 'check' : 'right'" />
        </button>
      </div>
    </dialog>
  </template>
</template>
<style scoped>
.axes {
  display: grid;
  gap: 4px;
  margin-bottom: 10px;
}
.open {
  margin-left: auto;
  color: var(--indicator);
}
.choices {
  padding: 16px var(--pad) calc(16px + env(safe-area-inset-bottom));
}
.choices .row {
  justify-content: space-between;
}
.option {
  width: 100%;
  border-top: 1px solid var(--border);
  min-height: 72px;
  white-space: normal;
  text-align: left;
  gap: 8px;
}
.option span {
  flex: 1;
}
.option small {
  display: block;
  margin-top: 4px;
}
.option[aria-pressed="true"] {
  background: var(--selected);
}
</style>
