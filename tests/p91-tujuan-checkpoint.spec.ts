import { buktiVisualP91 } from "./p91-bukti-visual";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("ketuk tujuan memilih outlet aktif, membuka rincian, dan menawarkan luar jadwal secara eksplisit", async ({ page }, info) => {
  const lokasi = [
    { id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 },
    { id: "02", nama: "Outlet Uji Dua", lintang: 0, bujur: 0, radius_meter: 100 },
    { id: "03", nama: "Outlet Uji Tambahan", lintang: 0, bujur: 0, radius_meter: 100 },
  ];
  const catatan = lokasi.slice(0, 2).map((l, i) => ({ id: "catatan-" + i, outlet_id: l.id, jenis: "Tiba",
    waktu: "2026-12-15T01:00:00.000Z", batas: i === 0 ? "09:30" : "12:30", status: "Tepat", status_waktu: "Tepat", urutan: i + 1 }));
  let lengkap = false;
  await page.route("**/rpc/hrd_checkpoint_hari", (rute) => rute.fulfill({ json: {
    sekarang: "2026-12-15T01:00:00.000Z", tanggal: "2026-12-15", boleh_catat: true,
    rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] }, lokasi, catatan: lengkap ? catatan : [],
  } }));
  await page.route("**/rpc/hrd_detail_checkpoint", (rute) => rute.fulfill({ json: {
    ...catatan[1], foto: "foto-uji", alasan_lokasi: "Izin GPS ditolak", keterangan: "Bukti sintetis",
  } }));
  await page.goto("/head-office/checkpoint/");
  const tabel = page.getByRole("table", { name: "Rute hari ini", exact: true });
  const nama = "02-Outlet Uji Dua";
  const tujuan = tabel.getByRole("button", { name: nama, exact: true });
  await tujuan.click({ timeout: 7000 });
  await expect(tujuan).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toContainText(nama);
  await expect(page.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
  lengkap = true;
  await page.reload();
  await expect(page.getByRole("heading", { name: "Semua outlet sudah dicatat" })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-semua-tercatat");
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toHaveCount(0);
  await tujuan.click();
  const rincian = page.getByRole("dialog", { name: nama, exact: true });
  await expect(rincian.getByText("Bukti sintetis")).toBeVisible();
  await expect(rincian.getByRole("button", { name: "Siapkan foto bukti" })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-rincian", rincian);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Catat di luar jadwal", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toContainText("03-Outlet Uji Tambahan");
  await page.getByRole("tab", { name: "Pantau" }).click();
  await tujuan.click();
  await expect(rincian).toBeVisible();
});

test("tujuan dalam antrean tetap tertunda dan hanya menampilkan bukti perangkat", async ({ page }, info) => {
  const akun = await storagePeran("owner");
  const sesi = JSON.parse(akun.origins[0].localStorage[0].value);
  const waktu = "2026-12-15T01:00:00.000Z";
  await page.route("**/rpc/hrd_checkpoint_hari", (rute) => rute.fulfill({ json: {
    sekarang: waktu, tanggal: "2026-12-15", boleh_catat: true,
    rute: { outlet: ["01"], tiba: ["09:30"] }, catatan: [],
    lokasi: [{ id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 }],
  } }));
  await page.addInitScript(() => Object.defineProperty(navigator, "onLine", { configurable: true, value: false }));
  const url = "/head-office/checkpoint/";
  await page.goto(url);
  await expect(page.getByRole("heading", { name: "Catat tiba" })).toBeVisible();
  await page.evaluate(({ akun, waktu }) => new Promise<void>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
    buka.onupgradeneeded = () => buka.result.createObjectStore("checkpoint", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
    buka.onerror = () => reject(buka.error);
    buka.onsuccess = () => {
      const db = buka.result;
      const simpan = db.transaction("checkpoint", "readwrite");
      simpan.objectStore("checkpoint").put({ akun, waktuHP: Date.parse(waktu), id: "antrean-uji", jenis: "Tiba",
        outlet_id: "01", offline: true, foto: new Uint8Array([255, 216, 255, 217]).buffer,
        alasan_lokasi: "", penyebab_telat: "", keterangan: "Bukti lokal", lintang: null, bujur: null, akurasi: null });
      simpan.oncomplete = () => { db.close(); resolve(); };
      simpan.onerror = () => { db.close(); reject(simpan.error); };
    };
  }), { akun: sesi.user.id, waktu });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Menunggu antrean" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Semua outlet sudah dicatat" })).toHaveCount(0);
  await page.getByRole("table", { name: "Rute hari ini" }).getByRole("button", { name: "01-Outlet Uji Satu" }).click();
  const detail = page.getByRole("dialog", { name: "01-Outlet Uji Satu" });
  await expect(detail.getByText("Dalam antrean", { exact: true })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-rincian-antrean", detail);
  await detail.getByRole("button", { name: "Siapkan foto bukti" }).click();
  await expect(detail.getByRole("link", { name: "Buka foto bukti" })).toHaveAttribute("href", /^blob:/);
});
