import { defineConfig } from "eslint/config";
import next from "./next.js";

// Shared React packages are only consumed by the Next app, so they use the
// same rules, minus the one that expects a pages/ or app/ directory.
export default defineConfig([
  ...next,
  {
    rules: {
      "@next/next/no-html-link-for-pages": "off",
    },
  },
]);
