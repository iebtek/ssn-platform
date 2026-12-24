import { buktiVisualP91 } from "./p91-bukti-visual";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { fotoP91, sqlP91 } from "./p91-lokal";
import { portJalur } from "../scripts/lokal/port.mjs";

const laporan = "/outlet/lapor-kerusakan/";
const checkpoint = "/head-office/checkpoint/";
const rute = "/head-office/atur-rute/";

async function kunciP91() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Fixture P91 hanya memakai database lokal.");
  const proses = spawn("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAtw", "-U", "postgres"], {
    stdio: ["pipe", "pipe", "pipe"],
  });
  const baris = createInterface({ input: proses.stdout });
  proses.stdin.write("SELECT 'siap' FROM pg_advisory_lock(9191, 1);\n");
  const [isinya] = await once(baris, "line");
  if (isinya !== "siap") throw new Error("Kunci fixture P91 gagal dipasang.");
  return async () => {
    const selesai = once(proses, "exit");
    baris.close();
    proses.stdin.end("\\q\n");
    await selesai;
  };
}

async function gambar(page: Page, info: TestInfo, nama: string) {
  await buktiVisualP91(page, info, "alur4-" + nama);
  if (process.env.P91_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p91";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
}

test("Owner memilih outlet, mengunggah bukti, dan melihat laporan di outlet yang dipilih", async ({ browser }, info) => {
  const akun = await sesiUji("qa-p91-lapor-owner-" + randomUUID(), "owner", true);
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto(laporan);
    await expect(page.getByRole("heading", { name: "Lapor kerusakan", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Filter Outlet", exact: true }).click();
    await page.getByRole("option", { name: "Kaliombo", exact: true }).click();
    await page.getByRole("main").locator("header").getByRole("button", { name: "Lapor kerusakan", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Lapor kerusakan", exact: true });
    await expect(dialog.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
    await expect(dialog.getByRole("combobox", { name: "Outlet", exact: true })).toContainText("Kaliombo");
    const aset = "Aset uji Owner " + randomUUID().slice(0, 7);
    await page.getByLabel("Nama aset").fill(aset);
    await page.getByLabel("Deskripsi").fill("Foto dan laporan sintetis P91.");
    await page.getByLabel("Tambah foto").setInputFiles({ name: "p91-uji.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") });
    await gambar(page, info, "lapor-owner");
    const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_lapor_kerusakan"),
      page.getByRole("button", { name: "Simpan", exact: true }).click()]);
    expect(respons.ok()).toBe(true);
    const daftar = page.getByRole("table", { name: "Laporan outlet ini", exact: true });
    await expect(daftar.getByRole("row").filter({ hasText: aset })).toContainText("Perlu validasi");
    await page.getByRole("button", { name: "Filter Outlet", exact: true }).click();
    await page.getByRole("option", { name: "Pare", exact: true }).click();
    await expect(daftar.getByRole("row").filter({ hasText: aset })).toHaveCount(0);
  } finally {
    await page.context().close();
  }
});

test.describe("Owner · rute dan Checkpoint", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("baris rute menolak outlet ganda, jam harus naik, dan Escape hanya menutup pemilih jam", async ({ page }, info) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.goto(rute);
    const reguler = page.getByRole("table", { name: "Jadwal Reguler", exact: true });
    await expect(reguler.getByText("Selasa", { exact: true })).toBeVisible();
    const selasa = reguler.getByRole("row", { name: /Selasa/ });
    if (page.viewportSize()!.width >= 1280) {
      const batas = selasa.getByRole("button", { name: /Loceret.*Pare/ });
      expect(await batas.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    } else {
      const tujuan = selasa.getByRole("list", { name: "Outlet dan batas tiba" }).getByRole("listitem");
      await expect(tujuan).toHaveText(["Loceret09.30", "Warujayeng12.30", "Kaliombo15.30", "Pare17.30"]);
      const letak = await tujuan.evaluateAll((baris) => baris.map((el) => el.getBoundingClientRect().top));
      expect(letak.every((atas, i) => i === 0 || atas > letak[i - 1])).toBe(true);
    }
    const tambah = page.getByRole("button", { name: "Tambah jadwal reguler", exact: true });
    await expect(tambah).toHaveAttribute("data-utama", "true");
    await gambar(page, info, "rute-reguler");
    await tambah.click();
    const dialog = page.getByRole("dialog", { name: "Tambah jadwal reguler", exact: true });
    for (const nama of ["Hari", "Outlet", "Jam tiba"]) {
      await expect.soft(dialog.getByText(nama, { exact: true })).toBeVisible();
    }
    const pilih = async (label: string, opsi: RegExp) => {
      await dialog.getByRole("combobox", { name: label, exact: true }).click();
      await page.getByRole("option", { name: opsi }).click();
    };
    await pilih("Hari", /Senin/);
    await expect(dialog.getByLabel("Batas berangkat", { exact: true })).toHaveCount(0);
    await pilih("Outlet 1", /^01/);
    await dialog.getByRole("textbox", { name: "Jam tiba 1", exact: true }).fill("09:37");
    await dialog.getByRole("button", { name: "Tambah tujuan", exact: true }).click();
    await pilih("Outlet 2", /^01/);
    await dialog.getByRole("textbox", { name: "Jam tiba 2", exact: true }).fill("09:32");
    const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
    await simpan.click();
    await expect(dialog.getByRole("alert")).toHaveText("Outlet ini sudah dipilih.");
    await pilih("Outlet 2", /^02/);
    await expect(dialog.getByRole("alert")).toHaveText("Jam tiba harus setelah 09.37.");
    await dialog.getByRole("button", { name: "Naik 2", exact: true }).click();
    await expect(dialog.getByRole("textbox", { name: "Jam tiba 1", exact: true })).toHaveValue("09:32");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await gambar(page, info, "rute-form");
    const jamTiba = dialog.getByRole("textbox", { name: "Jam tiba 2", exact: true });
    const bukaJam = dialog.getByRole("button", { name: "Pilih jam tiba 2", exact: true });
    const pemilihJam = page.getByRole("dialog", { name: "Pemilih jam" });
    await jamTiba.fill("21:55");
    await bukaJam.click();
    await expect(pemilihJam).toBeVisible();
    for (const [grup, nilai] of [["Jam", "21"], ["Menit", "55"]]) {
      const tombol = pemilihJam.getByRole("group", { name: grup, exact: true })
        .getByRole("button", { name: grup + " " + nilai, exact: true, pressed: true });
      await expect.poll(() => tombol.evaluate((el) => {
        const pilihan = el.getBoundingClientRect();
        const batas = el.parentElement!.getBoundingClientRect();
        return pilihan.top >= batas.top - 1 && pilihan.bottom <= batas.bottom + 1;
      })).toBe(true);
    }
    await gambar(page, info, "pilih-jam");
    await pemilihJam.getByRole("button", { name: "Jam 22", exact: true }).click();
    await pemilihJam.getByRole("button", { name: "Terapkan jam", exact: true }).click();
    await expect(jamTiba).toHaveValue("22:55");
    await jamTiba.fill("09:37");
    await bukaJam.click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Pemilih jam" })).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "Jam tiba 2", exact: true })).toHaveValue("09:37");
  });

  test("outlet kedua tetap memakai jamnya bila dipilih pertama", async ({ page }, info) => {
    await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
    await page.route("**/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: {
      sekarang: "2026-12-15T00:46:00.000Z", tanggal: "2026-12-15", boleh_catat: true,
      rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] },
      lokasi: [
        { id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 },
        { id: "02", nama: "Outlet Uji Dua", lintang: 0, bujur: 0, radius_meter: 100 },
      ],
      catatan: [],
    } }));
    await page.goto(checkpoint);
    await expect(page.getByRole("heading", { name: "Catat tiba", exact: true })).toBeVisible();
    await expect(page.getByText(/berangkat/i)).toHaveCount(0);
    await expect(page.getByText("Selasa, 15 Des 2026 · Jam server 07.46 WIB", { exact: true })).toBeVisible();
    await expect(page.getByText("Dalam waktu", { exact: true })).toBeVisible();
    await expect(page.locator("label").filter({ hasText: /^Outlet tujuan$/ })).toBeVisible();
    await page.getByRole("combobox", { name: "Outlet tujuan", exact: true }).click();
    await page.getByRole("option", { name: "02-Outlet Uji Dua", exact: true }).click();
    await expect(page.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
    const tujuan = page.getByRole("list", { name: "Rute hari ini", exact: true });
    await expect(tujuan.getByRole("listitem").filter({ hasText: "02-Outlet Uji Dua" })).toContainText("12.30");
    await gambar(page, info, "cp");
    await page.getByRole("tab", { name: "Pantau", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Catat tiba", exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Antar ke outlet hari ini", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Filter Periode", exact: true })).toHaveText("Periode");
    await gambar(page, info, "checkpoint-pantau-periode");
  });

  test("hari kosong menampilkan jadwal berikutnya dan meminta alasan GPS sebelum kirim", async ({ page }, info) => {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "light");
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({
        code: 1, message: "GPS uji", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
      });
    });
    const sekarang = new Date();
    await page.route("**/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: {
      sekarang: sekarang.toISOString(), tanggal: "2026-12-14", boleh_catat: true,
      rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" },
      lokasi: [{ id: "01", nama: "Outlet uji", lintang: 0, bujur: 0, radius_meter: 100 }],
      catatan: [], alasan_jadwal: "Kendaraan diperiksa", jadwal_berikutnya: { tanggal: "2026-12-15", jumlah: 2 },
    } }));
    await page.route("**/rpc/hrd_daftar_ambil", (route) => route.fulfill({ json: {
      hari_ini: "2026-12-14", koreksi: true, lapor: true, daftar: [{
        id: "po-uji-p91", po_id: "po-uji-p91", nomor: "PO-UJI-P91", tanggal: "2026-12-11",
        supplier: "Pemasok Uji", barang: [], tujuan: "00", antar_ke: "CK",
        status: "Menunggu konfirmasi", hasil: "Tidak bisa diambil", alasan_lokasi: "Izin lokasi ditolak",
      }],
    } }));
    await page.goto(checkpoint);
    await expect(page.getByRole("table", { name: "Ambil barang", exact: true })
      .getByText("Perlu dicek", { exact: true })).toBeVisible();
    const judulKosong = page.getByRole("heading", { name: "Tidak ada jadwal antar hari ini" });
    await expect(judulKosong).toBeVisible();
    await expect(page.getByRole("region", { name: "Di luar jadwal hari ini" })).toHaveCount(0);
    const ukuran = await judulKosong.evaluate((el) => {
      const kartu = el.closest('[data-slot="card"]')!;
      const ikon = kartu.querySelector("svg")!;
      const gaya = getComputedStyle(ikon);
      const acuan = document.createElement("span");
      acuan.style.color = "var(--primary)";
      kartu.appendChild(acuan);
      const warna = getComputedStyle(acuan).color;
      acuan.remove();
      const batas = kartu.getBoundingClientRect();
      const ikonBatas = ikon.getBoundingClientRect();
      return { lebar: batas.width, wadah: kartu.parentElement!.clientWidth,
        selisihTengah: Math.abs(batas.left + batas.width / 2 - ikonBatas.left - ikonBatas.width / 2),
        warnaIkon: gaya.color, warna };
    });
    expect(Math.abs(ukuran.lebar - ukuran.wadah)).toBeLessThanOrEqual(1);
    expect(ukuran.selisihTengah).toBeLessThanOrEqual(1);
    expect(ukuran.warnaIkon).toBe(ukuran.warna);
    await expect(page.getByText(/Jadwal berikutnya: .*2 outlet/)).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Atur rute", exact: true })).toBeVisible();
    await expect(page.getByText("0 dari 0", { exact: false })).toHaveCount(0);
    await gambar(page, info, "checkpoint-tanpa-jadwal");
    const antar = page.getByRole("region", { name: "Antar ke outlet", exact: true });
    await antar.getByRole("button", { name: "Catat di luar jadwal" }).click();
    const catat = antar.getByRole("region", { name: "Catat di luar jadwal", exact: true });
    await expect(catat.getByText("Perlu dicek", { exact: true })).toBeVisible();
    await catat.getByLabel("Foto tiba", { exact: true }).setInputFiles(fotoP91);
    await catat.getByLabel("Keterangan (wajib)").fill("Antar sintetis di luar jadwal");
    await catat.getByRole("button", { name: "Catat tiba", exact: true }).click();
    const alasan = page.getByRole("dialog", { name: "Lokasi tidak terbaca", exact: true });
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeDisabled();
    await alasan.getByLabel("Alasan lokasi").fill("Izin lokasi ditolak");
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeEnabled();
    await gambar(page, info, "checkpoint-alasan-lokasi");
  });
});

