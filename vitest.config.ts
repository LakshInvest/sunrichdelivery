import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { realpathSync } from "node:fs";

export default defineConfig({
  plugins: [react()],
  // Dependencies may be symlinked outside the checkout in the sandbox.
  server: { fs: { allow: [path.resolve(__dirname), realpathSync(path.resolve(__dirname, "node_modules"))] } },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
