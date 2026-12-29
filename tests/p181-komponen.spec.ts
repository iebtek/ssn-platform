import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";

const pkg = (folder: string) => createRequire(join(process.cwd(), folder, "package.json"));
const viteDariVitest = createRequire(pkg("packages/domain").resolve("vitest/package.json")).resolve("vite");
const folderQA = process.env.P181_QA_DIR;

let alamat: string;
let tutup: () => Promise<void>;

test.beforeAll(async () => {
  const { build } = await import(pathToFileURL(viteDariVitest).href);
  const paketWeb = pkg("apps/web");
  const hasil = await build({
    configFile: false,
    logLevel: "error",
    publicDir: false,
    oxc: { jsx: { runtime: "automatic" } },
    resolve: {
      alias: Object.fromEntries(
        ["react", "react-dom", "lucide-react"].map((p) => [
          p,
          paketWeb.resolve(p + "/package.json").replace(/\/package\.json$/, ""),
        ]),
      ),
    },
    build: {
      write: false,
      rollupOptions: {
        input: join(process.cwd(), "tests/p181-komponen-fixture.tsx"),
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
      res.end('<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Uji komponen P181</title><body data-template="b" class="bg-background text-foreground"><div id="root"></div><script type="module" src="/uji.js"></script></body></html>');
    } else {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((lanjut, gagal) => {
    server.once("error", gagal);
    server.listen(0, "127.0.0.1", lanjut);
  });
  const port = server.address();
  if (!port || typeof port === "string") throw new Error("Alamat peraga P181 tidak tersedia.");
  alamat = "http://127.0.0.1:" + port.port;
  tutup = () => new Promise<void>((lanjut, gagal) => server.close((error) => (error ? gagal(error) : lanjut())));
});

test.afterAll(async () => {
  await tutup?.();
});

async function muatPeraga(page: import("@playwright/test").Page) {
  const halaman = await page.request.get("/gaya/b/stok/");
  const css = await page.evaluate((html) => {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return [...doc.querySelectorAll('link[rel="stylesheet"]')].map((el) => el.getAttribute("href")!);
  }, await halaman.text());
  await page.goto(alamat + "/uji");
  await expect(page.getByRole("heading", { name: "Uji Komponen P181" })).toBeVisible();
  for (const href of css) await page.addStyleTag({ url: new URL(href, halaman.url()).href });
}

async function simpanBukti(page: import("@playwright/test").Page, nama: string) {
  if (!folderQA || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folderQA, { recursive: true });
  const lebar = page.viewportSize()!.width;
  await page.screenshot({ path: folderQA + "/" + nama + "-" + lebar + ".png", animations: "disabled" });
}

test("P181 PopupPilihBarang sinkron saat buka, Batal tak menyimpan, dan slot kategori+pagination muat di viewport", async ({ page }) => {
  await muatPeraga(page);

  await page.getByRole("button", { name: "Setel terpilih B2", exact: true }).click();
  await expect(page.getByTestId("terpilih")).toHaveText("b2");
  await page.getByRole("button", { name: "Buka popup", exact: true }).click();

  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  await expect(dialog).toBeVisible();
  const cari = dialog.getByLabel("Cari atur barang");
  await expect(cari).toHaveValue("");
  await expect(dialog.getByRole("checkbox", { name: "Pilih Barang 2", exact: true })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: "Pilih Barang 1", exact: true })).not.toBeChecked();
  await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();

  await expect(dialog.getByRole("group", { name: "Saringan kategori" })).toBeVisible();
  await expect(dialog.getByRole("navigation", { name: "Pagination popup" })).toBeVisible();
  const vp = page.viewportSize()!;
  const dialogBox = (await dialog.boundingBox())!;
  const tabelWrapBox = (await dialog.locator("[data-slot=table-container]").boundingBox())!;
  expect(dialogBox.height).toBeLessThanOrEqual(vp.height);
  expect(dialogBox.width).toBeLessThanOrEqual(vp.width);
  expect(tabelWrapBox.height).toBeGreaterThanOrEqual(80);
  expect(tabelWrapBox.y + tabelWrapBox.height).toBeLessThanOrEqual(dialogBox.y + dialogBox.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await simpanBukti(page, "popup-pilih-barang");

  await dialog.getByRole("checkbox", { name: "Pilih Barang 1", exact: true }).click();
  await expect(dialog.getByRole("button", { name: "Terapkan (2)", exact: true })).toBeVisible();
  await expect(page.getByTestId("terpilih")).toHaveText("b2");
  await cari.fill("Barang 1");
  await dialog.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId("terpilih")).toHaveText("b2");

  await page.getByRole("button", { name: "Buka popup", exact: true }).click();
  await expect(cari).toHaveValue("");
  await expect(dialog.getByRole("checkbox", { name: "Pilih Barang 1", exact: true })).not.toBeChecked();
  await expect(dialog.getByRole("button", { name: "Terapkan (1)", exact: true })).toBeVisible();

  await dialog.getByRole("checkbox", { name: "Pilih Barang 1", exact: true }).click();
  await dialog.getByRole("button", { name: "Terapkan (2)", exact: true }).click();
  await expect(page.getByTestId("terpilih")).toHaveText("b2,b1");
});

test("P181 popup berhalaman mencari semua baris dan mempertahankan pilihan", async ({ page }) => {
  await muatPeraga(page);
  await page.getByRole("button", { name: "Buka popup berhalaman" }).click();
  const dialog = page.getByRole("dialog", { name: "Atur Barang" });
  const galat = dialog.getByRole("alert");
  await expect(galat).toContainText("Katalog gagal dimuat");
  await galat.getByRole("button", { name: "Coba lagi" }).click();
  await expect(galat).toHaveCount(0);
  await expect(dialog.getByText("Bahan uji", { exact: true })).toBeVisible();
  const kepala = dialog.getByRole("columnheader", { name: "Kategori", includeHidden: true });
  if (page.viewportSize()!.width < 640) await expect(kepala).toBeHidden();
  else await expect(kepala).toBeVisible();

  const halaman = dialog.getByRole("navigation", { name: "Pagination tabel" });
  await expect(halaman).toContainText("1 dari 2");
  await halaman.getByRole("button", { name: "Halaman berikutnya" }).click();
  await expect(dialog.getByText("Bahan uji (lanjutan)", { exact: true })).toBeVisible();
  await dialog.getByRole("checkbox", { name: "Pilih Barang 18", exact: true }).check();
  await expect(dialog.getByText("2 dipilih", { exact: true })).toBeVisible();

  const cari = dialog.getByLabel("Cari atur barang");
  await cari.fill("SKU-001");
  await expect(dialog.getByRole("checkbox", { name: "Pilih Barang 1", exact: true })).toBeChecked();
  await cari.fill("kosong");
  await dialog.getByRole("button", { name: "Hapus pencarian kosong" }).click();
  await expect(halaman).toContainText("1 dari 2");
  await cari.fill("  barang   18 ");
  await expect(dialog.getByRole("checkbox")).toHaveCount(1);
  await cari.fill("SKU-018");
  await expect(dialog.getByRole("checkbox", { name: "Pilih Barang 18", exact: true })).toBeChecked();
  await dialog.getByRole("button", { name: "Terapkan (2)", exact: true }).click();
  await expect(page.getByTestId("terpilih")).toHaveText("b1,b18");
});

test("P181 Pilihan cari membedakan label duplikat, menolak UUID, dan mempertahankan hidden name", async ({ page }) => {
  await muatPeraga(page);

  const hidden = page.locator('input[type="hidden"][name="pemasok"]');
  await expect(hidden).toHaveValue("33333333-cccc-4333-8333-333333333333");

  const pemicu = page.getByRole("button", { name: "Pemasok", exact: true });
  await pemicu.click();
  const kotakCari = page.getByRole("combobox", { name: "Cari Pemasok" });
  await expect(kotakCari).toBeVisible();
  await simpanBukti(page, "pilihan-cari");

  await kotakCari.fill("11111111");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(page.getByText("Tidak ada hasil", { exact: true })).toBeVisible();

  await kotakCari.fill("Saus");
  const opsiSaus = page.getByRole("option", { name: "Saus Pedas", exact: true });
  await expect(opsiSaus).toHaveCount(2);
  await opsiSaus.nth(1).click();
  await expect(hidden).toHaveValue("22222222-bbbb-4222-8222-222222222222");
  await expect(page.getByTestId("pilihan-nilai")).toHaveText("22222222-bbbb-4222-8222-222222222222");

  await pemicu.click();
  await page.getByRole("combobox", { name: "Cari Pemasok" }).fill("Saus");
  await page.getByRole("option", { name: "Saus Pedas", exact: true }).nth(0).click();
  await expect(hidden).toHaveValue("11111111-aaaa-4111-8111-111111111111");
  await expect(page.getByTestId("pilihan-nilai")).toHaveText("11111111-aaaa-4111-8111-111111111111");
});
