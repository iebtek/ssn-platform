import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { buktiVisualP91 } from "./p91-bukti-visual";
import { fotoP91 } from "./p91-lokal";
import { storagePeran } from "./local-auth.mjs";

const checkpoint = "/head-office/checkpoint/";
const storage = "**/storage/v1/object/hrd-logistik/**";
const catat = "**/rpc/hrd_catat_checkpoint";
const hari = "**/rpc/hrd_checkpoint_hari";
const tanggal = "2026-12-14";
const sekarang = tanggal + "T01:46:00Z";
const lokasi = ["01", "02", "03"].map((id) => ({ id, nama: "Outlet Uji " + id, lintang: 0, bujur: 0, radius_meter: 100 }));
const dataHari = { sekarang, tanggal, boleh_catat: true, rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] }, lokasi };
const pilihan = (page: Page) => page.getByRole("combobox", { name: "Outlet tujuan" });
const isi = (page: Page) => page.getByRole("textbox", { name: "Keterangan (tidak wajib)" });
const foto = (page: Page) => page.getByLabel("Foto tiba", { exact: true });
const dialogTiba = (page: Page) => page.getByRole("dialog", { name: "Catat tiba" });
const alasan = (page: Page) => dialogTiba(page).filter({ hasText: "Lokasi tidak terbaca." });
const kirim = (page: Page) => alasan(page).getByRole("button", { name: "Kirim", exact: true });

async function buka(page: Page, bukaForm = true) {
  await page.clock.setFixedTime(new Date(sekarang));
  await page.route(hari, (r) => r.fulfill({ json: { ...dataHari, catatan: [] } }));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => sessionStorage.getItem("uji-offline") !== "ya" });
    navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({
      code: 1, message: "GPS uji", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
    });
  });
  await page.goto(checkpoint);
  await expect(page.getByRole("region", { name: "Antar ke outlet", exact: true })).toBeVisible();
  if (bukaForm) {
    await page.getByRole("list", { name: "Rute hari ini" })
      .getByRole("button", { name: "01-Outlet Uji 01", exact: true }).click();
    await expect(pilihan(page)).toContainText("01-Outlet Uji 01");
  }
}

test("P99 · Rute hari ini tampil ringkas dan Catat tiba/luar jadwal terbuka sebagai popup", async ({ page }, info) => {
  await buka(page, false);
  const antar = page.getByRole("region", { name: "Antar ke outlet", exact: true });
  const kepala = antar.getByRole("heading", { name: "Antar ke outlet", exact: true }).locator("..");
  const aksi = kepala.getByRole("button", { name: "Catat di luar jadwal", exact: true });
  const rute = antar.getByRole("region", { name: "Rute hari ini", exact: true });
  await expect(aksi).toBeVisible();
  await expect(rute.getByRole("list", { name: "Rute hari ini" }).getByRole("listitem")).toHaveCount(2);
  await expect(dialogTiba(page)).toHaveCount(0);
  await buktiVisualP91(page, info, "p99-checkpoint-catat");
  await rute.getByRole("list", { name: "Rute hari ini" })
    .getByRole("button", { name: "01-Outlet Uji 01", exact: true }).click();
  await expect(dialogTiba(page)).toBeVisible();
  await dialogTiba(page).getByRole("button", { name: "Batal", exact: true }).click();
  await aksi.click();
  const luar = page.getByRole("dialog", { name: "Catat di luar jadwal" });
  await expect(luar.getByRole("textbox", { name: "Keterangan (wajib)" })).toBeVisible();
  await buktiVisualP91(page, info, "p99-checkpoint-luar");
  await luar.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("tab", { name: "Pantau", exact: true }).click();
  await expect(rute.getByRole("list", { name: "Rute hari ini" })).toBeVisible();
  await expect(aksi).toHaveCount(0);
  await buktiVisualP91(page, info, "p99-checkpoint-pantau");
});

async function siap(page: Page, namaTombol = "Catat tiba") {
  await foto(page).setInputFiles(fotoP91);
  await isi(page).fill("Keterangan khusus tujuan A");
  await page.getByRole("button", { name: namaTombol, exact: true }).click();
  await alasan(page).getByRole("textbox", { name: "Alasan lokasi (wajib)" }).fill("Izin lokasi ditolak pada uji");
}

