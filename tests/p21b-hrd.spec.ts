import { formatNamaOrang } from "../packages/domain/src/hrd/nama";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { bukaPengajuanKaryawan, lihatKaryawanDariMenu } from "./p59-aksi-karyawan";
import { portJalur } from "../scripts/lokal/port.mjs";
import { alamatUji, sesiUji, storageUji } from "./local-auth.mjs";

const daftar = "/head-office/data-karyawan/";
const tombol = (page: Page | Locator, nama: string) => page.getByRole("button", { name: nama, exact: true });
function sql(teks: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) throw Error("Tes P21b memerlukan Supabase lokal.");
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
    { input: teks, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}
async function ambilGambar(layar: Page | Locator, page: Page, nama: string) {
  if (!process.env.P21B_GAMBAR) return;
  const folder = "docs/modul/hrd/qa-screenshot/p21b";
  await mkdir(folder, { recursive: true });
  await layar.screenshot({ path: `${folder}/${nama}-${page.viewportSize()!.width}.png`, animations: "disabled" });
}

async function ambilGambarP21k(page: Page, bagian: Locator, nama: string) {
  if (!process.env.P21K_GAMBAR || page.context().browser()?.browserType().name() !== "chromium") return;
  const folder = "docs/modul/hrd/qa-screenshot/p21k";
  await mkdir(folder, { recursive: true });
  await bagian.evaluate((elemen) => elemen.scrollIntoView({ block: "center" }));
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()!.width}.png`, animations: "disabled" });
}

test("P21b · daftar, detail, privasi, dan aktifkan kembali", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const id = "P21B-" + kode;
  const nama = formatNamaOrang("Karyawan Contoh " + kode);
  const akun = "qa-p21b-akun-" + kode;
  const kontak = alamatUji(akun);
  const pemilik = await sesiUji("qa-p21b-owner-" + kode, "owner", true);
  await sesiUji(akun, "owner", true);
  const foto = "uji/karyawan/foto-p21b.jpg";
  const ktp = "uji/ktp/ktp-p21b.jpg";
  sql(`update public.undangan set peran='finance' where alamat='${kontak}';
    insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,nama_panggilan,jabatan,tanggal_tercatat,tanggal_keluar,
    jenis_resign,tampil_di_web,wajib_absen,tarif_jam_khusus,email,foto)
    select '${id}',id,'03','${nama}','Contoh','Staff','2025-01-01',null,'mendadak',true,true,12000,email,'${foto}'
      from auth.users where email='${kontak}';
    insert into hrd.karyawan_rahasia(karyawan_id,nik,foto_ktp) values('${id}',repeat('0',12)||'1234','${ktp}');
    insert into hrd.karyawan_riwayat(karyawan_id,aksi) select '${id}','Perubahan uji '||i from generate_series(1,5) i;`);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(pemilik) });
  try {
    const page = await context.newPage();
    await page.route("**/storage/v1/object/**/hrd-foto/**", (r) => r.fulfill({ path: "tests/fixtures/p14z-foto-barang.jpg", contentType: "image/jpeg" }));
    await page.goto(daftar);
    await expect(tombol(page, "Undang pengelola")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Filter Jenis/ })).toBeVisible();
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await expect(page.getByRole("row").filter({ hasText: nama })).toContainText("Finance");
    await ambilGambar(page, page, "daftar");
    await lihatKaryawanDariMenu(page, nama);
    await expect(page.getByRole("heading", { name: nama, exact: true })).toBeVisible();
    await expect(page.getByLabel("Tarif/jam khusus")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Perbesar foto karyawan" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Perbesar foto ktp" })).toHaveCount(0);
    const kotak = page.locator("div").filter({ has: tombol(page, "Buka foto KTP") }).last();
    const asli = await tombol(page, "Perbesar foto karyawan").boundingBox();
    const tertutup = await kotak.boundingBox();
    expect(asli?.height).toBe(tertutup?.height);
    const tabelRiwayat = page.getByRole("table", { name: "Riwayat" });
    const pagerRiwayat = page.getByRole("navigation", { name: "Pagination tabel" });
    await expect(tabelRiwayat.getByRole("columnheader")).toHaveText(["Waktu", "Aksi", "Perubahan", "Catatan"]);
    await expect(tabelRiwayat.locator("tbody tr")).toHaveCount(5);
    await expect(pagerRiwayat).toHaveCount(0);
    await ambilGambar(page, page, "detail");
    await tombol(page, "Ganti peran").click();
    const peran = page.getByRole("dialog", { name: "Akses akun" });
    await peran.getByRole("combobox", { name: "Peran" }).click();
    await expect(page.getByRole("option", { name: "Crew", exact: true })).toBeVisible();
    await page.getByRole("option", { name: "Inventory", exact: true }).click();
    await ambilGambar(peran, page, "peran");
    await tombol(peran, "Batal").click();
    await tombol(page.getByRole("alertdialog", { name: "Buang perubahan?" }), "Buang").click();
    await tombol(page, "Tampilkan data sensitif").click();
    await expect(page.getByText(repeatNik(), { exact: true })).toBeVisible();
    await tombol(page, "Samarkan data sensitif").click();
    await tombol(page, "Tampilkan data sensitif").click();
    await expect(page.getByText("Buka data sensitif", { exact: true })).toHaveCount(2);
    await tombol(page, "Buka foto KTP").click();
    await expect(page.getByText("Buka foto KTP", { exact: true })).toBeVisible();
    await expect(tombol(page, "Perbesar foto ktp")).toBeVisible();
    const riwayat = page.getByRole("navigation", { name: "Pagination tabel" });
    await expect(riwayat).toContainText("1 dari 2");
    if (process.env.P21F_GAMBAR) {
      const dir = "docs/modul/hrd/qa-screenshot/p21f";
      await mkdir(dir, { recursive: true });
      await riwayat.scrollIntoViewIfNeeded();
      await page.screenshot({ path: dir + "/riwayat-" + page.viewportSize()!.width + ".png", animations: "disabled" });
    }
    await tombol(riwayat, "Halaman berikutnya").click();
    await expect(riwayat).toContainText("2 dari 2");

    const bilah = page.getByRole("region", { name: "Ringkasan", exact: true });
    if (page.viewportSize()!.width < 640) {
      await tombol(bilah, "Lainnya").click();
      await page.getByRole("menuitem", { name: "Resign / dikeluarkan" }).click();
    } else await tombol(bilah, "Resign / dikeluarkan").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Jenis" }).click();
    await page.getByRole("option", { name: "Resign mendadak" }).click();
    await expect(dialog.getByText("Persen belum bisa dihitung")).toBeVisible();
    await ambilGambar(dialog, page, "resign");
    await tombol(dialog, "Bandingkan semua jenis").click();
    await expect(dialog.getByRole("table", { name: "Bandingkan jenis resign" })).toBeVisible();
    await ambilGambar(dialog, page, "banding-resign");
    await tombol(dialog, "Mengerti").click();
    await tombol(dialog, "Batal").click();
    await expect(tombol(page, "Cabut akses")).toHaveCount(0);

    sql(`update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date+1,jenis_resign='mendadak' where id='${id}';`);
    await page.goto(daftar);
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await lihatKaryawanDariMenu(page, nama);
    const keterangan = page.getByText(/^Resign efektif .+\. Akses ditutup setelah tanggal itu\.$/);
    await expect(keterangan).toBeVisible();
    await expect(tombol(page, "Ganti peran")).toBeEnabled();
    await expect(page.getByText("Aktif", { exact: true })).toHaveCount(2);
    await expect(page.getByText("Resign tersimpan.", { exact: true })).toHaveCount(0);
    await ambilGambarP21k(page, keterangan, "terjadwal");

    sql(`update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1,jenis_resign='mendadak' where id='${id}';`);
    await page.goto(daftar);
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await lihatKaryawanDariMenu(page, nama);
    await expect(tombol(page, "Ganti peran")).toBeDisabled();
    await expect(tombol(page, "Kirim ulang")).toBeDisabled();
    await expect(tombol(page, "Cabut akses")).toHaveCount(0);
    const banner = page.getByText("Karyawan sudah resign. Akses login dicabut. Aktifkan kembali untuk mengembalikannya.", { exact: true });
    await expect(banner).toBeVisible();
    await expect(page.getByText("Resign tersimpan.", { exact: true })).toHaveCount(0);
    await ambilGambarP21k(page, banner, "efektif");
    await tombol(bilah, "Aktifkan kembali").click();
    await expect(tombol(dialog, "Aktifkan kembali")).toBeDisabled();
    await ambilGambar(dialog, page, "aktifkan");
    await dialog.getByLabel("Alasan aktifkan kembali", { exact: false }).fill("Kembali bekerja");
    await tombol(dialog, "Aktifkan kembali").click();
    await expect(tombol(page, "Ganti peran")).toBeEnabled();
    await expect(page.getByText("Karyawan sudah diaktifkan kembali.")).toHaveCount(0);
    await expect(page.getByText("Kembali bekerja", { exact: true })).toBeVisible();
    await expect(banner).toHaveCount(0);
    await expect(keterangan).toHaveCount(0);
    await expect(tombol(page, "Cabut akses")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  } finally { await context.close(); }
});

function repeatNik() { return "0".repeat(12) + "1234"; }

test("P21b · HRD membandingkan Gmail dan membuka KTP pengajuan", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const pemeriksa = await sesiUji("qa-p21b-hrd-" + kode, "hrd", true);
  const pihak = ["qa-p21b-hubung-" + kode, "qa-p21b-foto-" + kode];
  for (const akun of pihak) await sesiUji(akun, "inventory", true);
  const [pemohon, pengirim] = pihak.map(alamatUji);
  const id = "P21B-AP-" + kode;
  const nama = formatNamaOrang("Contoh Hubung " + kode);
  const namaFoto = formatNamaOrang("Contoh Foto " + kode);
  sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,email)
    values('${id}','03','${nama}','Staff',true,'${alamatUji("qa-p21b-lama-" + kode)}');
    insert into hrd.pengajuan_data(pengaju_id,karyawan_id,outlet_id,jenis,data)
    select id,'${id}','03','hubungkan_akun',jsonb_build_object('nama_lengkap','${nama}') from auth.users where email='${pemohon}';
    insert into hrd.pengajuan_data(pengaju_id,outlet_id,jenis,data)
    select id,'03','daftar_baru',jsonb_build_object('nama_lengkap','${namaFoto}','jabatan','Staff',
      'foto','uji/karyawan/p21b-pengajuan.jpg','foto_ktp','uji/ktp/p21b-pengajuan.jpg') from auth.users where email='${pengirim}';`);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(pemeriksa) });
  try {
    const page = await context.newPage();
    await page.route("**/storage/v1/object/**/hrd-foto/**", (r) => r.fulfill({ path: "tests/fixtures/p14z-foto-barang.jpg", contentType: "image/jpeg" }));
    await page.goto(daftar);
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await expect(tombol(page, "Undang pengelola")).toHaveCount(0);
    await bukaPengajuanKaryawan(page, nama);
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(pemohon, { exact: true })).toBeVisible();
    await expect(dialog.getByText("qa-•••" + String.fromCharCode(64) + "example.test", { exact: true })).toBeVisible();
    await tombol(dialog, "Batal").click();
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(namaFoto);
    await bukaPengajuanKaryawan(page, namaFoto);
    await expect(tombol(dialog, "Perbesar foto karyawan")).toBeVisible();
    await expect(tombol(dialog, "Perbesar foto ktp")).toHaveCount(0);
    await ambilGambar(dialog, page, "persetujuan");
    await tombol(dialog, "Buka foto KTP").click();
    await expect(tombol(dialog, "Perbesar foto ktp")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  } finally { await context.close(); }
});

