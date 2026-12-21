<script setup lang="ts">
import { computed } from "vue";
import { t } from "./preferences";
import { offline, install } from "./platform/offline";
import UiIcon from "./ui/UiIcon.vue";
const { status, waiting, installed, prompt } = offline;
const label = computed(
  () =>
    ({
      preparing: t("Сохраняем упражнения…", "Saving exercises…"),
      ready: t("Готово к работе офлайн", "Ready offline"),
      failed: t(
        "Кеш неполный. Откройте приложение с интернетом ещё раз.",
        "Cache incomplete. Reopen while online.",
      ),
      unsupported: t(
        "Офлайн-режим недоступен в этом браузере.",
        "Offline mode unavailable in this browser.",
      ),
    })[status.value],
);
</script>
<template>
  <section>
    <strong role="status"
      ><UiIcon :name="status === 'ready' ? 'check' : 'reset'" />{{
        label
      }}</strong
    >
    <small v-if="waiting">{{
      t(
        "Обновление готово. Закройте все вкладки и окна KCHLK, затем откройте приложение снова.",
        "Update ready. Close all KCHLK windows and tabs, then reopen the app.",
      )
    }}</small>
    <button
      v-if="prompt && !installed"
      type="button"
      class="pill acid"
      @click="install"
    >
      {{ t("Установить KCHLK", "Install KCHLK") }}
    </button>
    <details v-else-if="!installed">
      <summary>{{ t("Как установить KCHLK", "How to install KCHLK") }}</summary>
      <small>{{
        t(
          "На iPhone откройте «Поделиться» в Safari и выберите «На экран Домой». Если доступно, включите открытие как веб-приложения. На Android найдите пункт установки в меню браузера.",
          "On iPhone, use Share in Safari and choose Add to Home Screen. Enable Open as Web App if available. On Android, look for Install in your browser menu.",
        )
      }}</small>
    </details>
  </section>
</template>
<style scoped>
section {
  margin-top: 20px;
  border-top: 1px solid var(--border);
  padding-top: 14px;
  display: grid;
  gap: 6px;
}
strong {
  display: flex;
  font: var(--type-label);
  align-items: center;
  gap: 7px;
}
svg {
  flex: none;
  color: var(--indicator);
}
button,
summary {
  min-height: 44px;
  cursor: pointer;
  font: var(--type-label);
}
summary {
  padding: 12px 0;
}
</style>
