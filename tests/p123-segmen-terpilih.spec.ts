import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { klikAksiBilah } from "./bilah-aksi";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { sqlP91 } from "./p91-lokal";
import { pilihTanggal } from "./pilih-tanggal";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

const tema = [
  { nama: "terang", aktif: "rgb(10, 10, 10)", teks: "rgb(255, 255, 255)" },
  { nama: "gelap", aktif: "rgb(250, 250, 250)", teks: "rgb(10, 10, 10)" },
];

function luminans(warna: string) {
  const kanal = warna.match(/\d+/g)?.map(Number);
  expect(kanal).toHaveLength(3);
  return kanal!.reduce((total, nilai, i) => {
    const s = nilai / 255;
    return total + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }, 0);
}

function kontras(a: string, b: string) {
  const [gelap, terang] = [luminans(a), luminans(b)].sort((x, y) => x - y);
  return (terang + 0.05) / (gelap + 0.05);
}

async function latarAktual(item: Locator) {
  return item.evaluate((el) => {
    for (let wadah: Element | null = el; wadah; wadah = wadah.parentElement) {
      const latar = getComputedStyle(wadah).backgroundColor;
      if (latar !== "rgba(0, 0, 0, 0)" && latar !== "transparent") return latar;
    }
    return getComputedStyle(document.body).backgroundColor;
  });
}

async function warnaTerhitung(item: Locator, properti: "backgroundColor" | "color") {
  return item.evaluate((el, properti) => {
    const warna = getComputedStyle(el)[properti];
    const gambar = document.createElement("canvas").getContext("2d")!;
    gambar.fillStyle = getComputedStyle(el).getPropertyValue("--background").trim();
    gambar.fillRect(0, 0, 1, 1);
    gambar.fillStyle = warna;
    gambar.fillRect(0, 0, 1, 1);
    return "rgb(" + Array.from(gambar.getImageData(0, 0, 1, 1).data).slice(0, 3).join(", ") + ")";
  }, properti);
}

async function cekSegmen(page: Page, nama: string, aktif: Locator, biasa: Locator, kartu = false) {
  const viewport = page.viewportSize()!;
  const tinggi = viewport.width === 360 ? 800 : 720;
  await page.setViewportSize({ width: viewport.width, height: tinggi });
  await aktif.scrollIntoViewIfNeeded();
  for (const { nama: mode, aktif: latar, teks } of tema) {
    await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), mode === "gelap");
    await expect(aktif).toBeChecked();
    await expect(biasa).not.toBeChecked();
    await expect(aktif.locator("[data-tanda-pilihan]")).toBeVisible();
    const latarBiasa = await latarAktual(biasa);
    if (kartu) {
      await expect(aktif).toHaveAttribute("data-bentuk", "kartu");
      await expect(aktif).toHaveCSS("box-shadow", /inset/);
      await expect(aktif.locator("strong")).toHaveCSS("color", latar);
      const warnaKartu = await warnaTerhitung(aktif, "backgroundColor");
      expect(warnaKartu).not.toBe(latar);
      expect(warnaKartu).not.toBe(latarBiasa);
      for (const item of [aktif.locator("strong"), aktif.locator("[data-keterangan-pilihan]")]) {
        expect(kontras(await warnaTerhitung(item, "color"), warnaKartu)).toBeGreaterThanOrEqual(4.5);
      }
      const ukuran = await aktif.locator("..").getByRole("radio").evaluateAll((elemen) =>
        elemen.map((el) => el.getBoundingClientRect().height));
      expect(new Set(ukuran).size).toBe(1);
      expect(ukuran[0]).toBeGreaterThanOrEqual(72);
    } else {
      await expect(aktif).toHaveCSS("background-color", latar);
      await expect(aktif).toHaveCSS("color", teks);
      await expect(aktif).toHaveCSS("height", "36px");
      expect(kontras(latar, teks)).toBeGreaterThanOrEqual(4.5);
      expect(kontras(latar, latarBiasa)).toBeGreaterThanOrEqual(3);
    }
    if ((process.env.P123_GAMBAR || process.env.P127_GAMBAR) && page.context().browser()?.browserType().name() === "chromium") {
      const folder = process.env.P127_GAMBAR || "docs/modul/ui/qa-screenshot/P123";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: `${folder}/${nama}-${viewport.width}x${tinggi}-${mode}.png`, animations: "disabled", scale: "css" });
    }
  }
}

