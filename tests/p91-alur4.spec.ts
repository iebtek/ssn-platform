import { buktiVisualP91 } from "./p91-bukti-visual";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { fotoP91, sqlP91 } from "./p91-lokal";

const laporan = "/outlet/lapor-kerusakan/";
const checkpoint = "/head-office/checkpoint/";
const rute = "/head-office/atur-rute/";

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
    await expect(page.getByRole("button", { name: "Simpan", exact: true })).toBeDisabled();
    await expect(page.locator("label").filter({ hasText: /^Outlet$/ })).toBeVisible();
    await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
    await page.getByRole("option", { name: "Kaliombo", exact: true }).click();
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
    await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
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
    await page.goto(checkpoint);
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
    await expect(page.getByRole("link", { name: "Atur rute", exact: true })).toBeVisible();
    await expect(page.getByText("0 dari 0", { exact: false })).toHaveCount(0);
    await gambar(page, info, "checkpoint-tanpa-jadwal");
    await page.getByRole("button", { name: "Catat di luar jadwal" }).click();
    await expect(page.getByText("Perlu dicek", { exact: true })).toBeVisible();
    await page.getByLabel("Foto tiba", { exact: true }).setInputFiles({ name: "p91-uji.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") });
    await page.getByLabel("Keterangan (wajib)").fill("Antar sintetis di luar jadwal");
    await page.getByRole("button", { name: "Catat tiba", exact: true }).click();
    const alasan = page.getByRole("dialog", { name: "Lokasi tidak terbaca", exact: true });
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeDisabled();
    await alasan.getByLabel("Alasan lokasi").fill("Izin lokasi ditolak");
    await expect(alasan.getByRole("button", { name: "Kirim", exact: true })).toBeEnabled();
    await gambar(page, info, "checkpoint-alasan-lokasi");
  });
});

test("Owner mencatat tiba dan mengirim bukti serta alasan GPS ke Supabase lokal", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const akun = await sesiUji("qa-p91-tiba-" + kode, "owner", true);
  const outlet = { id: "P91-" + kode, nama: "Outlet uji " + kode };
  sqlP91("insert into hrd.outlet(id,nama) select d->>'id',d->>'nama' from fixture", outlet);
  sqlP91("insert into hrd.titik_logistik(outlet_id,lintang,bujur,radius_meter) select d->>'id',0,0,100 from fixture", outlet);
  const page = await browser.newPage({ ...info.project.use, storageState: storageUji(akun) });
  try {
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_sukses, gagal) => gagal?.({
        code: 1, message: "GPS uji", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3,
      });
    });
    await page.route("**/rpc/hrd_checkpoint_hari", async (route) => {
      const respons = await route.fetch();
      if (!respons.ok()) return route.fulfill({ response: respons });
      const data = await respons.json();
      await route.fulfill({ response: respons, json: {
        ...data, rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" },
      } });
    });
    await page.goto(checkpoint);
    await expect(page.getByRole("heading", { name: "Checkpoint Logistik" })).toBeVisible();
    const luarRute = page.getByRole("button", { name: "Catat di luar jadwal", exact: true });
    await expect(page.getByRole("combobox", { name: "Outlet tujuan" }).or(luarRute).first()).toBeVisible();
    if (await luarRute.isVisible()) await luarRute.click();
    await page.getByRole("combobox", { name: "Outlet tujuan" }).click();
    await page.getByRole("option", { name: outlet.id + "-" + outlet.nama, exact: true }).click();
    await page.getByLabel("Foto tiba", { exact: true }).setInputFiles(fotoP91);
    await page.getByLabel("Keterangan (wajib)").fill("Pengantaran di luar jadwal untuk uji");
    await page.getByRole("button", { name: "Catat tiba", exact: true }).click();
    const alasan = page.getByRole("dialog", { name: "Lokasi tidak terbaca" });
    const kirim = alasan.getByRole("button", { name: "Kirim", exact: true });
    await expect(kirim).toBeDisabled();
    await alasan.getByLabel("Alasan lokasi").fill("Izin lokasi ditolak pada uji");
    const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_catat_checkpoint"), kirim.click()]);
    expect(respons.ok()).toBe(true);
    await expect(page.getByRole("region", { name: "Di luar jadwal hari ini", exact: true })
      .getByRole("button", { name: outlet.id + "-" + outlet.nama, exact: true })).toContainText("Perlu dicek");
    await page.reload();
    await expect(page.getByRole("region", { name: "Di luar jadwal hari ini", exact: true }))
      .not.toContainText("0 dari 0");
    await page.getByRole("tab", { name: "Pantau", exact: true }).click();
    await expect(page.getByRole("region", { name: "Di luar jadwal hari ini", exact: true })
      .getByRole("button", { name: outlet.id + "-" + outlet.nama, exact: true })).toContainText("Perlu dicek");
    const data = JSON.parse(sqlP91(`select json_build_object('pelaku',c.pelaku,'status',hrd.status_checkpoint(c),
      'alasan',c.alasan_lokasi,'foto_tersimpan',exists(select from storage.objects o
        where o.bucket_id='hrd-logistik' and o.name=c.foto and split_part(o.name,'/',1)=c.pelaku::text))
      from hrd.log_checkpoint c, fixture where c.outlet_id=d->>'id'`, outlet));
    expect(data).toEqual({ pelaku: akun.user.id, status: "Perlu dicek", alasan: "Izin lokasi ditolak pada uji", foto_tersimpan: true });
    const namaTujuan = outlet.id + "-" + outlet.nama;
    await page.getByRole("region", { name: "Di luar jadwal hari ini", exact: true })
      .getByRole("button", { name: namaTujuan, exact: true }).click();
    const rincian = page.getByRole("dialog", { name: namaTujuan, exact: true });
    await expect(rincian.getByText("Izin lokasi ditolak pada uji", { exact: true })).toBeVisible();
    await rincian.getByRole("button", { name: "Siapkan foto bukti" }).click();
    const tautan = await rincian.getByRole("link", { name: "Buka foto bukti", exact: true }).getAttribute("href");
    expect(Boolean(tautan) && (await page.request.get(tautan!)).ok()).toBe(true);
  } finally {
    // Akun dan catatan uji tinggal di jalur lokal. Keluarkan titik sintetis dari daftar aktif.
    sqlP91("update hrd.outlet set aktif=false from fixture where id=d->>'id'", outlet);
    await page.context().close();
  }
});
