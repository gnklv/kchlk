import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { writeOfflineWorker } from "./build/offline.mjs";
export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/kchlk/" : "/",
  // Keep the static exercise directory separately cacheable from the UI.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "exercise-data",
              test: /\/exercises\/library\/(?:[^/]+\/manifest|manifest|expansion|benchDefaults)\.ts$/,
            },
          ],
        },
      },
    },
  },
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
