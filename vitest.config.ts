import { defineConfig } from "vitest/config";

/* Unit tests next to the code they test: src/**\/*.test.ts for the pages, pipeline/**\/*.test.ts
   for the data job. */
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "pipeline/**/*.test.ts"],
    globals: true,
    environment: "node",
    // The data job's tests build whole grids (the weather, the sea); on CI's machines they take
    // a few seconds, more than the default five.
    testTimeout: 30_000,
  },
});
