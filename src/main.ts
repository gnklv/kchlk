import { startOffline } from "./platform/offline";
import { createApp } from "vue";

import "./theme.css";
import { installPreferences } from "./preferences";

const disposePreferences = installPreferences();
if (import.meta.hot) import.meta.hot.dispose(disposePreferences);

async function mount() {
  if (new URLSearchParams(location.search).has("timers")) {
    const { default: TimerLab } = await import("./lab/timers/TimerLab.vue");
    createApp(TimerLab).mount("#app");
  } else if (
    import.meta.env.DEV &&
    /^\/design-system\/?$/.test(location.pathname)
  ) {
    const { default: DesignSystem } =
      await import("./design-system/DesignSystem.vue");
    createApp(DesignSystem).mount("#app");
  } else if (import.meta.env.DEV && /^\/lab\/?$/.test(location.pathname)) {
    const { default: Lab } = await import("./lab/CameraLab.vue");
    createApp(Lab).mount("#app");
  } else {
    const { default: App } = await import("./App.vue");
    createApp(App).mount("#app");
  }
}
if (import.meta.env.PROD) void startOffline();
void mount();