test("Owner menyinkronkan dua Tiba offline melalui RPC lokal dan menyimpan antrean yang ditolak", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const [owner, logistik] = await Promise.all([
    sesiUji("qa-p91-tiba-" + kode, "owner", true),
    sesiUji("qa-p91-logistik-" + kode, "logistik", true),
  ]);
  const outlet = ["Benturan", "Sinkron"].map((nama, i) => ({ id: "P91-" + kode + "-" + i, nama: "Outlet Uji " + nama + " " + kode }));
  const fixture = { outlet };
  sqlP91(`insert into hrd.outlet(id,nama) select o.id,o.nama
    from fixture, jsonb_to_recordset(d->'outlet') as o(id text,nama text)`, fixture);
  sqlP91(`insert into hrd.titik_logistik(outlet_id,lintang,bujur,radius_meter) select o.id,0,0,100
    from fixture, jsonb_to_recordset(d->'outlet') as o(id text)`, fixture);
  const [perangkat, pelakuLain] = await Promise.all([owner, logistik].map((akun) =>
    browser.newPage({ ...info.project.use, storageState: storageUji(akun) })));
  const kunciLuarJadwal = "P91-luar-jadwal-" + kode;
  let pasangLuarJadwal = false;
  let lepasKunci: (() => Promise<void>) | undefined;
  const idTiba = "**/rpc/hrd_catat_checkpoint";
  function namaTujuan(indeks: number) {
    return outlet[indeks].id + "-" + outlet[indeks].nama;
  }
  async function pergi(page: Page) {
    const respons = page.waitForResponse("**/rpc/hrd_checkpoint_hari");
    await page.goto(checkpoint);
    const hasil = await respons;
    expect(hasil.ok()).toBe(true);
    return hasil.json() as Promise<{ rute: { outlet: string[] }; tanggal: string }>;
  }
  async function catat(page: Page, indeks: number, keterangan: string, offline: boolean) {
    await page.getByRole("button", { name: "Catat di luar jadwal", exact: true }).click();
    await page.getByRole("combobox", { name: "Outlet tujuan" }).click();
    await page.getByRole("option", { name: namaTujuan(indeks), exact: true }).click();
    await page.getByLabel("Foto tiba", { exact: true }).setInputFiles(fotoP91);
    await page.getByLabel("Keterangan (wajib)").fill(keterangan);
    await page.getByRole("button", { name: offline ? "Simpan di perangkat" : "Catat tiba", exact: true }).click();
    const alasan = page.getByRole("dialog", { name: "Lokasi tidak terbaca" });
    const kirim = alasan.getByRole("button", { name: "Kirim", exact: true });
    await expect(kirim).toBeDisabled();
    await alasan.getByLabel("Alasan lokasi").fill("Izin lokasi ditolak pada uji");
    if (offline) {
      await kirim.click();
      return;
    }
    const [respons] = await Promise.all([page.waitForResponse(idTiba), kirim.click()]);
    expect(respons.ok()).toBe(true);
    return respons.json() as Promise<{ id: string; status: string }>;
  }
  try {
    lepasKunci = await kunciP91();
    const jadwalAwal = JSON.parse(sqlP91(`select jsonb_build_object('outlet',r.outlet,'jenis',r.pengecualian)
      from fixture, lateral hrd.rute_logistik((now() at time zone 'Asia/Jakarta')::date) r`));
    if (jadwalAwal.outlet.length > 0) {
      if (jadwalAwal.jenis) throw new Error("Pengecualian rute hari ini sudah dipakai tes lain.");
      sqlP91(`insert into hrd.rute_pengecualian(tanggal,jenis,keterangan)
        select (now() at time zone 'Asia/Jakarta')::date,'Tidak jalan',d->>'kunci' from fixture`, { kunci: kunciLuarJadwal });
      pasangLuarJadwal = true;
    }
    for (const page of [perangkat, pelakuLain]) {
      await page.addInitScript(() => {
        navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({
          code: 1, message: "GPS uji", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
        });
      });
    }
    await perangkat.addInitScript(() => {
      Object.defineProperty(navigator, "onLine", { configurable: true, get: () => sessionStorage.getItem("p91-offline") !== "ya" });
    });
    const hari = await pergi(perangkat);
    expect(hari.rute.outlet).toEqual([]);
    const judul = hari.rute.outlet.length ? "Rute hari ini" : "Di luar jadwal hari ini";
    const kartu = perangkat.getByRole("region", { name: judul, exact: true });
    const benturan = kartu.getByRole("button", { name: namaTujuan(0), exact: true });
    const sinkron = kartu.getByRole("button", { name: namaTujuan(1), exact: true });

    await perangkat.evaluate(() => {
      sessionStorage.setItem("p91-offline", "ya");
      window.dispatchEvent(new Event("offline"));
    });
    await perangkat.context().setOffline(true);
    await catat(perangkat, 0, "Catatan yang tinggal di perangkat", true);
    await expect(benturan).toContainText("Dalam antrean");
    await catat(perangkat, 1, "Catatan yang berhasil disinkronkan", true);
    await expect(sinkron).toContainText("Dalam antrean");
    expect(sqlP91(`select count(*) from hrd.log_checkpoint c, fixture
      where c.outlet_id in (select a->>'id' from jsonb_array_elements(d->'outlet') a)`, fixture)).toBe("0");

    expect((await pergi(pelakuLain)).tanggal).toBe(hari.tanggal);
    const resmi = (await catat(pelakuLain, 0, "Catatan server dari pelaku lain", false))!;
    expect(resmi.status).toBe("Perlu dicek");
    await perangkat.context().setOffline(false);
    await perangkat.reload();
    await perangkat.getByRole("tab", { name: "Pantau", exact: true }).click();
    await expect(benturan).toHaveCount(2);
    await expect(benturan.filter({ hasText: "Dalam antrean" })).toContainText("Di perangkat");
    await expect(benturan.filter({ hasText: "Dicatat" })).toContainText("Perlu dicek");
    await expect(kartu).not.toContainText("0 dari 0");
    await gambar(perangkat, info, "checkpoint-rpc-dua-pelaku");

    const respons = outlet.map(({ id }) => perangkat.waitForResponse((response) =>
      response.url().endsWith("/rpc/hrd_catat_checkpoint") && response.request().postDataJSON().data.outlet_id === id));
    await perangkat.evaluate(() => {
      sessionStorage.removeItem("p91-offline");
      window.dispatchEvent(new Event("online"));
    });
    const [ditolak, diterima] = await Promise.all(respons);
    expect(ditolak.status()).toBe(400);
    expect(await ditolak.json()).toMatchObject({ code: "P0001", message: "CheckPoint untuk lokasi ini sudah tercatat hari itu." });
    expect(diterima.ok()).toBe(true);
    const sukses = await diterima.json();
    expect(sukses).toMatchObject({ pelaku: owner.user.id, status: "Perlu dicek", batas: null, offline: true,
      alasan_lokasi: "Izin lokasi ditolak pada uji", keterangan: "Catatan yang berhasil disinkronkan" });
    expect(Date.parse(sukses.jam_hp)).toBe(Date.parse(diterima.request().postDataJSON().data.jam_hp));
    await expect(sinkron).toContainText("Dicatat");
    await expect(benturan).toHaveCount(2);
    await perangkat.reload();
    const tersimpan = await perangkat.evaluate((akun) => new Promise<string[]>((selesai, gagal) => {
      const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
      buka.onerror = () => gagal(buka.error);
      buka.onsuccess = () => {
        const db = buka.result;
        const baca = db.transaction("checkpoint").objectStore("checkpoint").index("akun").getAll(akun);
        baca.onsuccess = () => { db.close(); selesai(baca.result.map((item) => item.outlet_id)); };
        baca.onerror = () => { db.close(); gagal(baca.error); };
      };
    }), owner.user.id);
    expect(tersimpan).toEqual([outlet[0].id]);
    await expect(perangkat.getByRole("heading", { name: "Antrean offline · 1", exact: true })).toBeVisible();
    await expect(perangkat.getByText("CheckPoint untuk lokasi ini sudah tercatat hari itu.", { exact: true })).toBeVisible();
    await expect(benturan).toHaveCount(2);
    await expect(sinkron).toHaveCount(1);
    await perangkat.getByRole("tab", { name: "Pantau", exact: true }).click();
    await expect(benturan).toHaveCount(2);
    await sinkron.click();
    const rincian = perangkat.getByRole("dialog", { name: namaTujuan(1), exact: true });
    await expect(rincian.getByText("Izin lokasi ditolak pada uji", { exact: true })).toBeVisible();
    await rincian.getByRole("button", { name: "Siapkan foto bukti" }).click();
    const tautan = await rincian.getByRole("link", { name: "Buka foto bukti", exact: true }).getAttribute("href");
    expect(Boolean(tautan) && (await perangkat.request.get(tautan!)).ok()).toBe(true);
    const catatan = JSON.parse(sqlP91(`select jsonb_agg(jsonb_build_object('id',c.id,'pelaku',c.pelaku,'foto',exists(
        select from storage.objects o where o.bucket_id='hrd-logistik' and o.name=c.foto and split_part(o.name,'/',1)=c.pelaku::text
      )) order by c.outlet_id) from hrd.log_checkpoint c, fixture
      where c.outlet_id in (select a->>'id' from jsonb_array_elements(d->'outlet') a)`, fixture));
    expect(catatan).toEqual([{ id: resmi.id, pelaku: logistik.user.id, foto: true },
      { id: sukses.id, pelaku: owner.user.id, foto: true }]);

    await pelakuLain.reload();
    await pelakuLain.getByRole("tab", { name: "Pantau", exact: true }).click();
    const pantauLain = pelakuLain.getByRole("region", { name: judul, exact: true });
    await expect(pantauLain.getByRole("button", { name: namaTujuan(0), exact: true })).toHaveCount(1);
    await pantauLain.getByRole("button", { name: namaTujuan(1), exact: true }).click();
    const detailLain = pelakuLain.getByRole("dialog", { name: namaTujuan(1), exact: true });
    await expect(detailLain.getByRole("button", { name: "Siapkan foto bukti" })).toHaveCount(0);
    await expect(detailLain.getByText("Catatan yang berhasil disinkronkan", { exact: true })).toHaveCount(0);
  } finally {
    await Promise.all([perangkat, pelakuLain].map((page) => page.context().close()));
    try {
      if (pasangLuarJadwal) sqlP91(`delete from hrd.rute_pengecualian e using fixture
        where e.tanggal=(now() at time zone 'Asia/Jakarta')::date and e.keterangan=d->>'kunci'`, { kunci: kunciLuarJadwal });
      // Bersihkan hanya catatan dan lokasi dengan ID fixture ini.
      sqlP91(`delete from hrd.log_checkpoint t using fixture where t.outlet_id
        in (select a->>'id' from jsonb_array_elements(d->'outlet') a)`, fixture);
      for (const tabel of ["titik_logistik", "outlet"]) {
        sqlP91(`delete from hrd.${tabel} t using fixture where t.${tabel === "outlet" ? "id" : "outlet_id"}
          in (select a->>'id' from jsonb_array_elements(d->'outlet') a)`, fixture);
      }
    } finally {
      if (lepasKunci) await lepasKunci();
    }
  }
});
