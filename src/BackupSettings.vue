<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, onMounted } from "vue";
import { t, locale } from "./preferences";
import { InvalidBackup, BackupConflict } from "./platform/storage/backup";
import {
  readBackup,
  restoreBackup,
  previewImport,
  availableUndo,
  undoRestore,
  RecoveryNeedsBackup,
  type Preview,
} from "./platform/storage/recovery";
import type { Journal } from "./training/log";
import UiButton from "./ui/UiButton.vue";
const props = defineProps<{ disabled: boolean; recovery?: boolean }>();
const busy = defineModel<boolean>("busy", { required: true });
const input = ref<HTMLInputElement>();
const comparison = ref<HTMLElement>();
const preview = shallowRef<Preview>();
const undo = ref<Awaited<ReturnType<typeof availableUndo>>>();
onMounted(async () => {
  if (!props.disabled && !props.recovery)
    undo.value = await availableUndo().catch(() => undefined);
});
const error = ref<"file" | "conflict" | "storage" | "full">();
const message = computed(() => ({
  full: t(
    "Для аварийного восстановления нужна полная копия с профилем.",
    "Emergency recovery requires a full backup including the profile.",
  ),
  file: t(
    "Не удалось проверить файл. Выбери журнал KCHLK или полную копию версии 1.",
    "Invalid file. Choose a KCHLK journal or a full version 1 backup.",
  ),
  conflict: t(
    "Данные изменились. Выбери файл заново для сравнения.",
    "Your data changed. Select the file again to compare.",
  ),
  storage: t(
    "Не удалось прочитать или записать данные. Проверь доступ к хранилищу и свободное место.",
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
      e instanceof RecoveryNeedsBackup
        ? "full"
        : e instanceof InvalidBackup
          ? "file"
          : e instanceof BackupConflict
            ? "conflict"
            : "storage";
    preview.value = undefined;
    if (e instanceof BackupConflict) undo.value = undefined;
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
    preview.value = await previewImport(await file.text(), !!props.recovery);
    await nextTick();
    comparison.value?.focus({ preventScroll: true });
    comparison.value?.scrollIntoView({ block: "nearest" });
  });
}
function restore() {
  const snapshot = preview.value;
  if (!snapshot) return;
  if (
    !snapshot.current &&
    !confirm(
      t(
        "Восстановить полную копию поверх повреждённых данных? После восстановления проверь журнал до первой правки.",
        "Restore this full backup over damaged data? Check your journal before editing.",
      ),
    )
  )
    return;
  void run(async () => {
    await restoreBackup(snapshot);
    location.reload();
  });
}
function rollback() {
  const point = undo.value;
  if (
    !point ||
    !confirm(
      point.damaged
        ? t(
            "Вернуть повреждённые данные? Приложение может снова не открыться. Сохрани исходный файл копии.",
            "Restore damaged data? The app may fail to open again. Keep the backup file.",
          )
        : t(
            "Отменить последний импорт и вернуть предыдущие данные?",
            "Undo the last import and restore previous data?",
          ),
    )
  )
    return;
  void run(async () => {
    await undoRestore(point.id);
    location.reload();
  });
}
const rows = computed(() => {
  if (!preview.value) return [];
  const { current, file } = preview.value;
  const incoming = file.kind === "full" ? file.backup.journal : file.journal;
  const metrics: [string, (journal: Journal) => number][] = [
    [t("Тренировки", "Workouts"), (j) => j.sessions.length],
    [
      t("Версии программ", "Program versions"),
      (j) => j.programs?.versions.length ?? 0,
    ],
    [
      t("Подходы в черновике", "Draft sets"),
      (j) => j.draft.reduce((n, e) => n + e.sets.length, 0),
    ],
    [t("Избранное", "Favorites"), (j) => j.favorites.length],
  ];
  const rows = metrics.map(([name, count]) => ({
    name,
    before: current ? count(current.journal) : undefined,
    after: count(incoming),
  }));
  if (file.kind === "full")
    rows.push({
      name: t("Замеры веса", "Weight logs"),
      before: current?.profile.weights.length,
      after: file.backup.profile.weights.length,
    });
  return rows;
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
    <small v-if="recovery">{{
      t(
        "Если журнал или профиль повреждён, выбери полную копию. Если хранилище недоступно, сначала восстанови доступ к нему.",
        "Choose a full backup for damaged data. If storage is unavailable, restore access first.",
      )
    }}</small>
    <small v-else>{{
      t(
        "Из файла можно восстановить полную копию или только журнал.",
        "Import a full backup or just the journal.",
      )
    }}</small>
    <div class="actions">
      <UiButton
        v-if="!recovery"
        :disabled="busy || disabled"
        @click="download"
        >{{ t("Скачать", "Download") }}</UiButton
      >
      <UiButton
        variant="secondary"
        :disabled="busy || disabled"
        @click="input?.click()"
        >{{ t("Из файла", "From file") }}</UiButton
      >
    </div>
    <UiButton
      v-if="undo && !preview && !recovery"
      variant="ghost"
      :disabled="disabled || busy"
      @click="rollback"
      >{{ t("Отменить последний импорт", "Undo last import") }}</UiButton
    >
    <input
      hidden
      type="file"
      ref="input"
      accept=".json,application/json"
      @change="select"
    />
    <small v-if="disabled">{{
      t(
        "Дождись сохранения данных. Для импорта нужен доступ к хранилищу.",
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
      <strong v-if="preview.file.kind === 'full'"
        >{{ t("Полная копия", "Full backup") }} ·
        {{
          new Date(preview.file.backup.createdAt).toLocaleString(locale)
        }}</strong
      >
      <strong v-else>{{ t("Только журнал", "Journal only") }}</strong>
      <small v-if="!preview.current" role="alert">{{
        t(
          "Текущие данные не прошли проверку. Сравнение недоступно.",
          "Current data failed validation. Comparison unavailable.",
        )
      }}</small>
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
            <td>{{ row.before ?? "—" }}</td>
            <td>{{ row.after }}</td>
          </tr>
        </tbody>
      </table>
      <small v-if="preview.file.kind === 'journal'">{{
        t(
          "История, программы, черновик, избранное и вид каталога будут заменены. Профиль, язык и тема сохранятся.",
          "Replaces history, programs, draft, favorites and catalog layout. Keeps profile, language and theme.",
        )
      }}</small>
      <small v-else-if="preview.current">{{
        t(
          "Файл заменит данные KCHLK в этом браузере, включая незавершённую тренировку. Сначала можно скачать текущую копию.",
          "This replaces all local KCHLK data including the active workout. You can download your current backup first.",
        )
      }}</small>
      <small>{{
        t(
          "Импорт можно отменить в настройках до первой правки данных или следующего импорта.",
          "Undo in Settings before editing data or importing again.",
        )
      }}</small>
      <UiButton :disabled="disabled || busy" @click="restore">{{
        !preview.current
          ? t("Восстановить из копии", "Recover from backup")
          : preview.file.kind === "journal"
            ? t("Заменить журнал", "Replace journal")
            : t("Заменить данные", "Replace data")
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
.actions button:only-child {
  grid-column: 1/-1;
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
