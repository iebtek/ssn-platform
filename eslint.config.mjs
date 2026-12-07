import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...next,
  ...nextTypeScript,
  { settings: { next: { rootDir: "apps/web/" } } },
  globalIgnores(["**/.next/**", "**/out/**", "**/next-env.d.ts", "**/test-results/**", "apps/web/public/aset-pdf/**"]),
]);
