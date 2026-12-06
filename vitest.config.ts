/**
 * @file vitest.config.ts
 * @desc Vitest config: three projects over the tests/ tree (unit mirrors src/, worker, scripts),
 *       the @/ path alias, v8 coverage over src/. Run under the Bun runtime (`bun --bun vitest`):
 *       the worker tests need HTMLRewriter, which Node lacks.
 * @author David @dvhsh (https://dvh.sh)
 * @created Sun Dec 6, 2026
 * @modified Sun Dec 6, 2026
 */

import path from "node:path";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;

export default defineConfig({
  resolve: { alias: { "@": path.resolve(root, "src") } },
  test: {
    environment: "node",
    coverage: { provider: "v8", include: ["src/**"], reporter: ["text", "html"] },
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      { extends: true, test: { name: "worker", include: ["tests/worker/**/*.test.ts"] } },
      { extends: true, test: { name: "scripts", include: ["tests/scripts/**/*.test.ts"] } },
    ],
  },
});
