import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const checkpoint = "/head-office/checkpoint/";
const laporan = "/head-office/laporan-checkpoint/";
const foto = { name: "bukti.png", mimeType: "image/png", buffer: Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };
const pesanDitolak = "Isi alasan lokasi saat GPS bermasalah atau di luar radius.";
const bukti = "**/storage/v1/object/hrd-logistik/**";

async function tangkapan(page: Page, layar: string) {
  if (process.env.P42_GAMBAR !== "1") return;
  const folder = "docs/modul/hrd/qa-screenshot/p42";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${layar}-${page.viewportSize()?.width}.png`, animations: "disabled" });
}

async function bukaCheckPoint(page: Page, jamServer: string, tanggal: string, bukaForm = true) {
  await page.route("**/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: {
    sekarang: jamServer, tanggal, boleh_catat: true,
    rute: { tiba: ["09:30"], outlet: ["01"] },
    lokasi: [{ id: "01", nama: "Outlet contoh", lintang: 0, bujur: 0, radius_meter: 150 }],
    catatan: [],
  } }));
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (sukses) => sukses({
      coords: { latitude: 0, longitude: 0, accuracy: 5, altitude: null, altitudeAccuracy: null, heading: null, speed: null },
      timestamp: Date.now(), toJSON: () => ({}),
    });
  });
  await page.goto(checkpoint);
  if (bukaForm) {
    await page.getByRole("list", { name: "Rute hari ini" })
      .getByRole("button", { name: "01-Outlet contoh", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Catat tiba", exact: true })).toBeVisible();
  }
}

for (const selisih of [4, 50]) {
  test(`P42 · CheckPoint online dikirim ulang dengan selisih ${selisih} menit`, async ({ browser }, info) => {
    const logistik = await sesiUji("qa-p42-logistik", "logistik", true);
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(logistik) });
    const jamServer = "2026-12-10T02:31:00.000Z";
    const jamHP = new Date(Date.parse(jamServer) - selisih * 60_000).toISOString();
    const tanggal = "2026-12-10";
    const status = selisih > 5 ? "Perlu dicek" : "Telat";
    try {
      await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      await page.clock.setFixedTime(new Date(jamHP));
      await page.route(bukti, (route) => route.fulfill({ json: {} }));
      // Skenario lokasi memakai penolakan dari pengaturan radius yang berbeda
      // dari data layar. Sesudah pengaturan dibetulkan, GPS yang sama diterima.
      await page.route("**/rpc/hrd_catat_checkpoint", (route) => route.fulfill({
        json: { penolakan: pesanDitolak },
      }), { times: 1 });
      await bukaCheckPoint(page, jamServer, tanggal);
      await page.getByLabel("Foto tiba", { exact: true }).setInputFiles(foto);
      await page.getByRole("combobox", { name: "Penyebab keterlambatan" }).click();
      await page.getByRole("option", { name: "Lalu lintas", exact: true }).click();
      const [penolakan] = await Promise.all([
        page.waitForResponse("**/rpc/hrd_catat_checkpoint"),
        page.getByRole("button", { name: "Catat tiba", exact: true }).click(),
      ]);
      expect(penolakan.ok()).toBe(true);
      expect(await penolakan.json()).toEqual({ penolakan: pesanDitolak });
      const awal = penolakan.request().postDataJSON().data;
      expect(awal).toMatchObject({ offline: false, jam_hp: jamHP, alasan_lokasi: "", rekam_penolakan: true });
      expect(awal).not.toHaveProperty("jam_hp_kirim_ulang");
      await expect(page.getByText(pesanDitolak, { exact: true })).toBeVisible();
      await page.reload();
      await expect(page.getByText(pesanDitolak, { exact: true })).toBeVisible();
      const antrean = page.getByRole("heading", { name: "Antrian data masuk ke sistem (Online) · 1", exact: true });
      await expect(antrean).toBeVisible();
      await expect(page.getByRole("heading", { name: /Antrean offline/ })).toHaveCount(0);
      if (selisih === 4) await tangkapan(page, "antrean-online");

      // Kontrak pengiriman diuji di sini. Penilaian waktu dengan RPC nyata diuji di pgTAP.
      await page.route("**/rpc/hrd_catat_checkpoint", (route) => route.fulfill({ json: { id: awal.id, status } }));
      // RPC menerima kedua jam. Hanya server menentukan mana yang dipakai.
      const jamUlang = new Date(Date.parse(jamHP) - 60_000);
      await page.clock.setFixedTime(jamUlang);
      await page.getByRole("button", { name: "Ubah keterangan", exact: true }).click();
      const edit = page.getByRole("dialog", { name: "Ubah keterangan CheckPoint", exact: true });
      await edit.getByLabel("Alasan lokasi", { exact: true }).fill("Lokasi sudah diperiksa.");
      const [kirim] = await Promise.all([
        page.waitForResponse("**/rpc/hrd_catat_checkpoint"),
        edit.getByRole("button", { name: "Simpan", exact: true }).click(),
      ]);
      const dikirim = kirim.request().postDataJSON().data;
      expect(dikirim).toMatchObject({
        id: awal.id, offline: false, jam_hp: jamHP, alasan_lokasi: "Lokasi sudah diperiksa.", rekam_penolakan: true,
        jam_hp_kirim_ulang: jamUlang.toISOString(),
      });
      expect(dikirim).not.toHaveProperty("jam_server");
      expect(dikirim).not.toHaveProperty("jam_percobaan_pertama");
      await expect(page.getByText("1 CheckPoint terkirim.", { exact: true })).toBeVisible();
      await expect(antrean).toHaveCount(0);

      const owner = await browser.newPage({ ...info.project.use, storageState: await storagePeran("owner") });
      try {
        await owner.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
        await owner.route("**/rpc/hrd_laporan_checkpoint", (route) => route.fulfill({ json: {
          bulan: "2026-12-01", bulan_ini: "2026-12-01", bulan_tersedia: ["2026-12-01"], boleh_sampling: true,
          baris: [{
            ...kirim.request().postDataJSON().data, tanggal, outlet: "Outlet contoh", status,
            status_waktu: selisih > 5 ? "Tepat" : "Telat",
            waktu: selisih > 5 ? jamHP : jamServer, jam_server: jamServer,
            batas: "09:30", selisih_jam_detik: selisih * 60, jarak_meter: 0,
          }],
        } }));
        await owner.goto(laporan);
        const tabel = owner.getByRole("table", { name: "Laporan CheckPoint", exact: true });
        await expect(tabel.getByRole("cell", { name: status, exact: true })).toBeVisible();
        await expect(tabel.getByText(/^Offline ·/)).toHaveCount(0);
        if (selisih === 4) await tangkapan(owner, "laporan-online");
        const filter = owner.getByRole("button", { name: /^Filter Offline/ });
        await filter.click();
        await owner.getByRole("option", { name: "Ya", exact: true }).click();
        await owner.keyboard.press("Escape");
        await expect(tabel.getByRole("cell", { name: status, exact: true })).toHaveCount(0);
      } finally { await owner.context().close(); }
    } finally { await page.context().close(); }
  });
}

for (const penanda of [undefined, false]) {
  test("P91 · antrean Berangkat lama " + (penanda === undefined ? "tanpa penanda" : "bekas kiriman online") +
    " tetap dikirim sebagai Offline", async ({ browser }, info) => {
    const logistik = await sesiUji("qa-p42-logistik", "logistik", true);
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(logistik) });
    const id = crypto.randomUUID();
    try {
      const jamServer = new Date().toISOString();
      await page.goto("/head-office/");
      await page.evaluate(({ id, akun, offline }) => new Promise<void>((resolve, reject) => {
        const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
        buka.onupgradeneeded = () => {
          buka.result.createObjectStore("checkpoint", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
        };
        buka.onsuccess = () => {
          const db = buka.result;
          const tx = db.transaction("checkpoint", "readwrite");
          tx.objectStore("checkpoint").put({
            id, akun, jenis: "Berangkat", outlet_id: "00", waktuHP: Date.now() - 60_000, offline,
            foto: new Uint8Array([255, 216, 255, 217]).buffer, lintang: 0, bujur: 0,
            akurasi: 5, alasan_lokasi: "", penyebab_telat: "", keterangan: "",
          });
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onabort = () => { db.close(); reject(tx.error); };
        };
        buka.onerror = () => reject(buka.error);
      }), { id, akun: logistik.user.id, offline: penanda });

      await page.route(bukti, (route) => route.fulfill({ json: {} }));
      await page.route("**/rpc/hrd_catat_checkpoint", (route) => route.fulfill({ json: { id, status: "Perlu dicek", offline: true } }));
      const [respons] = await Promise.all([
        page.waitForResponse("**/rpc/hrd_catat_checkpoint"),
        bukaCheckPoint(page, jamServer, jamServer.slice(0, 10), false),
      ]);
      const dikirim = respons.request().postDataJSON().data;
      expect(dikirim).toMatchObject({ id, jenis: "Berangkat", offline: true, jam_hp: expect.any(String) });
      expect(dikirim).not.toHaveProperty("rekam_penolakan");
      expect(dikirim).not.toHaveProperty("jam_hp_kirim_ulang");
      await expect(page.getByText("1 CheckPoint terkirim.", { exact: true })).toBeVisible();
    } finally { await page.context().close(); }
  });
}

test("P42 · koneksi putus saat menyimpan sebelum kiriman pertama", async ({ browser }, info) => {
  const logistik = await sesiUji("qa-p42-logistik", "logistik", true);
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(logistik) });
  const jamServer = "2026-12-10T02:20:00.000Z";
  try {
    await page.clock.setFixedTime(new Date(jamServer));
    await page.route(bukti, (route) => route.fulfill({ json: {} }));
    await page.route("**/rpc/hrd_catat_checkpoint", (route) => route.fulfill({ json: { status: "Perlu dicek" } }));
    await bukaCheckPoint(page, jamServer, "2026-12-10");
    await page.evaluate(() => {
      const simpan = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (nilai, ...args) {
        if (this.name === "checkpoint") {
          Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false });
          window.dispatchEvent(new Event("offline"));
        }
        return simpan.call(this, nilai, ...args);
      };
    });
    await page.getByLabel("Foto tiba", { exact: true }).setInputFiles(foto);
    await page.getByRole("button", { name: "Catat tiba", exact: true }).click();
    await expect(page.getByText("CheckPoint tersimpan di antrean perangkat.", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Antrean offline · 1", exact: true })).toBeVisible();

    const [respons] = await Promise.all([
      page.waitForResponse("**/rpc/hrd_catat_checkpoint"),
      page.evaluate(() => {
        Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });
        window.dispatchEvent(new Event("online"));
      }),
    ]);
    expect(respons.request().postDataJSON().data).toMatchObject({ offline: true, jam_hp: jamServer });
    await expect(page.getByText("1 CheckPoint terkirim.", { exact: true })).toBeVisible();
  } finally { await page.context().close(); }
});

for (const gagalPada of ["unggah foto", "RPC pertama", "RPC setelah koreksi"]) {
  test(`P42 · galat jaringan pada ${gagalPada} mengantrekan CheckPoint sebagai Offline`, async ({ browser }, info) => {
    const logistik = await sesiUji("qa-p42-logistik", "logistik", true);
    const page = await browser.newPage({ ...info.project.use, storageState: storageUji(logistik) });
    const jamHP = "2026-12-10T02:28:00.000Z";
    const endpoint = "**/rpc/hrd_catat_checkpoint";
    try {
      await page.clock.setFixedTime(new Date(jamHP));
      await page.route(bukti, (route) => route.fulfill({ json: {} }));
      await bukaCheckPoint(page, jamHP, "2026-12-10");
      await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(true);
      await page.getByLabel("Foto tiba", { exact: true }).setInputFiles(foto);
      const catat = page.getByRole("button", { name: "Catat tiba", exact: true });
      let id: string;
      if (gagalPada === "RPC setelah koreksi") {
        await page.route(endpoint, (route) => route.fulfill({
          status: 400, json: { code: "P0001", message: pesanDitolak },
        }), { times: 1 });
        const [penolakan] = await Promise.all([page.waitForResponse(endpoint), catat.click()]);
        expect(penolakan.status()).toBe(400);
        id = penolakan.request().postDataJSON().data.id;
        await expect(page.getByRole("heading", { name: "Antrian data masuk ke sistem (Online) · 1", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Ubah keterangan", exact: true }).click();
        const edit = page.getByRole("dialog", { name: "Ubah keterangan CheckPoint", exact: true });
        await edit.getByLabel("Alasan lokasi", { exact: true }).fill("Lokasi sudah diperiksa.");
        const menunggu = Promise.withResolvers<void>();
        const lanjut = Promise.withResolvers<void>();
        await page.route(endpoint, async (route) => {
          menunggu.resolve();
          await lanjut.promise;
          await route.abort("timedout");
        }, { times: 1 });
        const gagalKirim = page.waitForEvent("requestfailed", (r) => r.url().endsWith("/hrd_catat_checkpoint"));
        try {
          await edit.getByRole("button", { name: "Simpan", exact: true }).click();
          await menunggu.promise;
          const tersimpan = await page.evaluate(({ akun, id }) => new Promise<boolean>((resolve, reject) => {
            const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
            buka.onerror = () => reject(buka.error);
            buka.onsuccess = () => {
              const db = buka.result;
              const ambil = db.transaction("checkpoint").objectStore("checkpoint").get([akun, id]);
              ambil.onsuccess = () => { db.close(); resolve(ambil.result?.offline); };
              ambil.onerror = () => { db.close(); reject(ambil.error); };
            };
          }), { akun: logistik.user.id, id });
          expect(tersimpan).toBe(true);
        } finally { lanjut.resolve(); }
        const gagal = await gagalKirim;
        expect(gagal.postDataJSON().data).toMatchObject({ id, offline: false, jam_hp: jamHP });
      } else if (gagalPada === "unggah foto") {
        await page.route(bukti, (route) => route.abort("timedout"), { times: 1 });
        const [gagal] = await Promise.all([
          page.waitForEvent("requestfailed", (r) => r.url().includes("/object/hrd-logistik/")), catat.click(),
        ]);
        id = new URL(gagal.url()).pathname.split("/").at(-1)!.replace(/\.jpg$/, "");
      } else {
        await page.route(endpoint, (route) => route.abort("timedout"), { times: 1 });
        const [gagal] = await Promise.all([
          page.waitForEvent("requestfailed", (r) => r.url().endsWith("/hrd_catat_checkpoint")), catat.click(),
        ]);
        id = gagal.postDataJSON().data.id;
        expect(gagal.postDataJSON().data).toMatchObject({ offline: false, jam_hp: jamHP });
      }

      const antrean = page.getByRole("heading", { name: "Antrean offline · 1", exact: true });
      await expect(antrean).toBeVisible();
      expect(await page.evaluate(() => navigator.onLine)).toBe(true);
      await expect(page.getByText(pesanDitolak, { exact: true })).toHaveCount(0);
      await page.route(endpoint, (route) => route.fulfill({ json: { id, status: "Perlu dicek" } }));
      const [kirim] = await Promise.all([
        page.waitForResponse(endpoint), page.getByRole("button", { name: "Kirim antrean", exact: true }).click(),
      ]);
      expect(kirim.request().postDataJSON().data).toMatchObject({ id, offline: true, jam_hp: jamHP });
      await expect(antrean).toHaveCount(0);
      await expect(page.getByText("1 CheckPoint terkirim.", { exact: true })).toBeVisible();
    } finally { await page.context().close(); }
  });
}
