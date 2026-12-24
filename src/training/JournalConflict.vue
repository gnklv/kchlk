<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { t } from "../preferences";
import UiButton from "../ui/UiButton.vue";

const props = defineProps<{ reload: () => Promise<boolean> }>();
defineEmits<{ download: [] }>();
const dialog = ref<HTMLDialogElement>();
const busy = ref(false);
const failed = ref(false);

function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}
onMounted(() => {
  dialog.value?.showModal();
  window.addEventListener("beforeunload", warnBeforeUnload);
});
onUnmounted(() => window.removeEventListener("beforeunload", warnBeforeUnload));

async function discard() {
  if (
    busy.value ||
    !confirm(
      t(
        "Отменить несохранённые изменения этой вкладки и загрузить сохранённую версию?",
        "Discard unsaved edits in this tab and load the saved version?",
      ),
    )
  )
    return;
  busy.value = true;
  failed.value = false;
  failed.value = !(await props.reload());
  busy.value = false;
}
</script>
<template>
  <dialog
    ref="dialog"
    class="drawer"
    role="alertdialog"
    aria-labelledby="conflict-title"
    aria-describedby="conflict-info"
    @cancel.prevent
  >
    <div class="stack">
      <h2 id="conflict-title" tabindex="-1" autofocus>
        {{
          t("Журнал изменён в другой вкладке", "Journal changed in another tab")
        }}
      </h2>
      <p id="conflict-info">
        {{
          t(
            "Ввод остановлен. Если загрузить сохранённую версию, несохранённые изменения этой вкладки исчезнут.",
            "Editing is paused. Loading the saved version will discard unsaved edits in this tab.",
          )
        }}
      </p>
      <small>{{
        t(
          "Скачай журнал перед заменой. В настройках его можно импортировать вместо текущего журнала.",
          "Download the journal before replacing it. You can import it in Settings to replace the current journal.",
        )
      }}</small>
      <UiButton variant="secondary" @click="$emit('download')">{{
        t("Скачать копию", "Download copy")
      }}</UiButton>
      <UiButton :busy :disabled="busy" @click="discard">{{
        t("Загрузить сохранённую версию", "Load saved version")
      }}</UiButton>
      <p v-if="failed" role="alert">
        {{
          t(
            "Не удалось прочитать журнал. Ввод этой вкладки сохранён в памяти. Попробуй ещё раз.",
            "Could not read the journal. Your edits are still in this tab. Try again.",
          )
        }}
      </p>
    </div>
  </dialog>
</template>
<style scoped>
.stack {
  padding: 22px var(--gutter) calc(22px + env(safe-area-inset-bottom));
  overflow-wrap: anywhere;
}
[role="alert"] {
  color: var(--error);
}
</style>
