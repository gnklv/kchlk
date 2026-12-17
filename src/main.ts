import { createApp } from "vue";

async function mount() {
  if (import.meta.env.DEV && /^\/lab\/?$/.test(location.pathname)) {
    const { default: Lab } = await import("./lab/CameraLab.vue");
    createApp(Lab).mount("#app");
  } else {
    const { default: App } = await import("./App.vue");
    createApp(App).mount("#app");
  }
}
void mount();