async function online(page: Page, aktif: boolean) {
  await page.evaluate((nyala) => {
    sessionStorage.setItem("uji-offline", nyala ? "tidak" : "ya");
    window.dispatchEvent(new Event(nyala ? "online" : "offline"));
  }, aktif);
}

async function taruhAntrean(page: Page, akun: string, id: string, outlet: string) {
  await page.evaluate(({ akun, id, outlet, waktuHP }) => new Promise<void>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
    // Tes dapat membuka database lebih dulu. Bentuk penyimpanan harus sama dengan aplikasi.
    buka.onupgradeneeded = () => {
      buka.result.createObjectStore("checkpoint", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
    };
    buka.onerror = () => reject(buka.error);
    buka.onsuccess = () => {
      const db = buka.result;
      try {
        const tx = db.transaction("checkpoint", "readwrite");
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onabort = () => { db.close(); reject(tx.error); };
        tx.objectStore("checkpoint").put({ akun, id, waktuHP, offline: true, jenis: "Tiba", outlet_id: outlet,
          lintang: 0, bujur: 0, akurasi: 10, alasan_lokasi: "", penyebab_telat: "", keterangan: "Antrean lama",
          foto: new Uint8Array([255, 216, 255, 217]).buffer });
      } catch (error) {
        db.close();
        reject(error);
      }
    };
  }), { akun, id, outlet, waktuHP: Date.parse(sekarang) });
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("bukti A aman di antrean saat unggah gagal dan isian B tetap kosong", async ({ page }, info) => {
  await page.route(storage, (r) => r.fulfill({ status: 500, json: { message: "Unggah uji gagal" } }));
  await buka(page);
  await siap(page);
  await kirim(page).click();
  await expect(page.getByText("Foto belum bisa diunggah. Coba lagi.", { exact: true })).toBeVisible();
  await expect(dialogTiba(page)).toHaveCount(0);
  await buktiVisualP91(page, info, "checkpoint-unggah-gagal");
  const a = page.getByRole("list", { name: "Rute hari ini" }).getByRole("button", { name: "01-Outlet Uji 01", exact: true });
  await a.click();
  const detail = page.getByRole("dialog", { name: "01-Outlet Uji 01", exact: true });
  await expect(detail.getByText("Keterangan khusus tujuan A", { exact: true })).toBeVisible();
  await expect(detail.getByText("Izin lokasi ditolak pada uji", { exact: true })).toBeVisible();
  await detail.getByRole("button", { name: "Siapkan foto bukti" }).click();
  await expect(detail.getByRole("link", { name: "Buka foto bukti" })).toHaveAttribute("href", /^blob:/);
});

test("kompresi yang selesai setelah pindah tujuan tidak mengisi foto B", async ({ page }) => {
  await buka(page);
  await page.evaluate(() => {
    const asli = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, ...args) {
      const pulihkan = () => asli.call(this, (hasil) => {
        callback(hasil);
        document.documentElement.dataset.kompresi = "selesai";
      }, ...args);
      window.addEventListener("lepas-kompresi", pulihkan, { once: true });
      document.documentElement.dataset.kompresi = "menunggu";
    };
  });
  await foto(page).setInputFiles(fotoP91);
  await expect(page.locator("html")).toHaveAttribute("data-kompresi", "menunggu");
  await pilihan(page).click();
  await page.getByRole("option", { name: "02-Outlet Uji 02", exact: true }).click();
  await page.evaluate(() => window.dispatchEvent(new Event("lepas-kompresi")));
  await expect(page.locator("html")).toHaveAttribute("data-kompresi", "selesai");
  await expect(page.getByText("Ambil foto bukti terlebih dahulu.", { exact: true })).toBeVisible();
  await expect(page.getByText("Foto siap dikirim. Ganti foto", { exact: true })).toHaveCount(0);
});

