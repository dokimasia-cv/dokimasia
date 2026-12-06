/**
 * @file vitest.config.ts
 * @desc Vitest config: node environment, the @/ path alias, v8 coverage over src/.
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
    include: ["src/**/*.test.ts", "worker/**/*.test.ts", "scripts/**/*.test.ts"],
    coverage: { provider: "v8", include: ["src/**"], reporter: ["text", "html"] },
  },
});