test("BUG-12 · Aktifkan kembali memulihkan label akun Manager lama", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const id = "BUG12-" + kode;
  const nama = formatNamaOrang("Karyawan Contoh " + kode);
  const akun = "qa-bug12-manager-" + kode;
  const kontak = alamatUji(akun);
  const owner = await sesiUji("qa-bug12-owner-" + kode, "owner", true);
  await sesiUji(akun, "manager", true);
  // Simulasikan Cabut lama pada akun tertaut sebelum riwayat menyimpan peran.
  sql(`update public.undangan set aktif=false where alamat='${kontak}';
    insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tanggal_keluar,jenis_resign,tampil_di_web,email)
    select '${id}',id,'03','${nama}','Staff',(now() at time zone 'Asia/Jakarta')::date-1,'baik-baik',false,email
    from auth.users where email='${kontak}';
    insert into hrd.karyawan_riwayat(karyawan_id,aksi,sesudah,pelaku)
    values('${id}','Aktifkan kembali','{"alasan":"Catatan pemulihan lama"}',md5('${alamatUji("qa-bug12-owner-" + kode)}')::uuid),
      ('${id}','cabut','{"tampil_di_web":false}',null);`);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(owner) });
  try {
    const page = await context.newPage();
    await page.goto(daftar);
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await lihatKaryawanDariMenu(page, nama);
    const akses = page.locator('[data-slot="card"]').filter({ has: page.getByRole("heading", { name: "Akun & akses" }) });
    await expect(akses.getByText("Nonaktif", { exact: true })).toBeVisible();
    await tombol(page.locator("[data-bilah-aksi]"), "Aktifkan kembali").click();
    const dialog = page.getByRole("dialog", { name: "Aktifkan kembali · " + nama });
    await dialog.getByLabel("Alasan aktifkan kembali", { exact: false }).fill("Kembali bekerja");
    await tombol(dialog, "Aktifkan kembali").click();
    await expect(akses.getByText("Aktif", { exact: true })).toBeVisible();
    await expect(akses.getByText("Manager", { exact: true })).toBeVisible();
    const riwayat = page.getByRole("table", { name: "Riwayat" });
    const pemulihan = riwayat.getByRole("row").filter({ hasText: "Kembali bekerja" });
    await expect(pemulihan).toContainText("Aktifkan kembali");
    await expect(pemulihan).toContainText("Oleh Owner");
    await expect(pemulihan.locator("time")).toHaveAttribute("datetime", /\d{4}-\d{2}-\d{2}T/);
    const lama = riwayat.getByRole("row").filter({ hasText: "Catatan pemulihan lama" });
    await expect(lama).toContainText("Aktifkan kembali");
    await expect(lama).not.toContainText("Oleh");
    await expect(akses.getByText("Nonaktif", { exact: true })).toHaveCount(0);
    if (process.env.BUG12_GAMBAR && page.context().browser()?.browserType().name() === "chromium") {
      const folder = "docs/modul/hrd/qa-screenshot/bug12";
      await mkdir(folder, { recursive: true });
      const lebar = page.viewportSize()!.width;
      await akses.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await akses.screenshot({ path: `${folder}/akun-aktif-${lebar}.png`, animations: "disabled" });
    }
  } finally { await context.close(); }
});