test("alasan tetap aman saat antrean lama mulai sinkron dan simpan lokal sempat gagal", async ({ browser }, info) => {
  const akun = await storagePeran("owner");
  const sesi = JSON.parse(akun.origins[0].localStorage[0].value);
  const page = await browser.newPage({ ...info.project.use, storageState: akun });
  const id = randomUUID();
  let lepas!: () => void;
  const tahan = new Promise<void>((resolve) => { lepas = resolve; });
  const kiriman: { id: string; outlet_id: string; keterangan: string; alasan_lokasi: string }[] = [];
  try {
    await page.route(storage, (r) => r.fulfill({ json: { Key: "uji" } }));
    await page.route(catat, async (r) => {
      const data = r.request().postDataJSON().data;
      kiriman.push(data);
      if (data.id === id) await tahan;
      await r.fulfill({ json: { id: data.id } });
    });
    await buka(page);
    await online(page, false);
    await taruhAntrean(page, sesi.user.id, id, "03");
    await foto(page).setInputFiles(fotoP91);
    await isi(page).fill("Keterangan khusus tujuan A");
    await page.getByRole("button", { name: "Simpan di perangkat", exact: true }).click();
    const alasanIsian = alasan(page).getByRole("textbox", { name: "Alasan lokasi (wajib)" });
    await alasanIsian.fill("Izin lokasi ditolak pada uji");
    await online(page, true);
    await expect(kirim(page)).toBeDisabled();
    await expect(alasanIsian).toHaveValue("Izin lokasi ditolak pada uji");
    lepas();
    await expect(kirim(page)).toBeEnabled();
    await page.evaluate(() => {
      const asli = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (nilai, key) {
        if (this.name === "checkpoint" && nilai.outlet_id === "01") {
          IDBObjectStore.prototype.put = asli;
          throw new Error("Penyimpanan perangkat gagal pada uji");
        }
        return asli.call(this, nilai, key);
      };
    });
    await kirim(page).click();
    await expect(alasanIsian).toHaveValue("Izin lokasi ditolak pada uji");
    await expect(alasan(page).getByRole("alert")).toBeVisible();
    await buktiVisualP91(page, info, "checkpoint-alasan-tersimpan");
    await kirim(page).click();
    await expect(alasan(page)).toHaveCount(0);
    await expect.poll(() => kiriman.filter((x) => x.outlet_id === "01")).toMatchObject([
      { outlet_id: "01", keterangan: "Keterangan khusus tujuan A", alasan_lokasi: "Izin lokasi ditolak pada uji" },
    ]);
    // Antrean lama terkirim tepat satu kali tanpa menggandakan kiriman.
    await expect.poll(() => kiriman.filter((x) => x.id === id).length).toBe(1);
  } finally {
    lepas();
    await page.context().close();
  }
});

test("penolakan duplikat dari antrean menyegarkan data server tanpa muat ulang", async ({ page }) => {
  const penolakan = "Checkpoint untuk lokasi ini sudah dicatat.";
  let lepas!: () => void;
  const tahan = new Promise<void>((resolve) => { lepas = resolve; });
  let navigasi = 0;
  let ditolak = false;
  try {
    await page.route(storage, (r) => r.fulfill({ json: { Key: "uji" } }));
    await page.route(catat, async (r) => {
      await tahan;
      ditolak = true;
      await r.fulfill({ json: { penolakan } });
    });
    await buka(page);
    page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) navigasi++; });

    const offline = page.getByText("Offline · catatan akan masuk antrean perangkat.", { exact: true });
    await online(page, false);
    await expect(offline).toBeVisible();
    await siap(page, "Simpan di perangkat");
    await kirim(page).click();
    await expect(page.getByText("CheckPoint tersimpan di antrean perangkat.", { exact: true })).toBeVisible();

    const catatanServer = {
      id: randomUUID(), jenis: "Tiba", outlet_id: "01", waktu: sekarang,
      urutan: 1, batas: "09:30", status: "Tepat", status_waktu: "Tepat",
    };
    await page.route(hari, (r) => r.fulfill({ json: { ...dataHari, catatan: ditolak ? [catatanServer] : [] } }));
    const [permintaan] = await Promise.all([page.waitForRequest(catat), online(page, true)]);
    expect(permintaan.postDataJSON().data).toMatchObject({ outlet_id: "01", offline: true });

    // Koneksi berubah saat jawaban kiriman lama masih tertahan.
    await online(page, false);
    await expect(offline).toBeVisible();
    await online(page, true);
    await expect(offline).toHaveCount(0);
    lepas();

    await expect(page.getByText(penolakan, { exact: true })).toBeVisible();
    const tujuan = page.getByRole("list", { name: "Rute hari ini" })
      .getByRole("button", { name: "01-Outlet Uji 01", exact: true });
    await expect(tujuan.filter({ hasText: /Dicatat 08[.:]46/ })).toBeVisible();
    expect(navigasi).toBe(0);
  } finally {
    lepas();
  }
});

