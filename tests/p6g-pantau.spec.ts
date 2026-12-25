import { expect, test, type Page, type Route } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";

const sasaran = /^https:\/\/[^/]+\.ingest\.sentry\.io\//;
const daftarStaging = ["https://stag.snara.id", "https://stag.sngroup.workers.dev"];
const aktif = process.env.P6G_UJI_AKTIF === "1";

async function sadap(page: Page) {
  const laporan: Record<string, unknown>[] = [];
  await page.route(sasaran, async (route) => {
    const bagian = route.request().postData()?.split("\n") ?? [];
    const indeks = bagian.findIndex((baris) => baris.includes('"type":"event"'));
    if (indeks >= 0 && bagian[indeks + 1]) laporan.push(JSON.parse(bagian[indeks + 1]));
    await route.fulfill({ status: 200, json: {}, headers: { "access-control-allow-origin": "*" } });
  });
  return laporan;
}

async function lempar(page: Page, pesan: string) {
  await page.evaluate((pesan) => {
    setTimeout(() => { throw new Error(pesan); }, 0);
  }, pesan);
}

test("P6g · DSN kosong tidak mengirim", async ({ page }) => {
  test.skip(aktif, "Jalankan terhadap build tanpa DSN.");
  const laporan = await sadap(page);
  let permintaan = 0;
  page.on("request", (r) => { if (sasaran.test(r.url())) permintaan++; });
  await page.goto("/gaya/");
  const galat = page.waitForEvent("pageerror", (e) => e.message === "Uji tanpa DSN");
  await lempar(page, "Uji tanpa DSN");
  await galat;
  // Beri waktu untuk pengiriman yang menunggu modul Sentry dimuat.
  await page.waitForTimeout(1000);
  expect(laporan).toHaveLength(0);
  expect(permintaan).toBe(0);
});

for (const staging of daftarStaging)
test(`P6g · galat browser dan CK disaring sebelum dikirim (${new URL(staging).hostname})`, async ({ page, context, baseURL }) => {
  test.skip(!aktif, "Jalankan terhadap build DSN palsu yang khusus untuk tes.");
  const laporan = await sadap(page);

  // Gunakan nama host Staging di browser dengan semua halaman dilayani server lokal.
  await page.route(staging + "/**", async (route) => {
    const path = new URL(route.request().url());
    const response = await route.fetch({ url: baseURL + path.pathname + path.search, maxRedirects: 0 });
    await route.fulfill({ response });
  });
  const cors = {
    "access-control-allow-origin": staging,
    "access-control-allow-private-network": "true",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  };
  await page.route(`http://127.0.0.1:${portJalur().api}/**`, async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: {
        ...cors,
        "access-control-allow-headers": route.request().headers()["access-control-request-headers"] ?? "",
      } });
      return;
    }
    const response = await route.fetch({ maxRedirects: 0 });
    await route.fulfill({ response, headers: { ...response.headers(), ...cors } });
  });
  const state = await context.storageState();
  const sesi = state.origins.find((o) => o.origin === baseURL)?.localStorage ?? [];
  expect(sesi.length).toBeGreaterThan(0);
  await page.addInitScript(({ nilai, origin }) => {
    if (location.origin === origin)
      for (const { name, value } of nilai) localStorage.setItem(name, value);
  }, { nilai: sesi, origin: staging });
  await page.goto(staging + "/central-kitchen/bahan-baku/");
  const buat = page.getByRole("button", { name: "Buat bahan baku" });
  await expect(buat).toBeVisible();

  const alamat = ["contoh", "example.test"].join("@");
  const nomor = ["+62", "812", "000", "000"].join(" ");
  await lempar(page, "Uji privasi " + alamat + " " + nomor);
  await expect.poll(() => laporan.length).toBe(1);
  expect(laporan[0]).toMatchObject({
    environment: "staging",
    release: "p6g-uji",
    tags: { peran: "manager", asal: "browser" },
    user: { id: expect.any(String) },
  });
  expect(Object.keys(laporan[0].user as object)).toEqual(["id"]);
  const kiriman = JSON.stringify(laporan[0]);
  expect(kiriman).toContain("Uji privasi [email] [nomor]");
  expect(kiriman).not.toContain(alamat);
  expect(kiriman).not.toContain(nomor);
  expect(laporan[0]).not.toHaveProperty("request");

  const rpc = /\/rest\/v1\/rpc\/ck_simpan_bahan(?:\?|$)/;
  const jawab = (route: Route, status: number, message: string) =>
    route.request().method() === "OPTIONS" ? route.fallback() : route.fulfill({ status, json: { message }, headers: cors });
  const validasi = (route: Route) => jawab(route, 400, "SKU_KEMBAR");
  await page.route(rpc, validasi);
  await buat.click();
  await page.getByLabel("Nama bahan", { exact: true }).fill("Bahan Uji C3");
  await page.getByLabel("SKU bahan", { exact: true }).fill("C3-P6G-UJI");
  const namaSatuan = page.getByLabel("Nama satuan", { exact: true });
  await namaSatuan.fill("g");
  const simpan = page.getByRole("button", { name: "Simpan", exact: true });
  await simpan.click();
  await expect(page.getByRole("alert").filter({ hasText: "SKU sudah dipakai" })).toBeVisible();
  expect(laporan).toHaveLength(1);

  await page.unroute(rpc, validasi);
  await page.route(rpc, (route) => jawab(route, 500, "Gangguan uji " + alamat));
  await simpan.click();
  await expect.poll(() => laporan.length).toBe(2);
  expect(laporan[1]).toMatchObject({ tags: { asal: "ck" } });
  expect(JSON.stringify(laporan[1])).toContain("ck_simpan_bahan");
  expect(JSON.stringify(laporan[1])).not.toContain("C3-P6G-UJI");
  expect(JSON.stringify(laporan[1])).not.toContain(alamat);
});