async function pemasok() {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p123-" + kode, "owner", true);
  const { rpc } = aksesProduksi(sesi.access_token);
  const nama = "Supplier P123 " + kode;
  const id = await rpc<string>("ck_simpan_supplier", { nama, telepon: "uji", termin_hari: 0 });
  return { kode, id, nama, rpc };
}

const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (rute) => rute.fulfill({ json }));

test("P123 · Supplier memakai warna terpusat setelah pilihan dipindah", async ({ page }) => {
  const supplier = await pemasok();
  await page.goto("/central-kitchen/supplier/");
  await page.getByRole("searchbox", { name: "Cari", exact: true }).fill(supplier.nama);
  await page.getByRole("row").filter({ hasText: supplier.nama }).getByRole("button", { name: /Ubah/ }).click();
  const grup = page.getByRole("radiogroup", { name: "Termin pembayaran" });
  const tiga = grup.getByRole("radio", { name: "3 hari", exact: true });
  const tunai = grup.getByRole("radio", { name: "Tunai", exact: true });
  await tiga.click();
  await page.mouse.move(0, 0);
  await cekSegmen(page, "supplier-termin", tiga, tunai);
  await tiga.hover();
  await expect(tiga).toHaveCSS("background-color", tema[1].aktif);
  await expect(tiga).toHaveCSS("color", tema[1].teks);
  await tunai.click();
  await page.mouse.move(0, 0);
  await expect(tunai).toBeChecked();
  await expect(tunai).toHaveCSS("background-color", tema[1].aktif);
  await expect(tiga).not.toBeChecked();
  expect(await latarAktual(tiga)).not.toBe(tema[1].aktif);
});

