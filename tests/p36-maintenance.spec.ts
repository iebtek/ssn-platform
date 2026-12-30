import { buktiVisualP91 } from "./p91-bukti-visual";
import { buktiP45 } from "./p45-bukti";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { periksaStatusKanan } from "./status-kanan";

test.use({ actionTimeout: 10_000 });

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64");

async function crew(outlet: string) {
  const lane = portJalur();
  if (!lane.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + lane.api)
    throw new Error("Fixture Maintenance memerlukan DB lokal.");
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p36-crew-" + kode, "inventory", true);
  const uid = String(sesi.user.id);
  if (!/^[a-f0-9-]{36}$/.test(uid) || !["03", "04"].includes(outlet)) throw new Error("Fixture akun salah.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + lane.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `begin;
      update public.undangan u set peran='crew' from public.profil p where p.id='${uid}' and p.undangan_id=u.id;
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
        values ('P36-${kode}','${outlet}','Crew contoh','Staff',true,'${uid}');
      commit;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
  sesi.user.user_metadata.full_name = "Crew contoh";
  return sesi;
}

const laporan = "/outlet/lapor-kerusakan/";
const maintenance = "/head-office/maintenance/";
const tugas = "/head-office/tugas-maintenance/";
const foto = { name: "foto-uji.png", mimeType: "image/png", buffer: png };
const heading = (page: Page, teks: string | RegExp) => page.getByRole("heading", { name: teks, exact: typeof teks === "string" });
async function pilih(page: Page, label: string, nilai: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: nilai, exact: true }).click();
}

