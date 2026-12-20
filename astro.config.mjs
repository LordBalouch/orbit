// @ts-check
import { defineConfig } from "astro/config";

/* Static pages for GitHub Pages (https://lordbalouch.github.io/orbit/). Every page is a file at
   the top (solar-system.html, not solar-system/index.html), so the relative paths to data/ and
   img/ are the same on every page.

   The oldest browser we build for is Chrome 90 (the user's): no :has(), no CSS nesting, no
   Array.prototype.at. Vite lowers the JS, and Lightning CSS lowers the CSS, to that. */
const CHROME_90 = 90 << 16;

export default defineConfig({
  site: "https://lordbalouch.github.io",
  base: "/orbit",
  trailingSlash: "ignore",
  build: { format: "file", assets: "assets" },
  vite: {
    build: { target: "chrome90" },
    css: {
      transformer: "lightningcss",
      lightningcss: { targets: { chrome: CHROME_90 } },
    },
    worker: { format: "es" },
  },
});
