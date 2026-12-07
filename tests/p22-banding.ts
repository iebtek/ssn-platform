import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, type Page, type TestInfo } from "@playwright/test";

export async function bandingP22(page: Page, info: TestInfo, id: string, gelap = false) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!process.env.P22_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p22";
  const alamat = pathToFileURL(resolve("docs/modul/hrd/referensi-mockup/mockup-onboarding-komunikasi.html"));
  alamat.searchParams.set("b", id);
  if (gelap) alamat.searchParams.set("gelap", "");
  await mkdir(folder, { recursive: true });
  const aplikasi = await page.screenshot({ animations: "disabled" });
  const pembanding = await page.context().newPage();
  try {
    await pembanding.setViewportSize({ width: 1800, height: 1000 });
    await pembanding.goto(alamat.href);
    const bingkai = lebar === 360 ? ".pasang .hp" : ".pasang .desk";
    const mockup = await pembanding.locator("#" + id).locator(bingkai).screenshot({ animations: "disabled", style: ".navmod { visibility: hidden; }" });
    await pembanding.setContent(`<style>body{margin:0;background:#eee;font:16px system-ui}main{display:flex;align-items:start;gap:12px;width:max-content;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${mockup.toString("base64")}"></section>
      <section><h2>Aplikasi lokal</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section>
    </main>`);
    await pembanding.locator("main").screenshot({ path: `${folder}/banding-${id}-${lebar}${gelap ? "-gelap" : ""}.png` });
  } finally { await pembanding.close(); }
}
