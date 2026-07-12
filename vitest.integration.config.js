import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Gerçek Claude API'sine çağrı yapan yavaş/pahalı testler için ayrı config.
// `npm run test:integration` bunu kullanır; varsayılan `npm test` (vitest.config.js) kullanmaz.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/tabloSecim.integration.test.js", "tests/parcaDurumu.integration.test.js"],
    testTimeout: 30000,
  },
});
