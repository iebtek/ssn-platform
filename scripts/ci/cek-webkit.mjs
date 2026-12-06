import assert from "node:assert/strict";
import { webkit } from "@playwright/test";

console.log(`Menjalankan WebKit dari ${webkit.executablePath()}`);
const browser = await webkit.launch({ timeout: 15_000 });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 900 }, isMobile: true, hasTouch: true });
  await page.goto("data:text/html,<title>WebKit siap</title>", { timeout: 10_000 });
  assert.equal(await page.title(), "WebKit siap");
  console.log(`WebKit ${browser.version()} berhasil membuka halaman uji.`);
} finally {
  await browser.close();
}
