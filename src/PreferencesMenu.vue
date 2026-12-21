<script setup lang="ts">
import BackupSettings from "./BackupSettings.vue";
import OfflineSettings from "./OfflineSettings.vue";
import UiIcon from "./ui/UiIcon.vue";
import { ref } from "vue";
import { t, theme, themes, locale, locales } from "./preferences";
defineProps<{ backupDisabled?: boolean }>();
const busy = ref(false);
const visible = ref(false);
const production = import.meta.env.PROD;
const gallery = import.meta.env.DEV
  ? {
      href: "/design-system",
      label: () => t("Дизайн-система", "Design system"),
    }
  : null;
const dialog = ref<HTMLDialogElement>();
const labels = {
  system: ["Системная", "System"],
  light: ["Светлая", "Light"],
  dark: ["Тёмная", "Dark"],
} as const;
</script>
<template>
  <button
    class="open"
    type="button"
    :aria-label="t('Настройки', 'Settings')"
    :title="t('Настройки', 'Settings')"
    aria-haspopup="dialog"
    @click="
      visible = true;
      dialog?.showModal();
    "
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
      <circle cx="9" cy="7" r="3" />
      <circle cx="15" cy="17" r="3" />
    </svg>
  </button>
  <Teleport to="body">
    <dialog
      ref="dialog"
      aria-labelledby="settings-title"
      @click.self="!busy && dialog?.close()"
      @cancel="busy && $event.preventDefault()"
      @close="visible = false"
    >
      <div class="sheet">
        <div class="heading">
          <h2 id="settings-title">{{ t("Настройки", "Settings") }}</h2>
          <button
            class="close"
            :disabled="busy"
            type="button"
            :aria-label="t('Закрыть', 'Close')"
            @click="dialog?.close()"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M6 18 18 6" />
            </svg>
          </button>
        </div>
        <h3 id="theme-label">{{ t("Тема", "Theme") }}</h3>
        <div class="options" role="group" aria-labelledby="theme-label">
          <button
            type="button"
            :disabled="busy"
            v-for="mode in themes"
            :key="mode"
            :aria-pressed="theme === mode"
            @click="theme = mode"
          >
            <UiIcon :name="mode" />
            {{ t(labels[mode][0], labels[mode][1]) }}
          </button>
        </div>
        <h3 id="language-label">{{ t("Язык интерфейса", "Language") }}</h3>
        <div class="options" role="group" aria-labelledby="language-label">
          <button
            type="button"
            :disabled="busy"
            v-for="lang in locales"
            :key="lang"
            :lang="lang"
            :aria-pressed="locale === lang"
            @click="locale = lang"
          >
            {{ lang === "ru" ? "Русский" : "English" }}
          </button>
        </div>
        <a href="?timers">{{ t("Лаборатория таймеров", "Timer lab") }} ↗</a>
        <OfflineSettings v-if="production" />
        <BackupSettings
          v-if="visible && backupDisabled !== undefined"
          v-model:busy="busy"
          :disabled="backupDisabled"
        />
        <a v-if="gallery" href="/lab"
          >{{ t("Лаборатория ракурсов", "Camera lab") }} ↗</a
        ><a v-if="gallery" :href="gallery.href">{{ gallery.label() }} ↗</a>
      </div>
    </dialog>
  </Teleport>
</template>
<style scoped>
button {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  color: inherit;
  cursor: pointer;
  padding: 0;
  background: transparent;
  min-height: 44px;
  font: 600 14px Arial;
  border-radius: 16px;
}
svg {
  width: 21px;
  height: 21px;
  stroke: currentColor;
  stroke-width: 1.8;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.open,
.close {
  width: 44px;
  flex: none;
  background: var(--control);
  border-radius: 50%;
}
a {
  display: flex;
  align-items: center;
  margin-top: 12px;
  min-height: var(--touch);
  color: inherit;
  font: var(--type-label);
}
dialog {
  color: var(--text);
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 26px;
  padding: 0;
  width: min(370px, 94vw);
  max-width: 94vw;
  max-height: 90dvh;
  overscroll-behavior: contain;
  box-shadow: 0 20px 70px #081c1638;
}
dialog::backdrop {
  background: rgb(7 20 16 / 48%);
}
.sheet {
  padding: clamp(14px, 5vw, 24px);
}
.heading,
.options {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
h2 {
  font: bold 24px Arial;
  letter-spacing: -0.8px;
  margin: 0;
}
h3 {
  font: 600 14px Arial;
  margin: 20px 0 10px;
  color: var(--muted);
}
.options {
  padding: 4px;
  border-radius: 20px;
  background: var(--control);
}
.options button {
  flex: 1;
  flex-direction: column;
  gap: 7px;
  padding: 10px 0;
  font-size: clamp(12px, 3.6vw, 14px);
}
.options [aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
@media (hover: hover) {
  button:hover:not([aria-pressed="true"]) {
    background: var(--border);
  }
}
</style>
