import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const vitestExecArgv = process.allowedNodeEnvironmentFlags?.has("--no-experimental-webstorage")
  ? ["--no-experimental-webstorage"]
  : [];

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) return "vendor";
          if (id.includes("/src/cases/") || id.includes("/src/i18n/cases.vi")) {
            return "cases";
          }
          if (id.includes("/src/i18n/questions")) return "questions-vi";
          if (id.includes("/src/questions.ts")) return "questions-en";
          return undefined;
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    globals: true,
    execArgv: vitestExecArgv,
  },
});