test("P123 · PO berpindah Otomatis dan Manual dengan fokus keyboard", async ({ page }) => {
  const { kode, id, rpc } = await pemasok();
  const bahan = await rpc<string>("ck_simpan_bahan", { nama: "Bahan P123 " + kode, sku: "UJI-P123-" + kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const po = await rpc<{ id: string }>("ck_simpan_po", { tanggal: hariProduksi, supplier_id: id, draf: true,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }] });
  await page.goto("/central-kitchen/purchase-order/?id=" + po.id);
  await klikAksiBilah(page, "Ubah");
  const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
  await panel.getByRole("switch", { name: "Diambil tim Logistik" }).click();
  const otomatis = panel.getByRole("radio", { name: "Otomatis" });
  const manual = panel.getByRole("radio", { name: "Manual" });
  await otomatis.click();
  await page.mouse.move(0, 0);
  await cekSegmen(page, "po-pengambilan", otomatis, manual);
  await page.keyboard.press("ArrowRight");
  await expect(manual).toBeFocused();
  expect(await manual.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
  expect(await manual.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
  await page.keyboard.press("Space");
  await expect(manual).toBeChecked();
  await expect(manual).toHaveCSS("background-color", tema[1].aktif);
  await expect(otomatis).not.toBeChecked();
  await expect(panel.getByRole("button", { name: "Ambil kapan", exact: true })).toBeVisible();
});

test("P123 · kode warna dialog Dokumen dan Kategori", async ({ page }) => {
  const waktu = "2026-12-09T12:38:00+07:00";
  const kategori = { id: "kategori-p123", nama: "Panduan Contoh", target: "team_outlet", wajib: true,
    langkah: 3, template_spk: false, aktif: true, drive_id: "folder-contoh", sync_pada: waktu };
  const dok = { id: "doc-p123", judul: "Dokumen Contoh", kategori: kategori.nama, kategori_id: kategori.id,
    versi_terbaru_id: "versi-uji", template_spk: false, langkah: 3, target: kategori.target,
    wajib: true, ikut_onboarding: true, dikecualikan: false, sinkron_pada: waktu, berubah: true, status: "Tampil" };
  await rpc(page, "hrd_sumber_dokumen", [kategori]);
  await rpc(page, "hrd_daftar_dokumen", { dokumen: [dok] });
  await rpc(page, "hrd_ringkasan_onboarding", { bacaan_kosong: [], berjalan: [] });
  await page.goto("/head-office/dokumen/");
  await page.getByRole("button", { name: "Atur " + dok.judul }).click();
  const grup = page.getByRole("radiogroup", { name: "Berlaku untuk" });
  const semua = grup.getByRole("radio", { name: "Semua", exact: true });
  const lain = grup.getByRole("radio", { checked: false }).last();
  await semua.click();
  await page.mouse.move(0, 0);
  await cekSegmen(page, "dokumen-ubah", semua, lain);
  if (page.viewportSize()!.width === 360) {
    await page.setViewportSize({ width: 360, height: 520 });
    await grup.scrollIntoViewIfNeeded();
    await expect(semua).toBeInViewport();
    await page.setViewportSize({ width: 360, height: 800 });
  }
  await page.getByRole("dialog").getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("link", { name: "Kelola kategori" }).click();
  await page.getByRole("button", { name: "Tambah kategori" }).click();
  await cekSegmen(page, "kategori-tambah", grup.getByRole("radio", { checked: true }), grup.getByRole("radio", { checked: false }).first());
  await page.getByRole("dialog").getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("button", { name: "Ubah " + kategori.nama }).click();
  await cekSegmen(page, "kategori-ubah", grup.getByRole("radio", { checked: true }), grup.getByRole("radio", { checked: false }).first());
});

async function akunCrew() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P123 hanya memakai Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p123-crew-" + kode, "inventory", true);
  const uid = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(uid)) throw new Error("Fixture Crew tidak valid.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `begin;
      update public.undangan u set peran='crew' from public.profil p where p.id='${uid}' and p.undangan_id=u.id;
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
        values ('P123-${kode.replaceAll("-", "")}','01','Crew Contoh','Staff',true,'${uid}');
      commit;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
  return storageUji(sesi);
}

test("P123 · kartu Jenis dan Alasan Perizinan untuk Crew", async ({ browser }, info) => {
  const context = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await context.newPage();
    await rpc(page, "hrd_m2_konteks", { id: "crew-p123", nama: "Crew Contoh", outlet_id: "01", jabatan: "Staff",
      hari_ini: "2026-12-10", batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, sakit: {}, rekan: [],
      banding: { tanggal: "2026-12-09", masuk: "09:45", pulang: null, bagian_kosong: "pulang",
        bisa_banding_telat: true, fase_banding: "normal", batas_banding: "2026-12-16T16:59:00Z", banding: [] } });
    await page.goto("/outlet/perizinan/");
    const jenis = page.getByRole("radiogroup", { name: "Jenis", exact: true });
    const tidakMasuk = jenis.getByRole("radio", { name: /Tidak masuk/ });
    const lembur = jenis.getByRole("radio", { name: /Lembur/ });
    await expect(jenis.getByRole("radio")).toHaveCount(3);
    await cekSegmen(page, "perizinan-jenis", tidakMasuk, lembur, true);
    const alasan = page.getByRole("radiogroup", { name: "Alasan", exact: true });
    const sakit = alasan.getByRole("radio", { name: "Sakit", exact: true });
    const pribadi = alasan.getByRole("radio", { name: "Izin pribadi", exact: true });
    await pribadi.click();
    await page.mouse.move(0, 0);
    await cekSegmen(page, "perizinan-alasan", pribadi, sakit);
    await expect(page.getByText(/Keadaan darurat masuk Izin pribadi/)).toBeVisible();
    await lembur.click();
    await expect(lembur).toBeChecked();
    await expect(lembur.locator("[data-tanda-pilihan]")).toHaveCount(1);
    await expect(tidakMasuk).not.toBeChecked();
    await expect(alasan).toHaveCount(0);

    await page.goto("/outlet/banding/");
    await pilihTanggal(page, "2026-12-09", "Tanggal");
    const lupa = jenis.getByRole("radio", { name: /Tidak absen/ });
    const telat = jenis.getByRole("radio", { name: /Telat/ });
    await expect(jenis.getByRole("radio")).toHaveCount(2);
    await cekSegmen(page, "banding-jenis", lupa, telat, true);
    await telat.click();
    await expect(telat).toBeChecked();
    await page.goto("/outlet/banding/?dari=riwayat&tanggal=2026-12-09&rincian=telat");
    await expect(telat).toBeDisabled();
    await expect(lupa).toBeDisabled();
    await expect(telat).toHaveCSS("opacity", "1");
    await expect(page.getByText("Terkunci", { exact: true })).toBeVisible();
    await cekSegmen(page, "banding-rujukan", telat, lupa, true);
  } finally {
    await context.close();
  }
});

