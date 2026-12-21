import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { writeOfflineWorker } from "./build/offline.mjs";
export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/kchlk/" : "/",
  plugins: [
    vue(),
    {
      name: "kchlk-offline",
      apply: "build",
      async writeBundle(options, bundle) {
        if (options.dir) await writeOfflineWorker(options.dir, bundle);
      },
    },
  ],
}));
