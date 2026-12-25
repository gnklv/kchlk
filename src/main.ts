import { startOffline } from "./platform/offline";
import { createApp } from "vue";

import "./theme.css";
import { installPreferences } from "./preferences";

async function mount() {
  const disposePreferences = installPreferences();
  if (import.meta.hot) import.meta.hot.dispose(disposePreferences);
  if (import.meta.env.PROD) void startOffline();

  const { default: Root } =
    import.meta.env.DEV && /^\/design-system\/?$/.test(location.pathname)
      ? await import("./design-system/DesignSystem.vue")
      : import.meta.env.DEV && /^\/lab\/?$/.test(location.pathname)
        ? await import("./lab/CameraLab.vue")
        : await import("./App.vue");
  const app = createApp(Root);
  app.config.throwUnhandledErrorInProduction = true;
  app.mount("#app");
  app.config.throwUnhandledErrorInProduction = false;
  window.dispatchEvent(new Event("kchlk:ready"));
}

void mount().catch((error) => {
  console.error("KCHLK startup failed", error);
  window.dispatchEvent(new Event("kchlk:failed"));
});