test.describe("P123 · Maintenance sebagai Manager", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

  test("warna tema saat validasi laporan", async ({ page }) => {
    const waktu = "2026-12-14T04:00:00Z";
    const laporan = { id: "p123-maintenance", nomor: "KR-UJI-P123", aset: "Peralatan uji",
      outlet_id: "01", outlet: "Outlet uji", lokasi: "Outlet", dibuat: waktu, status: "Perlu validasi",
      validasi: null, tingkat: null, pelaksana: null, nominal: null, jatuh_tempo: null, revisi: 0, foto: [], riwayat: [] };
    await rpc(page, "hrd_daftar_maintenance", {
      sekarang: waktu, outlet: "01", bulan: [], aturan: { tarif: {}, maks_pokok: 0, pembulatan: 1000 }, laporan: [laporan],
    });
    await rpc(page, "hrd_detail_maintenance", laporan);
    await page.goto("/head-office/maintenance/");
    const tabel = page.getByRole("table", { name: "Maintenance", exact: true });
    await tabel.getByRole("button", { name: "Validasi " + laporan.nomor, exact: true }).click();
    const grup = page.getByRole("radiogroup", { name: "Pelaksana" });
    const sendiri = grup.getByRole("radio", { name: "Sendiri", exact: true });
    const opsiLain = grup.getByRole("radio", { checked: false }).first();
    await sendiri.click();
    await page.mouse.move(0, 0);
    await cekSegmen(page, "maintenance-pelaksana", sendiri, opsiLain);
  });
});

test("P123 · dua segmen di dialog Laporan Checkpoint", async ({ page }) => {
  const tanggal = "2026-12-10";
  const waktu = tanggal + "T04:00:00Z";
  const bulan = "2026-12-01";
  await rpc(page, "hrd_laporan_checkpoint", { bulan, bulan_ini: bulan, bulan_tersedia: [bulan], boleh_sampling: true,
    baris: [{ id: "p123-tiba", tanggal, jenis: "Tiba", outlet_id: "01", outlet: "Outlet Contoh", waktu, batas: "11:00:00",
      jam_server: waktu, jam_hp: null, offline: false, selisih_jam_detik: null, foto: null, lintang: null,
      bujur: null, akurasi: null, jarak_meter: 10, radius_meter: 100, status: "Tepat", status_waktu: "Tepat",
      barang_lengkap: null }] });
  await page.goto("/head-office/laporan-checkpoint/");
  await page.getByRole("row").filter({ hasText: "Outlet Contoh" }).getByRole("button", { name: /^Lihat / }).click();
  const detail = page.getByRole("dialog");
  for (const { grup, pilih, lain, bukti } of [
    { grup: "Koreksi", pilih: "Tepat", lain: "Telat", bukti: "laporan-checkpoint-koreksi" },
    { grup: "Barang lengkap", pilih: "Tidak", lain: "Ya", bukti: "laporan-checkpoint-sampling" },
  ]) {
    const pilihan = detail.getByRole("radiogroup", { name: grup, exact: true });
    await expect(pilihan.getByRole("radio", { checked: true })).toHaveCount(0);
    const aktif = pilihan.getByRole("radio", { name: pilih, exact: true });
    await aktif.click();
    await page.mouse.move(0, 0);
    await cekSegmen(page, bukti, aktif, pilihan.getByRole("radio", { name: lain, exact: true }));
  }
});