test("P36 · Crew lapor, Manager validasi, Logistik draf dan selesai, kembali, lalu sesuai", async ({ browser, baseURL }, info) => {
  const kode = randomUUID().slice(0, 8);
  const aset = "Kompor uji " + kode;
  const sesi = await Promise.all([
    crew("03"), crew("04"), sesiUji("qa-p36-pengelola-" + kode, "manager", true),
    sesiUji("qa-p36-logistik-" + kode, "logistik", true),
  ]);
  const contexts = await Promise.all(sesi.map((s) => browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(s) })));
  const [pelapor, beda, man, teknisi] = await Promise.all(contexts.map((c) => c.newPage()));
  // Status laporan dari tes paralel tidak ikut menentukan bentuk aksi baris.
  await man.route("**/rest/v1/rpc/hrd_daftar_maintenance", async (rute) => {
    const response = await rute.fetch();
    if (!response.ok()) return rute.fulfill({ response });
    const data = await response.json();
    await rute.fulfill({ response, json: { ...data, laporan: data.laporan.filter((r: { aset: string }) => r.aset === aset) } });
  });
  async function gambar(page: Page, nama: string) {
    if (["mtKartuValidasi","mtDet1","mtTugas","mtDet3","mtKartuTutup","mtDet4","mtDet2"].includes(nama))
      await buktiVisualP91(page, info, nama);
    const folder = process.env.P36_GAMBAR;
    if (!folder || !info.project.name.startsWith("chromium")) return;
    await mkdir(folder, { recursive: true });
    const viewport = page.viewportSize()!;
    const tambahan = await page.evaluate(() => {
      const isi = document.querySelector("main > .overflow-y-auto");
      return isi ? isi.scrollHeight - isi.clientHeight : 0;
    });
    try {
      // Panjangkan bingkai untuk bukti formulir tanpa mengubah lebar atau memotong judul.
      if (tambahan > 0) await page.setViewportSize({ ...viewport, height: viewport.height + tambahan });
      await page.screenshot({ path: folder + "/" + nama + "-" + viewport.width + ".png", animations: "disabled",
        style: "[data-sonner-toaster] { visibility:hidden }" });
    } finally {
      if (tambahan > 0) await page.setViewportSize(viewport);
    }
  }
  try {
    await pelapor.goto(laporan);
    await expect(heading(pelapor, "Lapor kerusakan")).toBeVisible();
    // Tunggu daftar awal siap agar respons yang ditangkap berasal dari penyegaran setelah simpan.
    const laporanOutlet = pelapor.getByRole("table", { name: "Laporan outlet ini" });
    await expect(laporanOutlet).toBeVisible();
    await expect(laporanOutlet).not.toHaveAttribute("aria-busy", "true");
    const filterOutlet = pelapor.getByRole("button", { name: "Filter Outlet", exact: true });
    await expect(filterOutlet).toContainText("Kaliombo");
    await filterOutlet.click();
    const opsiOutlet = pelapor.getByRole("dialog", { name: "Outlet", exact: true });
    await expect(opsiOutlet.getByRole("option")).toHaveCount(1);
    await opsiOutlet.getByRole("option", { name: "Kaliombo", exact: true }).click();
    await pelapor.getByRole("main").locator("header").getByRole("button", { name: "Lapor kerusakan", exact: true }).click();
    const dialogLapor = pelapor.getByRole("dialog", { name: "Lapor kerusakan", exact: true });
    await expect(dialogLapor.getByRole("combobox", { name: "Lokasi kerusakan" })).toContainText("Kaliombo");
    await pilih(pelapor, "Lokasi kerusakan", "Kendaraan");
    await expect(dialogLapor.getByRole("combobox", { name: "Lokasi kerusakan" })).toContainText("Kendaraan");
    await pilih(pelapor, "Lokasi kerusakan", "Kaliombo");
    await expect(dialogLapor.getByRole("combobox", { name: "Lokasi kerusakan" })).toContainText("Kaliombo");
    await pelapor.getByLabel("Nama aset").fill(aset);
    await pelapor.getByLabel("Deskripsi").fill("Api kecil dan regulator perlu diperiksa.");
    await pelapor.getByLabel("Pilih foto", { exact: true }).setInputFiles(foto);
    await gambar(pelapor, "lapor");
    const simpanLaporan = pelapor.getByRole("dialog", { name: "Lapor kerusakan" }).getByRole("button", { name: "Simpan", exact: true });
    const [daftarLaporanRespons] = await Promise.all([
      pelapor.waitForResponse("**/rest/v1/rpc/hrd_daftar_maintenance"),
      pelapor.waitForResponse("**/rest/v1/rpc/hrd_lapor_kerusakan").then((respons) => {
        expect(respons.ok(), "Laporan berhasil disimpan lewat RPC").toBe(true);
      }),
      simpanLaporan.click(),
    ]);
    expect(daftarLaporanRespons.ok(), "Daftar dimuat ulang setelah simpan").toBe(true);
    await expect(pelapor.getByText("Laporan kerusakan tersimpan.", { exact: true })).toBeVisible();
    const row = laporanOutlet.getByRole("row").filter({ hasText: aset });
    await expect(row).toContainText("Perlu validasi");
    const nomor = (await row.getByRole("cell").first().innerText()).trim();
    await beda.goto(laporan);
    await expect(beda.getByRole("table", { name: "Laporan outlet ini" })).not.toHaveAttribute("aria-busy", "true");
    await expect(beda.getByRole("row").filter({ hasText: aset })).toHaveCount(0);
    await beda.goto(maintenance);
    await expect(heading(beda, "Halaman ini bukan untuk peranmu")).toBeVisible();

    await man.goto(maintenance);
    await man.getByRole("button", { name: /^Pengumuman, [1-9]\d* belum dibaca$/ }).click();
    const lonceng = man.getByRole("dialog", { name: "Pengumuman" });
    const pemberitahuan = lonceng.getByRole("link", { name: /Laporan kerusakan baru/ })
      .filter({ hasText: nomor });
    await expect(pemberitahuan).toHaveAttribute("href", /laporan=.*pemberitahuan=/);
    const idPesan = new URL((await pemberitahuan.getAttribute("href"))!, baseURL).searchParams.get("pemberitahuan");
    const [dibaca] = await Promise.all([
      man.waitForResponse((r) => r.url().endsWith("/rpc/hrd_baca_pemberitahuan")),
      pemberitahuan.click(),
    ]);
    expect(dibaca.request().postDataJSON()).toEqual({ id: idPesan });
    expect(dibaca.ok()).toBe(true);
    await expect(heading(man, nomor + " · " + aset)).toBeVisible();
    await man.getByRole("link", { name: "Kembali ke Maintenance" }).click();
    await expect(man.getByRole("table", { name: "Maintenance", exact: true }).getByRole("row").filter({ hasText: aset })).toBeVisible();
    await man.getByRole("tab", { name: /Perlu validasi/ }).click();
    await man.getByRole("button", { name: "Buka atau tutup Perlu validasi" }).click();
    const tabelValidasi = man.getByRole("table", { name: "Perlu validasi Maintenance" });
    await expect(tabelValidasi).toBeVisible();
    await gambar(man, "mtKartuValidasi");
    const barisLaporan = man.getByRole("table", { name: "Maintenance", exact: true }).getByRole("row").filter({ hasText: nomor });
    await expect(barisLaporan.getByRole("button", { name: "Aksi " + nomor, exact: true })).toHaveCount(0);
    await barisLaporan.getByRole("button", { name: "Validasi " + nomor, exact: true }).click();
    await expect(heading(man, nomor + " · " + aset)).toBeVisible();
    await man.getByRole("region", { name: "Foto laporan" }).getByRole("button", { name: "Foto 1" }).click();
    const bukti = man.getByRole("dialog", { name: "Foto laporan" });
    await expect(bukti.getByRole("img", { name: "Foto laporan" })).toBeVisible();
    await expect.poll(() => bukti.getByRole("img", { name: "Foto laporan", exact: true }).evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await man.keyboard.press("Escape");
    await pilih(man, "Tingkat", "Sedang");
    await man.getByRole("radio", { name: "Sendiri", exact: true }).check();
    await man.locator("#tanggal-maintenance").click();
    const kalender = man.getByRole("region", { name: /\w+ \d{4}/ }).filter({ has: man.getByRole("button", { name: /\d{4}$/ }) });
    await kalender.getByRole("button", { name: /\d{4}$/ }).first().click();
    await expect(man.getByLabel("Jam jatuh tempo")).toHaveCount(0);
    const nominalManual = man.getByLabel("Nominal manual (Rp)");
    await nominalManual.fill("60.000");
    const simpan = man.getByRole("region", { name: "Aksi validasi" }).getByRole("button", { name: "Validasi", exact: true });
    await expect(simpan).toBeDisabled();
    await man.getByLabel("Catatan validasi").fill("Penyesuaian volume pekerjaan.");
    await nominalManual.fill("2147483648");
    const galatNominal = man.getByRole("alert").filter({ hasText: "Nominal tidak valid." });
    await expect(galatNominal).toBeVisible();
    await expect(simpan).toBeDisabled();
    await nominalManual.fill("60.000");
    await expect(galatNominal).toHaveCount(0);
    await expect(simpan).toBeEnabled();
    await gambar(man, "mtDet1");
    await simpan.click();
    await expect(man.getByText("Validasi laporan tersimpan.", { exact: true })).toBeVisible();

    const daftarTugas = () => teknisi.getByRole("table", { name: "Tugas maintenance", exact: true });
    const kerjakan = () => daftarTugas().getByRole("button", { name: "Kerjakan " + nomor, exact: true });
    await teknisi.goto(tugas);
    await teknisi.getByRole("button", { name: "Buka atau tutup Perlu dikerjakan" }).click();
    await gambar(teknisi, "mtTugas");
    await kerjakan().click();
    await expect(heading(teknisi, "Tugas maintenance")).toBeVisible();
    await expect(teknisi.getByRole("button", { name: "Mulai", exact: true })).toHaveCount(0);
    await gambar(teknisi, "mtDet0");
    await teknisi.getByLabel("Pilih foto", { exact: true }).setInputFiles(foto);
    await teknisi.getByLabel("Catatan pengerjaan").fill("Regulator diganti.");
    await teknisi.getByRole("button", { name: "Batal", exact: true }).click();
    await teknisi.getByRole("alertdialog", { name: "Buang perubahan?" }).getByRole("button", { name: "Lanjut mengubah" }).click();
    await expect(teknisi.getByLabel("Catatan pengerjaan")).toHaveValue("Regulator diganti.");
    await teknisi.getByRole("button", { name: "Simpan draf", exact: true }).click();
    await expect(teknisi.getByText("Draf pengerjaan tersimpan.", { exact: true })).toBeVisible();
    await kerjakan().click();
    await expect(teknisi.getByText("Ditangani", { exact: true })).toBeVisible();
    await gambar(teknisi, "mtDet3");
    await teknisi.getByRole("button", { name: "Selesai", exact: true }).click();
    await expect(teknisi.getByText("Pengerjaan selesai dan menunggu verifikasi.")).toBeVisible();

    await man.reload();
    const tabel = man.getByRole("table", { name: "Maintenance", exact: true });
    const centang = tabel.getByRole("checkbox", { name: "Pilih " + nomor, exact: true });
    await expect(centang).toHaveCount(0);
    await man.getByRole("tab", { name: /Perlu verifikasi/ }).click();
    const tombolRingkas = man.getByRole("button", { name: "Buka atau tutup Perlu verifikasi" }).first();
    await expect(tombolRingkas).toHaveAttribute("aria-expanded", "false");
    await gambar(man, "mtKartuTutup");
    await tombolRingkas.click();
    const ringkas = man.getByRole("table", { name: "Perlu verifikasi Maintenance", exact: true });
    if (man.viewportSize()!.width === 360) {
      await periksaStatusKanan(ringkas);
      await expect(ringkas.getByRole("columnheader").last()).toHaveText("Aksi");
      const ukuran = await ringkas.evaluate((el) => {
        const area = el.closest('[role="region"]')!;
        const sel = el.querySelectorAll("tbody tr:first-child td");
        const awal = sel[0].getBoundingClientRect().left;
        const akhir = sel[sel.length-1].getBoundingClientRect().right;
        area.scrollLeft = area.scrollWidth;
        const hasil = [area.scrollLeft, sel[0].getBoundingClientRect().left - awal, sel[sel.length-1].getBoundingClientRect().right - akhir];
        return hasil;
      });
      expect(ukuran[0]).toBeGreaterThan(0);
      expect(Math.abs(ukuran[1])).toBeLessThanOrEqual(1);
      expect(Math.abs(ukuran[2])).toBeLessThanOrEqual(1);
      await gambar(man, "mtKartuVerifikasi-geser");
      await ringkas.evaluate((el) => { el.closest('[role="region"]')!.scrollLeft = 0; });
    }
    await gambar(man, "mtValidasi");
    await tabel.getByRole("button", { name: "Aksi " + nomor, exact: true }).click();
    await man.getByRole("menuitem", { name: "Belum sesuai", exact: true }).click();
    const tolak = man.getByRole("dialog", { name: /Belum sesuai/ });
    await expect(tolak.getByRole("button", { name: "Belum sesuai", exact: true })).toBeDisabled();
    await tolak.getByLabel("Alasan").fill("Uji kembali sambungan.");
    await gambar(man, "mtTolak");
    await tolak.getByRole("button", { name: "Belum sesuai", exact: true }).click();
    await expect(man.getByText("Laporan dikembalikan ke pelaksana.")).toBeVisible();

    await teknisi.reload();
    await kerjakan().click();
    await expect(teknisi.getByText(/Belum sesuai · Uji kembali sambungan/)).toBeVisible();
    await gambar(teknisi, "mtDet4");
    await teknisi.getByLabel("Catatan pengerjaan").fill("Sambungan sudah diuji kembali.");
    await teknisi.getByRole("button", { name: "Selesai", exact: true }).click();
    await expect(teknisi.getByText("Pengerjaan selesai dan menunggu verifikasi.")).toBeVisible();

    await man.reload();
    await tabel.getByRole("button", { name: "Aksi " + nomor, exact: true }).click();
    await expect(man.getByRole("menuitem")).toHaveText(["Belum sesuai", "Sesuai", "Lihat"]);
    await buktiP45(man, "maintenance");
    await man.getByRole("menuitem", { name: "Lihat", exact: true }).click();
    await expect(heading(man, nomor + " · " + aset)).toBeVisible();
    const hasil = man.locator('[data-slot="card"]').filter({ has: heading(man, "Hasil pengerjaan") });
    const informasi = man.locator('[data-slot="card"]').filter({ has: heading(man, "Informasi laporan") });
    await expect(hasil.locator("dt")).toHaveText(["Mulai", "Selesai"]);
    await expect(informasi.locator("dt").filter({ hasText: /^(Mulai|Selesai)$/ })).toHaveCount(0);
    await gambar(man, "mtDet2");
    await man.getByRole("button", { name: "Sesuai", exact: true }).click();
    const setuju = man.getByRole("dialog", { name: "Sesuai · 1 laporan" });
    await expect(setuju.getByText("Tandai hasil kerja ini sebagai terverifikasi.", { exact: true })).toBeVisible();
    await buktiVisualP91(man, info, "maintenance-satu-laporan", setuju);
    await setuju.getByRole("button", { name: "Sesuai", exact: true }).click();
    await expect(man.getByText("Verifikasi tersimpan.")).toBeVisible();
    await expect(tabel.getByRole("row").filter({ hasText: aset })).toContainText("Terverifikasi");
    await teknisi.reload();
    const tunjangan = teknisi.getByRole("tab", { name: /^Tunjangan/ });
    await tunjangan.click();
    const rincianTunjangan = teknisi.getByRole("button", { name: /^Buka atau tutup Tunjangan / });
    await expect(rincianTunjangan).toBeVisible();
    await rincianTunjangan.click();
    const rincian = teknisi.getByRole("table", { name: "Rincian tunjangan Maintenance", exact: true });
    const laporanTerlambat = rincian.getByRole("row").filter({ hasText: nomor });
    await expect(laporanTerlambat.getByRole("cell", { name: /^Rp\s?0$/ })).toBeVisible();
    await expect(laporanTerlambat).toContainText("Lewat SLA");
    await gambar(teknisi, "mtTunjangan");
    await expect(barisLaporan.getByRole("button", { name: "Aksi " + nomor, exact: true })).toHaveCount(0);
    await barisLaporan.getByRole("button", { name: "Lihat " + nomor, exact: true }).click();
    await man.getByRole("button", { name: "Koreksi", exact: true }).click();
    const koreksi = man.getByRole("dialog", { name: /Koreksi/ });
    await pilih(man, "Status akhir", "Selesai");
    await koreksi.getByLabel("Alasan").fill("Koreksi contoh untuk audit.");
    await gambar(man, "mtKoreksi");
    await koreksi.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(man.getByText("Koreksi tersimpan.")).toBeVisible();
  } finally {
    try { await man.unrouteAll({ behavior: "wait" }); }
    finally { await Promise.allSettled(contexts.map((c) => c.close())); }
  }
});

test("P91 · tabel Maintenance tanpa centang saat memuat dan setelah selesai", async ({ page }) => {
  const tahan = Promise.withResolvers<void>();
  const terlihat = Promise.withResolvers<void>();
  await page.route("**/rest/v1/rpc/hrd_daftar_maintenance", async (r) => {
    terlihat.resolve();
    await tahan.promise;
    await r.fulfill({ json: { sekarang: new Date().toISOString(), outlet: null, aturan: null, bulan: [], laporan: [] } });
  });
  try {
    await page.goto(maintenance);
    await terlihat.promise;
    const tabel = page.getByRole("table", { name: "Maintenance", exact: true });
    await expect(tabel).toHaveAttribute("tabindex", "0");
    await tabel.focus();
    await expect(tabel).toBeFocused();
    await expect(tabel.getByRole("checkbox")).toHaveCount(0);
    tahan.resolve();
    await expect(tabel).toHaveAttribute("tabindex", "0");
    await expect(tabel.getByRole("checkbox")).toHaveCount(0);
  } finally {
    tahan.resolve();
  }
});
