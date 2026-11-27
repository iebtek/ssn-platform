import { createRequire } from "node:module";
import { createServer } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pkg = (folder: string) => createRequire(join(process.cwd(), folder, "package.json"));
const viteDariVitest = createRequire(pkg("packages/domain").resolve("vitest/package.json")).resolve("vite");

let alamat: string;
let tutup: () => Promise<void>;
test.beforeAll(async () => {
  // Bundel sebelum navigasi supaya browser tidak terkena reload saat optimizer menemukan dependensi.
  const { build } = await import(pathToFileURL(viteDariVitest).href);
  const paketWeb = pkg("apps/web");
  const hasil = await build({
    configFile: false,
    logLevel: "error",
    publicDir: false,
    oxc: { jsx: { runtime: "automatic" } },
    resolve: {
      alias: Object.fromEntries(["react", "react-dom", "lucide-react"].map((p) => [
        p, paketWeb.resolve(p + "/package.json").replace(/\/package\.json$/, ""),
      ])),
    },
    build: {
      write: false,
      rollupOptions: {
        input: join(process.cwd(), "tests/bersama-tanggal-fixture.tsx"),
        output: { inlineDynamicImports: true },
      },
    },
  });
  const modul = hasil.output.find((bagian: { type: string }) => bagian.type === "chunk").code;
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/uji.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(modul);
    } else if (url.pathname === "/uji") {
      res.setHeader("Content-Type", "text/html");
      res.end(`<!doctype html><html lang="id" class="${url.searchParams.has("gelap") ? "dark" : ""}">
        <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Uji komponen CK</title><body data-template="b" class="bg-background text-foreground">
        <div id="root"></div><script type="module" src="/uji.js"></script></body></html>`);
    } else {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((lanjut, gagal) => {
    server.once("error", gagal);
    server.listen(0, "127.0.0.1", lanjut);
  });
  const port = server.address();
  if (!port || typeof port === "string") throw new Error("Alamat peraga tidak tersedia.");
  alamat = "http://127.0.0.1:" + port.port;
  tutup = () => new Promise<void>((lanjut, gagal) => server.close((error) => error ? gagal(error) : lanjut()));
});
test.afterAll(async () => { await tutup?.(); });

for (const mode of ["terang", "gelap"]) {
  test("Komponen bersama · rentang tanggal, baca saja dan kelompok aksi · " + mode, async ({ page }) => {
    const hp = page.viewportSize()!.width === 360;
    const halaman = await page.request.get("/gaya/b/stok/");
    const css = await page.evaluate((html) => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      return [...doc.querySelectorAll('link[rel="stylesheet"]')].map((el) => el.getAttribute("href")!);
    }, await halaman.text());
    await page.clock.setFixedTime(new Date("2026-11-26T18:00:00Z"));
    await page.goto(alamat + "/uji?semua&" + mode);
    await expect(page.getByRole("heading", { name: "Komponen Central Kitchen" })).toBeVisible();
    for (const href of css) await page.addStyleTag({ url: new URL(href, halaman.url()).href });

    await expect(page.getByLabel("Catatan")).toBeDisabled();
    await page.getByRole("button", { name: "Aksi Bahan uji", exact: true }).click();
    await page.getByRole("menuitem", { name: "Lihat" }).click();
    await expect(page.getByRole("status")).toHaveText("Lihat");
    await page.getByRole("button", { name: "Aksi Bahan lengkap" }).click();
    await expect(page.getByRole("menuitem")).toHaveCount(3);
    await page.keyboard.press("Escape");

    const trigger = page.getByRole("button", { name: /^Filter Tanggal/ });
    await trigger.click();
    const popup = page.getByRole("dialog", { name: "Pilih rentang tanggal" });
    await expect(popup).toBeVisible();
    const cepat = popup.getByRole("group", { name: "Rentang cepat" });
    await expect(cepat).toHaveCSS("flex-direction", hp ? "row" : "column");
    await expect(popup.getByRole("region")).toHaveCount(hp ? 1 : 2);
    await popup.getByRole("button", { name: "Hari Ini", exact: true }).click();
    await expect(popup.getByRole("status")).toHaveText("27 November 2026");
    await popup.getByRole("button", { name: "Bulan Ini", exact: true }).click();
    await expect(popup.getByRole("button", { name: "Bulan Ini", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(popup.getByRole("status")).toHaveText("01 November 2026 - 30 November 2026");
    await popup.getByRole("button", { name: "Bulan sebelumnya", exact: true }).click();
    await expect(popup.getByRole("region", { name: "Oktober 2026" })).toBeVisible();
    await popup.getByRole("button", { name: "Bulan berikutnya", exact: true }).click();
    const november = popup.getByRole("region", { name: "November 2026" });
    await november.getByRole("button", { name: "10 November 2026", exact: true }).click();
    await november.getByRole("button", { name: "5 November 2026", exact: true }).click();
    await expect(popup.getByRole("status")).toHaveText("05 November 2026 - 10 November 2026");
    await expect(november.getByRole("button", { name: "5 November 2026", exact: true })).toHaveClass(/\bbg-primary\b/);
    await expect(november.getByRole("button", { name: "6 November 2026", exact: true }).locator("..")).toHaveClass(/bg-primary\/15/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
    if (process.env.P3_SCREENSHOTS && process.env.P3B_SCREENSHOTS !== "revisi" && test.info().project.name.startsWith("chromium")) {
      await page.screenshot({
        path: "docs/modul/produksi-ck/qa-screenshot/p3/" + test.info().project.name + "-rentang-" + mode + ".png",
      });
    }
    await popup.getByRole("button", { name: "Terapkan", exact: true }).click();
    await expect(trigger).toHaveText(hp ? "5–10 Nov 2026" : "5 Nov 2026 – 10 Nov 2026");
    await trigger.click();
    await popup.getByRole("button", { name: "Kemarin", exact: true }).click();
    await popup.getByRole("button", { name: "Batal", exact: true }).click();
    await expect(trigger).toHaveText(hp ? "5–10 Nov 2026" : "5 Nov 2026 – 10 Nov 2026");
    await trigger.click();
    await popup.getByRole("button", { name: "Hapus filter", exact: true }).click();
    await expect(trigger).toHaveText("Tanggal");

    await page.goto(alamat + "/uji?" + mode);
    await expect(page.getByRole("heading", { name: "Komponen Central Kitchen" })).toBeVisible();
    for (const href of css) await page.addStyleTag({ url: new URL(href, halaman.url()).href });
    await trigger.click();
    await expect(popup.getByRole("button", { name: "Hapus filter", exact: true })).toHaveCount(0);
  });
}