for (const opsiKeduaNonaktif of [false, true]) {
  test(`P123 · Seblak Berkah dengan opsi kedua ${opsiKeduaNonaktif ? "nonaktif" : "tersedia"}`, async ({ page }) => {
    const bulan = "2026-12-01";
    await rpc(page, "hrd_berkah_baca", {
      aktif: bulan, hari: opsiKeduaNonaktif ? "2026-12-25" : "2026-12-08", bulan_tersedia: [bulan],
      pengaturan: { bulan, nominal: 20000, jumlah_voucher: 1, revisi: 1, salin_dari: null },
      outlet: [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }], outlet_diatur: true,
      voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: "2026-11-27", nominal: 20000 }], hasil: [], audit: [],
    });
    await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
    await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
    const grup = page.getByRole("radiogroup", { name: "Voucher per bulan" });
    const satu = grup.getByRole("radio", { name: "1 voucher" });
    const dua = grup.getByRole("radio", { name: "2 voucher" });
    if (opsiKeduaNonaktif) {
      await expect(dua).toBeDisabled();
      await expect(dua).toHaveCSS("opacity", "0.5");
      await cekSegmen(page, "seblak-voucher-nonaktif", satu, dua);
    } else {
      await dua.click();
      await page.mouse.move(0, 0);
      await cekSegmen(page, "seblak-voucher", dua, satu);
    }
  });
}

test("P123 · Jadwal menampilkan pilihan dan pratinjau pola yang sejalan", async ({ page }) => {
  const mulai = "2026-12-21";
  const outlet = { id: "01", nama: "Outlet Contoh" };
  const anggota = ["SPV", "Wakil SPV", "Kasir"].map((jabatan, i) => ({
    id: "P123-Jadwal-" + i, nama: "Crew Uji " + i, jabatan, outlet_asal: outlet.id, tampil: true, pola: "1111111",
  }));
  await rpc(page, "hrd_jadwal_pengelola", {
    hari_ini: "2026-12-20", paling_cepat: mulai, boleh_ubah: true, outlet_id: outlet.id,
    outlet: [outlet], versi: { id: 1, berlaku_mulai: mulai }, revisi: 1,
    anggota, calon: anggota, jam: { jam_masuk: "10:15:00", jam_pulang: "22:15:00" },
  });
  await rpc(page, "hrd_jadwal_lintas", []);
  await rpc(page, "hrd_baca_bulan_jadwal", { bulan: "2026-12-01", abaikan: [], tanggal_merah: [], omzet: [] });
  await page.goto("/head-office/jadwal/");
  await page.getByRole("button", { name: "Pakai pola contoh" }).click();
  const dialog = page.getByRole("dialog");
  const tiga = dialog.getByRole("radio", { name: "3 orang", exact: true });
  await tiga.click();
  await page.mouse.move(0, 0);
  await expect(dialog.getByRole("table", { name: "Pratinjau pola contoh" }).getByRole("row")).toHaveCount(4);
  await cekSegmen(page, "jadwal-pola-contoh", tiga, dialog.getByRole("radio", { name: "4 orang", exact: true }));
});

test("P123 · Tunjangan berpindah jenis pembagian di dialog", async ({ page }) => {
  const bulan = "2026-11-01";
  await page.route("**/functions/v1/periode-gaji", (route) => route.request().method() === "OPTIONS"
    ? route.fulfill({ status: 204, headers: {
      "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
    } }) : route.fulfill({ json: {
      bulan, ditutup: null, orang: [{ id: "P123-Pembagian", nama: "Crew Contoh", outlet_id: "01", outlet: "Outlet Uji",
        jabatan: "Staff", hasil: { komponen: { berhakTunjangan: 1 } }, ringkasanHadir: 3 }],
      temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, bandingMenunggu: 0, izinMenunggu: 0 },
      tidakTampil: [], bayar: [], tf1Beku: {}, slip: {},
    } }));
  await rpc(page, "hrd_p55_baca", { ditutup: false, checkpoint: { "01": true }, nilai: {}, pembagian: {} });
  await page.goto("/head-office/tunjangan-penyesuaian/?bulan=2026-11");
  await page.getByRole("button", { name: "Bagi per Outlet" }).click();
  const dialog = page.getByRole("dialog", { name: "Bagi per Outlet" });
  const stok = dialog.getByRole("radio", { name: /Selisih stok/ });
  const reward = dialog.getByRole("radio", { name: /Reward Checkpoint/ });
  await expect(reward).toBeChecked();
  await stok.click();
  await page.mouse.move(0, 0);
  await cekSegmen(page, "tunjangan-bagi-per-outlet", stok, reward);
});

