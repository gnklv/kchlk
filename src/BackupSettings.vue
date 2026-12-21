<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from "vue";
import { t, locale } from "./preferences";
import {
  readBackup,
  restoreBackup,
  parseBackup,
  InvalidBackup,
  BackupConflict,
  type Backup,
} from "./platform/storage/backup";
import UiButton from "./ui/UiButton.vue";
const props = defineProps<{ disabled: boolean }>();
const busy = defineModel<boolean>("busy", { required: true });
const input = ref<HTMLInputElement>();
const comparison = ref<HTMLElement>();
const preview = shallowRef<{ incoming: Backup; current: Backup }>();
const error = ref<"file" | "conflict" | "storage">();
const message = computed(() => ({
  file: t(
    "Нужна полная копия KCHLK версии 1. Файл повреждён или имеет другой формат.",
    "Choose a full KCHLK v1 backup. This file is invalid or unsupported.",
  ),
  conflict: t(
    "Данные изменились. Выберите файл заново для сравнения.",
    "Your data changed. Select the file again to compare.",
  ),
  storage: t(
    "Не удалось прочитать или записать данные. Проверьте доступ к хранилищу и свободное место.",
    "Could not read or write data. Check storage access and free space.",
  ),
}));
async function run(task: () => Promise<void>) {
  if (busy.value || props.disabled) return;
  busy.value = true;
  error.value = undefined;
  try {
    await task();
  } catch (e) {
    error.value =
      e instanceof InvalidBackup
        ? "file"
        : e instanceof BackupConflict
          ? "conflict"
          : "storage";
    preview.value = undefined;
  } finally {
    busy.value = false;
  }
}
function download() {
  void run(async () => {
    const copy = await readBackup();
    const link = document.createElement("a");
    link.download =
      "kchlk-" +
      new Date(copy.createdAt).toISOString().slice(0, 19).replaceAll(":", "-") +
      ".json";
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(copy)], { type: "application/json" }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
}
function select() {
  const file = input.value?.files?.[0];
  if (!file) return;
  input.value!.value = "";
  void run(async () => {
    const incoming = parseBackup(await file.text());
    preview.value = { incoming, current: await readBackup() };
    await nextTick();
    comparison.value?.focus({ preventScroll: true });
    comparison.value?.scrollIntoView({ block: "nearest" });
  });
}
function restore() {
  const snapshot = preview.value;
  if (!snapshot) return;
  void run(async () => {
    await restoreBackup(snapshot.incoming, snapshot.current);
    location.reload();
  });
}
const rows = computed(() => {
  if (!preview.value) return [];
  const { current, incoming } = preview.value;
  const metrics = [
    [t("Тренировки", "Workouts"), (b: Backup) => b.journal.sessions.length],
    [
      t("Версии программ", "Program versions"),
      (b: Backup) => b.journal.programs?.versions.length ?? 0,
    ],
    [
      t("Подходы в черновике", "Draft sets"),
      (b: Backup) => b.journal.draft.reduce((n, e) => n + e.sets.length, 0),
    ],
    [t("Замеры веса", "Weight logs"), (b: Backup) => b.profile.weights.length],
    [t("Избранное", "Favorites"), (b: Backup) => b.journal.favorites.length],
  ] as const;
  return metrics.map(([name, count]) => ({
    name,
    before: count(current),
    after: count(incoming),
  }));
});
</script>
<template>
  <section :aria-busy="busy">
    <strong>{{ t("Резервная копия", "Backup") }}</strong>
    <small>{{
      t(
        "Профиль, программы, история, черновик и настройки. Файл JSON не зашифрован.",
        "Profile, programs, history, draft and settings. The JSON file is unencrypted.",
      )
    }}</small>
    <div class="actions">
      <UiButton :disabled="busy || disabled" @click="download">{{
        t("Скачать", "Download")
      }}</UiButton>
      <UiButton
        variant="secondary"
        :disabled="busy || disabled"
        @click="input?.click()"
        >{{ t("Из файла", "From file") }}</UiButton
      >
    </div>
    <input
      hidden
      type="file"
      ref="input"
      accept=".json,application/json"
      @change="select"
    />
    <small v-if="disabled">{{
      t(
        "Дождитесь сохранения данных. Для копирования нужен доступ к хранилищу.",
        "Wait for changes to save. Backups require storage access.",
      )
    }}</small>
    <small role="alert" v-if="error">{{ message[error] }}</small>
    <div
      class="preview"
      v-if="preview"
      aria-live="polite"
      tabindex="-1"
      ref="comparison"
    >
      <strong>{{
        new Date(preview.incoming.createdAt).toLocaleString(locale)
      }}</strong>
      <table>
        <thead>
          <tr>
            <th>{{ t("Данные", "Data") }}</th>
            <th>{{ t("Сейчас", "Now") }}</th>
            <th>{{ t("Файл", "File") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.name">
            <td>{{ row.name }}</td>
            <td>{{ row.before }}</td>
            <td>{{ row.after }}</td>
          </tr>
        </tbody>
      </table>
      <small>{{
        t(
          "Файл заменит данные KCHLK в этом браузере, включая незавершённую тренировку. Сначала можно скачать текущую копию.",
          "This replaces all local KCHLK data including the active workout. You can download your current backup first.",
        )
      }}</small>
      <UiButton :disabled="disabled || busy" @click="restore">{{
        t("Заменить данные", "Replace data")
      }}</UiButton>
      <UiButton variant="ghost" :disabled="busy" @click="preview = undefined">{{
        t("Отмена", "Cancel")
      }}</UiButton>
    </div>
  </section>
</template>
<style scoped>
section,
.preview {
  display: grid;
  gap: 10px;
}
section {
  margin-top: 12px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  font: var(--type-label);
}
.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.actions button {
  padding-inline: 8px;
  min-width: 0;
  font-size: 14px;
}
.preview {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 12px;
}
table {
  border-collapse: collapse;
  text-align: right;
  font-size: 13px;
}
th,
td {
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}
th:first-child,
td:first-child {
  text-align: left;
}
[role="alert"] {
  color: var(--error);
}
</style>
