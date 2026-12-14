import { appendFile, mkdir } from "node:fs/promises";
import type { Locator, Page, TestInfo } from "@playwright/test";

export async function buktiVisualP91(page: Page, info: TestInfo, nama: string, target: Page | Locator = page) {
  const folder = process.env.P91_VISUAL;
  if (!folder || !info.project.name.startsWith("chromium")) return;
  await mkdir(folder, { recursive: true });
  const lebar = page.viewportSize()!.width;
  const tanpaTransisi = await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  const asal = await page.evaluate(() => document.documentElement.classList.contains("dark"));
  try {
    for (const gelap of [false, true]) {
      const tema = gelap ? "gelap" : "terang";
      await page.evaluate((aktif) => {
        document.documentElement.classList.toggle("dark", aktif);
        return new Promise<void>((selesai) => requestAnimationFrame(() => requestAnimationFrame(() => selesai())));
      }, gelap);
      const warna = await page.evaluate(() => {
        const jangkau = "main h1, main h2, main a, main button[data-aksi], main [data-slot=card], main span.rounded-full:has(svg), [role=dialog] h2, [role=dialog] a, [role=dialog] button[data-aksi]";
        const unik = new Map<string, string[]>();
        for (const el of document.querySelectorAll(jangkau)) {
          if (!el.getClientRects().length) continue;
          const css = getComputedStyle(el);
          if (css.visibility !== "visible") continue;
          const label = (el.getAttribute("aria-label") || el.textContent || "").replaceAll(/\s+/g, " ").trim();
          if (!label) continue;
          const ikon = el.querySelector("svg")?.getAttribute("class")?.split(" ").find((kelas) => kelas.startsWith("lucide-")) ?? "";
          const tag = el.getAttribute("data-slot") === "card" ? "kartu" : el.tagName.toLowerCase();
          const nama = tag === "kartu" ? (el.querySelector("h2,h3")?.textContent ?? "Kartu") : label.slice(0, 45);
          unik.set([tag, nama, ikon].join("|"), [tag, nama, ikon, css.color, css.backgroundColor, css.borderColor]);
        }
        return [...unik.values()];
      });
      await appendFile(folder + "/warna-v3.jsonl", JSON.stringify({ layar: nama, lebar, tema, warna }) + "\n");
      await target.screenshot({ path: folder + "/" + nama + "-" + lebar + "-" + tema + ".png", animations: "disabled",
        style: "[data-sonner-toaster] { visibility:hidden }" });
    }
  } finally {
    await page.evaluate((aktif) => document.documentElement.classList.toggle("dark", aktif), asal);
    await tanpaTransisi.evaluate((el) => el.remove());
  }
}