for (const keadaan of ["pindah layar", "ganti akun"]) {
  test("jawaban antrean tidak menyegarkan Checkpoint setelah " + keadaan, async ({ page }) => {
    const penolakan = "Checkpoint untuk lokasi ini sudah dicatat.";
    const akun = await storagePeran("owner");
    const sesi = akun.origins[0].localStorage[0];
    const id = randomUUID();
    let lepas!: () => void;
    const tahan = new Promise<void>((resolve) => { lepas = resolve; });
    let pembacaan = 0;
    try {
      await page.route(storage, (r) => r.fulfill({ json: { Key: "uji" } }));
      await page.route(catat, async (r) => {
        await tahan;
        await r.fulfill({ json: { penolakan } });
      });
      const muatAwal = page.waitForResponse(hari);
      await buka(page, false);
      await muatAwal;
      await page.route(hari, (r) => {
        pembacaan++;
        return r.fulfill({ json: { ...dataHari, catatan: [] } });
      });
      await online(page, false);
      await taruhAntrean(page, JSON.parse(sesi.value).user.id, id, "03");
      await Promise.all([page.waitForRequest(catat), online(page, true)]);

      if (keadaan === "pindah layar") {
        await page.getByRole("main").getByRole("link", { name: "Atur rute", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Atur rute" })).toBeVisible();
      } else {
        const akunBaru = await storagePeran("manager");
        // Supabase membaca sesi baru dari penyimpanan yang dipakai bersama oleh tab.
        await page.evaluate(({ name, value }) => localStorage.setItem(name, value), akunBaru.origins[0].localStorage[0]);
      }
      lepas();

      // Jawaban sudah ditangani: penolakan tercatat pada salinan akun asal.
      const milik = JSON.parse(sesi.value).user.id;
      await expect.poll(() => page.evaluate(({ milik, id }) => new Promise<string | undefined>((resolve, reject) => {
        const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
        buka.onerror = () => reject(buka.error);
        buka.onsuccess = () => {
          const db = buka.result;
          const tx = db.transaction("checkpoint");
          const baca = tx.objectStore("checkpoint").get([milik, id]);
          tx.oncomplete = () => { db.close(); resolve(baca.result?.galatAturan); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        };
      }), { milik, id })).toBe(penolakan);
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(pembacaan).toBe(0);
    } finally {
      lepas();
    }
  });
}

test("kiriman baru tidak hilang diam-diam saat antrean lama sedang dikirim", async ({ browser }, info) => {
  const akun = await storagePeran("owner");
  const sesi = JSON.parse(akun.origins[0].localStorage[0].value);
  const page = await browser.newPage({ ...info.project.use, storageState: akun });
  const id = randomUUID();
  let lepas!: () => void;
  const tahan = new Promise<void>((resolve) => { lepas = resolve; });
  const kiriman: { id: string; outlet_id: string; alasan_lokasi: string }[] = [];
  try {
    await page.route(storage, (r) => r.fulfill({ json: { Key: "uji" } }));
    await page.route(catat, async (r) => {
      const data = r.request().postDataJSON().data;
      kiriman.push(data);
      if (data.id === id) await tahan;
      await r.fulfill({ json: { id: data.id } });
    });
    // Siapkan kiriman lama sebelum aplikasi Checkpoint membuka penyimpanan browser.
    await page.goto("/privasi/");
    await online(page, false);
    await taruhAntrean(page, sesi.user.id, id, "03");
    await buka(page);
    await expect(page.getByText("Offline · catatan akan masuk antrean perangkat.", { exact: true })).toBeVisible();
    await online(page, true);
    await expect.poll(() => kiriman.filter((x) => x.id === id).length).toBe(1);
    await foto(page).setInputFiles(fotoP91);
    await isi(page).fill("Keterangan khusus tujuan A");
    const catatTiba = page.getByRole("button", { name: "Catat tiba", exact: true });
    await catatTiba.click();
    await expect(page.getByText("Antrean perangkat sedang dikirim. Coba lagi sebentar.", { exact: true })).toBeVisible();
    await expect(isi(page)).toHaveValue("Keterangan khusus tujuan A");
    await expect(alasan(page)).toHaveCount(0);
    expect(kiriman.filter((x) => x.outlet_id === "01")).toHaveLength(0);
    await buktiVisualP91(page, info, "checkpoint-antrean-sedang-dikirim");
    lepas();
    await expect(page.getByText("1 CheckPoint terkirim.", { exact: true })).toBeVisible();
    await catatTiba.click();
    await expect(alasan(page)).toBeVisible();
    await alasan(page).getByRole("textbox", { name: "Alasan lokasi (wajib)" }).fill("Izin lokasi ditolak pada uji");
    await kirim(page).click();
    await expect.poll(() => kiriman.filter((x) => x.outlet_id === "01").length).toBe(1);
  } finally {
    lepas();
    await page.context().close();
  }
});

test("aksi tulis antrean nonaktif selama giliran kirim berjalan", async ({ page }) => {
  const akun = await storagePeran("owner");
  const milik = JSON.parse(akun.origins[0].localStorage[0].value).user.id;
  const ditolak = randomUUID();
  const tertahan = randomUUID();
  let lepas!: () => void;
  const tahan = new Promise<void>((resolve) => { lepas = resolve; });
  const kiriman: { id: string; keterangan: string }[] = [];
  try {
    await page.route(storage, (r) => r.fulfill({ json: { Key: "uji" } }));
    await page.route(catat, async (r) => {
      const data = r.request().postDataJSON().data;
      kiriman.push(data);
      if (data.id === tertahan) await tahan;
      if (data.id === ditolak && data.keterangan === "Antrean lama") {
        await r.fulfill({ json: { penolakan: "Checkpoint untuk lokasi ini sudah dicatat." } });
      } else {
        await r.fulfill({ json: { id: data.id } });
      }
    });
    await buka(page, false);
    const offline = page.getByText("Offline · catatan akan masuk antrean perangkat.", { exact: true });
    await online(page, false);
    await expect(offline).toBeVisible();
    await taruhAntrean(page, milik, ditolak, "01");
    await online(page, true);
    const ubah = page.getByRole("button", { name: "Ubah keterangan", exact: true });
    await expect(ubah).toBeEnabled();

    await online(page, false);
    await expect(offline).toBeVisible();
    await taruhAntrean(page, milik, tertahan, "03");
    await ubah.click();
    const dialog = page.getByRole("dialog", { name: "Ubah keterangan CheckPoint" });
    const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
    const buang = page.getByRole("listitem", { includeHidden: true })
      .filter({ hasText: "Checkpoint untuk lokasi ini sudah dicatat." })
      .getByRole("button", { name: "Buang dari antrean", exact: true, includeHidden: true });
    await dialog.getByRole("textbox", { name: "Keterangan" }).fill("Keterangan diperbarui");
    await Promise.all([page.waitForRequest(catat), online(page, true)]);

    await expect(simpan).toBeDisabled();
    await expect(buang).toBeDisabled();
    expect(kiriman.map((data) => data.id)).toEqual([ditolak, tertahan]);

    lepas();
    await expect(simpan).toBeEnabled();
    await simpan.click();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => kiriman).toMatchObject([
      { id: ditolak, keterangan: "Antrean lama" },
      { id: tertahan },
      { id: ditolak, keterangan: "Keterangan diperbarui" },
    ]);
  } finally {
    lepas();
  }
});
