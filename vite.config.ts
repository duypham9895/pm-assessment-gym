import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

const vitestExecArgv = process.allowedNodeEnvironmentFlags?.has("--no-experimental-webstorage")
  ? ["--no-experimental-webstorage"]
  : [];

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    globals: true,
    execArgv: vitestExecArgv,
  },
});
