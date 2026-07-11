import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    // Entegrasyon testi (gerçek Claude API çağrısı) yavaş/pahalı — ayrı `npm run test:integration`
    // scripti ile (vitest.integration.config.js) çalışır, varsayılan `npm test`'e dahil değil.
    exclude: ["**/node_modules/**", "**/dist/**", "**/*.integration.test.js"],
  },
});