test("P123 · PO terlewat bisa berganti mode di Jadwalkan ulang", async ({ page }) => {
  const { kode, id, rpc } = await pemasok();
  const bahan = await rpc<string>("ck_simpan_bahan", { nama: "Bahan P123 " + kode, sku: "UJI-P123-" + kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const jadwal = await rpc<{ hari_ini: string }>("hrd_pengambilan_po", {});
  const tanggal = sqlP91("select hrd.rute_ambil_berikutnya((d->>'hari')::date+1) from fixture", { hari: jadwal.hari_ini });
  const po = await rpc<{ id: string }>("ck_simpan_po", { tanggal: jadwal.hari_ini, supplier_id: id, draf: false,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }], pengambilan: { tanggal, tujuan: "00" } });
  sqlP91("update hrd.ambil_barang a set tanggal=(d->>'hari')::date-1 from fixture where a.po_id=(d->>'id')::uuid",
    { hari: jadwal.hari_ini, id: po.id });
  await page.goto("/central-kitchen/purchase-order/?id=" + po.id);
  const panel = page.getByRole("region", { name: "Pengambilan barang", exact: true });
  await panel.getByRole("button", { name: "Jadwalkan ulang", exact: true }).click();
  const otomatis = panel.getByRole("radio", { name: "Otomatis" });
  const manual = panel.getByRole("radio", { name: "Manual" });
  await otomatis.click();
  await page.mouse.move(0, 0);
  await cekSegmen(page, "po-jadwalkan-ulang", otomatis, manual);
  const barisPO = sqlP91("select b.id from ck.purchase_order_baris b, fixture where b.po_id=(d->>'id')::uuid", po);
  const faktur = await rpc<{ id: string }>("ck_simpan_faktur", {
    tanggal: jadwal.hari_ini, supplier_id: id, po_id: po.id, draf: true,
    baris: [{ bahan_id: bahan, po_baris_id: barisPO, satuan: "kg", qty: 2, harga_satuan: 1000 }],
  });
  await page.goto("/central-kitchen/faktur-pembelian/?id=" + faktur.id);
  await expect(panel.getByText("Terlewat", { exact: true })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Lihat tugas" })).toHaveAttribute("href", "/head-office/pengantaran-barang/?id=" + po.id);
  await expect(panel.getByRole("button", { name: "Jadwalkan ulang", exact: true })).toHaveCount(0);
  await expect(otomatis).toHaveCount(0);
  await expect(manual).toHaveCount(0);
});

test("P123 · alasan Pulang cepat di Absen dan pintasan Beranda", async ({ browser }, info) => {
  const context = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
        async getUserMedia() {
          const kanvas = document.createElement("canvas");
          kanvas.width = 320;
          kanvas.height = 480;
          const gambar = kanvas.getContext("2d")!;
          gambar.fillStyle = "#666";
          gambar.fillRect(0, 0, kanvas.width, kanvas.height);
          const stream = kanvas.captureStream(8);
          const [track] = stream.getVideoTracks();
          let frame = 0;
          let posisi = 0;
          // WebKit di CI perlu bingkai baru sampai video memicu onPlaying.
          function lukis() {
            gambar.fillStyle = "#666";
            gambar.fillRect(0, 0, kanvas.width, kanvas.height);
            gambar.fillStyle = "#888";
            gambar.fillRect(posisi, 0, 32, 32);
            posisi = (posisi + 4) % (kanvas.width - 32);
            frame = requestAnimationFrame(lukis);
          }
          const stop = track.stop.bind(track);
          track.stop = () => { cancelAnimationFrame(frame); stop(); };
          lukis();
          return stream;
        },
      } });
    });
    const tanggal = "2026-12-10";
    await rpc(page, "hrd_absen_hari", {
      sekarang: tanggal + "T05:00:00Z", tanggal, id: "p123-absen", nama: "Crew Contoh",
      outlet: "Outlet Contoh", outlet_id: "01", pengumuman: 0, teman: [],
      jam_kerja: { jam_masuk: "10:15", jam_pulang: "23:59", batas_pulang_cepat_menit: 0 },
      titik: null, masuk: tanggal + "T03:15:00Z", pulang: null,
    });
    for (const [alamat, bukti] of [["/outlet/absen/", "absen-pulang-cepat"], ["/outlet/", "beranda-pulang-cepat"]]) {
      await page.goto(alamat);
      await test.step("Ambil foto dari " + alamat, async () => {
        await page.getByRole("button", { name: "Absen pulang", exact: true }).click();
        const kamera = page.getByRole("dialog", { name: "Absen pulang", exact: true });
        const potret = kamera.getByRole("button", { name: "Potret", exact: true });
        await expect(potret).toBeEnabled();
        await potret.click();
        await expect(kamera.getByRole("img", { name: "Pratinjau selfie" })).toBeVisible();
        await kamera.getByRole("button", { name: "Pakai foto", exact: true }).click();
      });
      const grup = page.getByRole("radiogroup", { name: "Jenis alasan pulang cepat" });
      const izin = grup.getByRole("radio", { name: "Izin", exact: true });
      const sakit = grup.getByRole("radio", { name: "Sakit", exact: true });
      await sakit.click();
      await izin.click();
      await page.mouse.move(0, 0);
      await expect(page.getByLabel("Alasan izin")).toBeVisible();
      await cekSegmen(page, bukti, izin, sakit);
    }
  } finally {
    await context.close();
  }
});

