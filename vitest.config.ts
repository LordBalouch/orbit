import { defineConfig } from "vitest/config";

/* Unit tests next to the code they test: src/**\/*.test.ts for the pages, pipeline/**\/*.test.ts
   for the data job. */
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "pipeline/**/*.test.ts"],
    globals: true,
    environment: "node",
  },
});
