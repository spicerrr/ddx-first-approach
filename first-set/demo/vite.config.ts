import { defineConfig } from "vitest/config";

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/ddx-first-approach/" : "/",
  server: { fs: { allow: [".."] } },
  build: { rollupOptions: { input: ["index.html", "game/index.html"] } },
  test: { include: ["test-*.mjs"] },
}));