test("P123 · Logistik memilih alasan Tidak bisa diambil dari tautan tugas", async ({ browser }, info) => {
  const { kode, id, rpc } = await pemasok();
  const bahan = await rpc<string>("ck_simpan_bahan", { nama: "Bahan P123 " + kode, sku: "UJI-P123-" + kode,
    satuan: [{ satuan: "kg", konversi_ke_dasar: 1 }] });
  const jadwal = await rpc<{ hari_ini: string }>("hrd_pengambilan_po", {});
  const tanggal = sqlP91("select hrd.rute_ambil_berikutnya((d->>'hari')::date+1) from fixture", { hari: jadwal.hari_ini });
  const po = await rpc<{ id: string; nomor: string }>("ck_simpan_po", { tanggal: jadwal.hari_ini, supplier_id: id, draf: false,
    baris: [{ bahan_id: bahan, satuan: "kg", qty: 2, harga_satuan: 1000 }], pengambilan: { tanggal, tujuan: "00" } });
  sqlP91(`update hrd.ambil_barang a set tanggal=(
      select max(x.tanggal) from (select (statement_timestamp() at time zone 'Asia/Jakarta')::date-n as tanggal
        from generate_series(1,28) n) x
      cross join lateral hrd.rute_logistik(x.tanggal) r where cardinality(r.outlet)>0)
      from fixture where a.po_id=(d->>'id')::uuid`, { id: po.id });
  const context = await browser.newContext({ ...info.project.use, storageState: await storagePeran("logistik") });
  try {
    const page = await context.newPage();
    await page.goto("/head-office/ambil-barang/");
    await expect(page).toHaveURL(/\/head-office\/pengantaran-barang\//);
    await page.goto("/head-office/checkpoint/?ambil=" + po.id);
    await expect(page).toHaveURL((url) => url.pathname === "/head-office/pengantaran-barang/" && url.searchParams.get("id") === po.id);
    await page.goto("/head-office/pengantaran-barang/");
    const cari = page.getByRole("searchbox", { name: "Cari dokumen atau asal" });
    await expect(cari).toBeVisible();
    await cari.fill(po.nomor);
    await page.getByRole("button", { name: "Aksi " + po.nomor, exact: true }).click();
    await page.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    const rincian = page.getByRole("dialog", { name: "Rincian · " + po.nomor });
    const aksiGagal = rincian.getByRole("button", { name: "Tidak bisa diambil", exact: true });
    await expect(aksiGagal).toBeVisible();
    await aksiGagal.click();
    const dialog = page.getByRole("dialog", { name: "Tidak bisa diambil · " + po.nomor });
    const siap = dialog.getByRole("radio", { name: "Barang belum siap", exact: true });
    const tutup = dialog.getByRole("radio", { name: "Supplier tutup", exact: true });
    await siap.click();
    await page.mouse.move(0, 0);
    await cekSegmen(page, "checkpoint-tidak-bisa-diambil", siap, tutup);
  } finally {
    await context.close();
  }
});
