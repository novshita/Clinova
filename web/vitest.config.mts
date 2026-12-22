import { defineConfig } from "vitest/config";

// unit tests only; browser tests live in e2e/ and run with `npm run test:e2e`
export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
