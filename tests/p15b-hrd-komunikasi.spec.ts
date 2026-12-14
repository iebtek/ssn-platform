import { formatNamaOrang } from "../packages/domain/src/hrd/nama";
import { buktiP45 } from "./p45-bukti";
import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { lihatKaryawanDariMenu } from "./p59-aksi-karyawan";
import { bandingP22 } from "./p22-banding";
import { sesiUji, storageUji } from "./local-auth.mjs";

const jalur = portJalur();
const outlet = "/outlet/";
const broadcast = "/head-office/broadcast/";
const dokumen = "/head-office/dokumen/";
const kelolaKategori = "/head-office/dokumen/?kelola=kategori";
const authKosong = { cookies: [], origins: [] };
const literal = (nilai: string) => "'" + nilai.replaceAll("'", "''") + "'";
const namaBacaan = "Aturan absensi & keterlambatan";

function sql(query: string) {
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Tes P15b memerlukan Supabase lokal.");
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: query, stdio: ["pipe", "pipe", "pipe"], encoding: "utf8",
  }).trim();
}

async function daftarCrew({ kode, outletId, jabatan, petugas }: { kode: string; outletId: string; jabatan: string; petugas: string }) {
  const id = randomUUID(), sesi = randomUUID(), token = randomBytes(6).toString("hex");
  const nama = formatNamaOrang("Karyawan Uji " + kode);
  const pengajuan = randomUUID();
  sql(`begin;
    insert into auth.users(id,email,instance_id,aud,role,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data,
      confirmation_token,recovery_token,email_change,email_change_token_new)
    values('${id}','uji.p15b.${kode}' || chr(64) || 'gmail.com','00000000-0000-0000-0000-000000000000','authenticated','authenticated',
      now(),now(),now(),'{"provider":"google","providers":["google"]}',jsonb_build_object('full_name',${literal(nama)}),'','','','');
    insert into hrd.pengajuan_data(id,pengaju_id,outlet_id,jenis,data)
    values('${pengajuan}','${id}',${literal(outletId)},'daftar_baru',jsonb_build_object('nama_lengkap',${literal(nama)},'jabatan',${literal(jabatan)}));
    select set_config('request.jwt.claim.sub',${literal(petugas)},true);
    select public.hrd_periksa_pengajuan('{"id":"${pengajuan}","setuju":true}');
    insert into auth.sessions(id,user_id,aal,created_at,updated_at) values('${sesi}','${id}','aal1',now(),now());
    insert into auth.refresh_tokens(instance_id,token,user_id,session_id,revoked,created_at,updated_at)
      values('00000000-0000-0000-0000-000000000000','${token}','${id}','${sesi}',false,now(),now());
    commit;`);
  const res = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: token }),
  });
  if (!res.ok) throw new Error("Gagal membuat sesi Crew lokal (" + res.status + ").");
  return { nama, storageState: storageUji(await res.json()) };
}

async function banding(page: Page, info: TestInfo, nama: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  if (!process.env.P15B_MOCKUP || !info.project.name.startsWith("chromium")) return;
  const lebar = page.viewportSize()!.width;
  const pilih = lebar === 360 ? ".pasang > .hp" : ".pasang .desk";
  const folder = "docs/modul/hrd/qa-screenshot/p15b";
  await mkdir(folder, { recursive: true });
  const aplikasi = await page.screenshot({ animations: "disabled" });
  const pembanding = await page.context().newPage();
  try {
    await pembanding.setViewportSize({ width: 1800, height: 1000 });
    await pembanding.goto(process.env.P15B_MOCKUP);
    const mockup = await pembanding.locator("#" + nama).locator(pilih).screenshot({ animations: "disabled", style: ".navmod { visibility: hidden; }" });
    await pembanding.setContent(`<style>body{margin:0;background:#eee;font:16px system-ui}main{display:flex;align-items:start;gap:12px;width:max-content;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>
      <section><h2>Mockup Owner</h2><img src="data:image/png;base64,${mockup.toString("base64")}"></section>
      <section><h2>Aplikasi lokal</h2><img src="data:image/png;base64,${aplikasi.toString("base64")}"></section>
    </main>`);
    await pembanding.locator("main").screenshot({ path: `${folder}/banding-${nama}-${lebar}-terang.png` });
  } finally { await pembanding.close(); }
}

async function gulir(page: Page) {
  const isi = page.getByRole("region", { name: "Isi bacaan" });
  await isi.evaluate((el) => { el.scrollTop = el.scrollHeight; });
}

async function buktiP24(page: Page, nama: string) {
  const folder = process.env.P24_BUKTI;
  if (!folder) return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + ".png",
    animations: "disabled", style: "[data-sonner-toaster] { visibility: hidden }" });
}

async function cariBarisPadaDaftarPanduan(page: Page, judul: string) {
  const tabel = page.getByRole("table", { name: "Panduan" });
  await expect(tabel).toBeVisible();
  await expect(tabel).not.toHaveAttribute("aria-busy", "true");
  const tautan = page.getByRole("link", { name: judul, exact: true });
  const paginasi = page.getByRole("navigation", { name: "Pagination tabel" });
  const berikutnya = paginasi.getByRole("button", { name: "Halaman berikutnya", exact: true });
  const posisi = paginasi.locator("span[title*=' dari ']");
  while (await tautan.count() === 0 && await berikutnya.isVisible() && await berikutnya.isEnabled()) {
    const awal = await posisi.getAttribute("title");
    await berikutnya.click({ timeout: 5000 });
    if (awal) await expect(posisi).not.toHaveAttribute("title", awal);
  }
  await expect(tautan).toBeVisible();
  return { tabel, tautan, baris: tabel.getByRole("row").filter({ has: tautan }) };
}

function simpanContoh(drive: string, judul: string, kategori: string, paragraf: string[], outletId = "") {
  sql(`select public.hrd_simpan_sinkron_dokumen(${literal(JSON.stringify({
    drive_id: drive, judul, kategori, isi: paragraf.map((teks) => ({ jenis: "paragraf", teks })),
  }))}::jsonb);
  ${outletId ? `update hrd.dokumen set target='team_outlet',sasaran='{}'
    where drive_id=${literal(drive)};` : ""}`);
}

test.use({ storageState: authKosong });

test("P15b · Broadcast wajib digulir sebelum konfirmasi dan pengingat muncul lagi", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p15b-hrd", "hrd", true);
  const admin = await browser.newContext({ storageState: storageUji(sesi) });
  const lokasi = "Uji " + kode;
  sql(`insert into hrd.outlet(id,nama) values('${kode}',${literal(lokasi)});`);
  const pertama = await daftarCrew({ kode: kode + "a", outletId: kode, jabatan: "Staff", petugas: sesi.user.id });
  const kedua = await daftarCrew({ kode: kode + "b", outletId: kode, jabatan: "Staff", petugas: sesi.user.id });
  const crew = await browser.newContext({ storageState: pertama.storageState });
  const crewKedua = await browser.newContext({ storageState: kedua.storageState });
  try {
    const hrd = await admin.newPage(), penerima = await crew.newPage(), penerimaKedua = await crewKedua.newPage();
    const judul = "Jadwal pengganti " + kode;
    await hrd.goto(broadcast);
    await hrd.getByRole("button", { name: "Buat broadcast" }).click();
    await hrd.getByLabel("Judul", { exact: true }).fill(judul);
    await hrd.getByLabel("Isi", { exact: true }).fill("Periksa jadwal outlet sebelum mulai shift.\n\n".repeat(40));
    await hrd.getByRole("button", { name: "Outlet", exact: true }).click();
    await hrd.getByRole("button", { name: new RegExp(lokasi) }).click();
    const wajib = hrd.getByRole("switch", { name: "Wajib konfirmasi baca" });
    await wajib.click();
    await expect(wajib).toBeChecked();
    await buktiP45(hrd, "broadcast", wajib);
    await hrd.getByText("Batas konfirmasi", { exact: true }).locator("..").getByRole("button").click();
    const hari = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" }).format(new Date());
    await hrd.getByRole("button", { name: hari, exact: true }).click();
    await expect(hrd.getByText("2 karyawan aktif")).toBeVisible();
    await banding(hrd, info, "bcbuat");
    if (process.env.P22_GAMBAR) await hrd.getByRole("heading", { name: "Buat broadcast" }).scrollIntoViewIfNeeded();
    await bandingP22(hrd, info, "c-bcbuat");
    await hrd.getByRole("button", { name: "Kirim", exact: true }).click();
    const baris = hrd.getByRole("row").filter({ hasText: judul });
    await expect(baris.getByText("0/2", { exact: true })).toBeVisible();
    await expect(hrd.getByRole("status").filter({ hasText: "Broadcast terkirim." })).toHaveCount(1);
    await banding(hrd, info, "bclist");

    await penerima.goto(outlet);
    const popup = penerima.getByRole("dialog", { name: judul });
    await expect(popup).toBeVisible();
    await banding(penerima, info, "wajibbuka");
    await popup.getByRole("link", { name: "Baca sekarang" }).click();
    const konfirmasi = penerima.getByRole("button", { name: "Saya sudah membaca" });
    await expect(konfirmasi).toBeDisabled();
    await banding(penerima, info, "umumbaca");
    await gulir(penerima);
    await expect(konfirmasi).toBeEnabled();
    await konfirmasi.click();
    await expect(penerima.getByRole("status").filter({ hasText: "konfirmasi tercatat" })).toBeVisible();
    await penerima.getByRole("link", { name: "Kembali ke Pengumuman" }).click();
    await expect(penerima.getByRole("link", { name: judul })).toBeVisible();
    await banding(penerima, info, "umum");

    await penerimaKedua.goto(outlet);
    const diingatkan = penerimaKedua.getByRole("dialog", { name: judul });
    await diingatkan.getByRole("button", { name: "Nanti" }).click();
    await expect(diingatkan).toHaveCount(0);
    await hrd.reload();
    await expect(baris.getByText("1/2", { exact: true })).toBeVisible();
    await baris.getByRole("button", { name: "Ingatkan" }).click();
    await expect(hrd.getByRole("status").filter({ hasText: "Pengingat terkirim untuk 1 penerima." })).toBeVisible();
    await penerimaKedua.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(diingatkan).toBeVisible();

    const owner = await sesiUji("qa-p15b-owner", "owner", true);
    const judulOwner = "Info dari Management " + kode;
    sql(`begin;
      set local role authenticated;
      select set_config('request.jwt.claim.sub',${literal(owner.user.id)},true);
      select public.hrd_kirim_broadcast(${literal(JSON.stringify({
        judul: judulOwner, isi: "Informasi uji", target: "outlet", sasaran: [kode],
      }))}::jsonb);
      commit;`);
    await penerima.goto(outlet + "pengumuman/");
    const infoOwner = penerima.getByRole("row").filter({ hasText: judulOwner });
    await expect(infoOwner.getByText("Management", { exact: true })).toBeVisible();
    await infoOwner.getByRole("link", { name: judulOwner, exact: true }).click();
    await expect(penerima.getByRole("heading", { name: judulOwner, exact: true })).toBeVisible();
    await expect(penerima.getByText(/^Management · /)).toBeVisible();
  } finally { await Promise.all([admin.close(), crew.close(), crewKedua.close()]); }
});

test("P15b · Dokumen berubah penting, SPK ditandatangani, HRD mencentang dan dapat membatalkan", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const sesi = await sesiUji("qa-p15b-hrd", "hrd", true);
  const sesiManager = await sesiUji("qa-p15b-manager", "manager", true);
  const admin = await browser.newContext({ storageState: storageUji(sesi) });
  const manager = await browser.newContext({ storageState: storageUji(sesiManager) });
  sql(`insert into hrd.outlet(id,nama) values('${kode}','Uji ${kode}');`);
  const baru = await daftarCrew({ kode: kode + "a", outletId: kode, jabatan: "Staff", petugas: sesi.user.id });
  const spv = await daftarCrew({ kode: kode + "b", outletId: kode, jabatan: "SPV", petugas: sesi.user.id });
  const crew = await browser.newContext({ storageState: baru.storageState });
  const petugas = await browser.newContext({ storageState: spv.storageState });
  const doc = "p15b-" + kode;
  const judul = namaBacaan + " " + kode;
  const isi = Array.from({ length: 30 }, (_, i) => "Bagian " + (i + 1) + " · Cocokkan jadwal sebelum mulai shift.");
  try {
    const hrd = await admin.newPage(), karyawan = await crew.newPage(), pengawas = await petugas.newPage();
    await karyawan.goto(outlet);
    const kartu = karyawan.locator("[data-onboarding-team-outlet]");
    await expect(kartu.getByRole("link", { name: /^Tanda tangan SPK/ })).toBeVisible();
    await karyawan.goto(outlet + "onboarding/");
    await expect(karyawan).toHaveURL(/\/outlet\/$/);
    const pengelola = await manager.newPage();
    await pengelola.goto(dokumen);
    await expect(pengelola.getByRole("heading", { name: "Dokumen", exact: true })).toBeVisible();
    await expect(pengelola.getByRole("button", { name: "Sinkron sekarang" })).toBeVisible();
    await pengelola.goto(kelolaKategori);
    await expect(pengelola.getByRole("heading", { name: "Kelola kategori", exact: true })).toBeVisible();
    await expect(pengelola.getByRole("button", { name: "Sinkron sekarang" })).toHaveCount(0);

    await hrd.goto(dokumen);
    await expect(hrd.getByRole("heading", { name: "Dokumen", exact: true })).toBeVisible();
    if (!process.env.P15B_EDGE) {
      // Pada uji tanpa Edge, respons fungsi Google contoh diisolasi dan penyimpanan memakai database nyata.
      await hrd.route("**/functions/v1/dokumen-sinkron", (route) => {
        const headers = {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
          "access-control-allow-methods": "POST, OPTIONS",
        };
        if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        simpanContoh(doc, judul, "Peraturan SN", isi, kode);
        const id = route.request().postDataJSON().kategori_id;
        return route.fulfill({ headers, json: { hasil: [{ id, nama: "Kategori contoh", jumlah: 1 }] } });
      });
    }
    const [sinkron] = await Promise.all([
      hrd.waitForResponse((respons) => new URL(respons.url()).pathname === "/functions/v1/dokumen-sinkron"
        && respons.request().method() === "POST"),
      hrd.getByRole("button", { name: "Sinkron sekarang" }).click(),
    ]);
    expect(sinkron.ok()).toBe(true);
    const hasilSinkron = hrd.getByRole("dialog", { name: "Hasil sinkron" });
    const tutupSinkron = hasilSinkron.getByRole("button", { name: "Tutup" });
    await expect(tutupSinkron).toBeEnabled({ timeout: 30_000 });
    await expect(hasilSinkron.getByText(/dokumen tersinkron/)).toBeVisible();
    await tutupSinkron.click();
    await hrd.goto(dokumen);
    if (process.env.P15B_EDGE) {
      await hrd.getByRole("searchbox", { name: "Cari judul" }).fill("Template SPK");
      await expect(hrd.getByRole("row").filter({ hasText: "Template SPK" })).toBeVisible();
      simpanContoh(doc, judul, "Peraturan SN", isi, kode);
      await hrd.reload();
    }
    await hrd.getByRole("searchbox", { name: "Cari judul" }).fill(kode);
    const baris = hrd.getByRole("row").filter({ hasText: judul });
    await expect(baris.getByText("Tampil", { exact: true })).toBeVisible();
    await banding(hrd, info, "dok");
    await expect(hrd.getByRole("link", { name: "Buka folder Drive" })).toHaveCount(0);
    const folder = "https://drive.google.com/drive/folders/folder-uji";
    await hrd.route("**/rest/v1/rpc/hrd_daftar_dokumen", async (r) => {
      const response = await r.fetch();
      await r.fulfill({ response, json: { ...await response.json(), folder_url: folder } });
    }, { times: 1 });
    await hrd.reload();
    await expect(hrd.getByRole("link", { name: "Buka folder Drive" })).toHaveCount(0);
    await bandingP22(hrd, info, "c-dok");
    await hrd.getByRole("searchbox", { name: "Cari judul" }).fill(kode);
    await karyawan.goto(outlet + "panduan/");
    await expect(karyawan.getByRole("heading", { name: "Panduan", exact: true })).toBeVisible();
    await cariBarisPadaDaftarPanduan(karyawan, judul);
    await baris.getByRole("button", { name: "Atur " + judul, exact: true }).click();
    const atur = hrd.getByRole("dialog", { name: judul });
    for (const name of ["Wajib dibaca", "Ikut onboarding"]) {
      const saklar = atur.getByRole("switch", { name });
      await expect(saklar).toBeVisible();
      if (await saklar.getAttribute("aria-checked") === "false") await saklar.click();
      await expect(saklar).toBeChecked();
    }
    await banding(hrd, info, "dokatur");
    await bandingP22(hrd, info, "c-atur");
    await atur.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(baris.getByText("Tampil", { exact: true })).toBeVisible();
    await karyawan.goto(outlet);
    await expect(kartu.getByRole("link", { name: /Baca Peraturan SN/ })).toBeVisible();
    await bandingP22(karyawan, info, "b-beranda");
    await buktiP24(karyawan, "beranda");
    await karyawan.goto(outlet + "panduan/");
    const { tabel: tabelPanduan, tautan: bacaan, baris: barisPanduan } = await cariBarisPadaDaftarPanduan(karyawan, judul);
    const belumKonfirmasi = barisPanduan.getByText("Belum konfirmasi", { exact: true });
    await expect(belumKonfirmasi).toBeVisible();
    await belumKonfirmasi.scrollIntoViewIfNeeded({ timeout: 5000 });
    await expect(belumKonfirmasi).toBeInViewport();
    const wadahPanduan = tabelPanduan.locator("..");
    await expect(wadahPanduan).toHaveCSS("overflow-x", "auto");
    if (karyawan.viewportSize()?.width === 360) {
      expect(await wadahPanduan.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
    }
    expect(await karyawan.evaluate(() => document.documentElement.scrollWidth)).toBe(karyawan.viewportSize()?.width);
    if (process.env.P21F_GAMBAR && info.project.name === "chromium-360") {
      const folder = "docs/modul/hrd/qa-screenshot/p21f";
      await mkdir(folder, { recursive: true });
      await karyawan.screenshot({ path: folder + "/panduan-penerima-360.png", animations: "disabled" });
    }
    await banding(karyawan, info, "panduan");
    await bandingP22(karyawan, info, "d-panduan");
    await buktiP24(karyawan, "panduan");
    await bacaan.click();
    const paham = karyawan.getByRole("button", { name: "Saya paham" });
    await expect(paham).toBeDisabled();
    await banding(karyawan, info, "panduanbaca");
    await gulir(karyawan);
    await paham.click();
    await expect(karyawan.getByRole("status").filter({ hasText: "Konfirmasi tercatat" })).toBeVisible();
    await karyawan.getByRole("link", { name: "Kembali ke Panduan" }).click();
    const { baris: barisTerkonfirmasi } = await cariBarisPadaDaftarPanduan(karyawan, judul);
    const sudahKonfirmasi = barisTerkonfirmasi.getByText("Sudah konfirmasi", { exact: true });
    await expect(sudahKonfirmasi).toBeVisible();
    await sudahKonfirmasi.scrollIntoViewIfNeeded({ timeout: 5000 });
    await expect(sudahKonfirmasi).toBeInViewport();
    await bacaan.click();
    simpanContoh(doc, judul, "Peraturan SN", ["Aturan baru", ...isi], kode);
    await hrd.reload();
    await hrd.getByRole("searchbox", { name: "Cari judul" }).fill(kode);
    await baris.getByRole("button", { name: "Atur " + judul, exact: true }).click();
    await atur.getByRole("button", { name: "Perubahan penting" }).click();
    await expect(atur.getByText("Perubahan terbaru", { exact: true })).toBeVisible();
    await bandingP22(hrd, info, "c-atur-berubah");
    await atur.getByLabel("Yang berubah").fill("Jadwal baru");
    await atur.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(atur).toHaveCount(0);
    await karyawan.reload();
    await expect(karyawan.getByText("Jadwal baru", { exact: true })).toBeVisible();
    await expect(paham).toBeDisabled();
    await gulir(karyawan);
    await paham.click();
    await expect(karyawan.getByRole("status").filter({ hasText: "Konfirmasi tercatat" })).toBeVisible();

    // Data diri lengkap sudah menjadi prasyarat server untuk membuka dan menandatangani SPK.
    sql(`begin;
      update hrd.karyawan set tempat_lahir='Lokasi Uji',tanggal_lahir='2000-01-01',alamat='Alamat Uji',
        jenis_kelamin='L',ukuran_seragam='M' where nama_lengkap=${literal(baru.nama)};
      insert into hrd.karyawan_rahasia(karyawan_id,nik)
        select id,'nik-uji' from hrd.karyawan where nama_lengkap=${literal(baru.nama)}
        on conflict(karyawan_id) do update set nik=excluded.nik;
      commit;`);
    // Template yang sama dipakai di semua proyek agar tes paralel tidak menerbitkan template ganda.
    if (!process.env.P15B_EDGE) {
      simpanContoh("contoh-template", "Template SPK", "Template", ["Surat Perjanjian Kerja", "{{nama}} · {{jabatan}} · {{outlet}} · {{tgl_mulai}} · {{id}}"]);
    }
    sql("update hrd.dokumen set versi_tampil_id=versi_terbaru_id,versi_konfirmasi_id=versi_terbaru_id where drive_id='contoh-template';");
    await karyawan.goto(outlet);
    await expect(kartu.getByText("Belum ditandatangani", { exact: true })).toBeVisible();
    await kartu.getByRole("link", { name: /^Tanda tangan SPK/ }).click();
    await expect(karyawan).toHaveURL(/\/outlet\/spk\/$/);
    const tanda = karyawan.getByRole("button", { name: "Tanda tangani" });
    const bidang = karyawan.getByRole("img", { name: "Bidang tanda tangan" });
    await expect(tanda).toBeDisabled();
    await karyawan.getByRole("checkbox", { name: /Saya sudah membaca/ }).check();
    await expect(tanda).toBeDisabled();
    await bidang.scrollIntoViewIfNeeded();
    const kotak = (await bidang.boundingBox())!;
    await karyawan.mouse.move(kotak.x + 18, kotak.y + 30);
    await karyawan.mouse.down();
    await karyawan.mouse.move(kotak.x + 110, kotak.y + 45, { steps: 5 });
    await karyawan.mouse.up();
    await expect(tanda).toBeEnabled();
    await banding(karyawan, info, "spk");
    await bandingP22(karyawan, info, "b-spk");
    await buktiP24(karyawan, "spk");
    await tanda.click();
    await expect(karyawan.getByRole("heading", { name: "Salinan SPK" })).toBeVisible();
    await karyawan.getByRole("link", { name: "Kembali ke Beranda" }).click();
    await expect(karyawan).toHaveURL(/\/outlet\/$/);
    await expect(kartu.getByText("Belum ditandatangani", { exact: true })).toHaveCount(0);
    await karyawan.goto(outlet + "data-diri/");
    await bandingP22(karyawan, info, "b-selesai");
    await karyawan.getByRole("button", { name: "Lihat salinan SPK" }).click();
    const pratinjau = karyawan.getByRole("article", { name: "Pratinjau cetak SPK" });
    await expect(pratinjau.getByRole("img", { name: "Tanda tangan karyawan" })).toBeVisible();
    await expect(pratinjau.getByText(/Sidik SHA-256 [a-f0-9]{64}/)).toBeVisible();
    await karyawan.evaluate(() => { window.print = () => document.body.setAttribute("data-cetak-spk", "ya"); });
    await karyawan.getByRole("button", { name: "Cetak SPK" }).click();
    await expect(karyawan.locator("body")).toHaveAttribute("data-cetak-spk", "ya");
    await karyawan.emulateMedia({ media: "print" });
    await expect(karyawan.getByRole("article", { name: "Lembar cetak SPK" })).toBeVisible();
    if (info.project.name.startsWith("chromium")) {
      const pdf = await karyawan.pdf({ preferCSSPageSize: true });
      expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
      expect(pdf.byteLength).toBeGreaterThan(1000);
    }

    await pengawas.goto(outlet + "onboarding-tim/");
    await expect(pengawas).toHaveURL(/\/outlet\/$/);
    await pengawas.locator("header").getByRole("button", { name: "Buka atau tutup menu" }).click();
    await expect(pengawas.locator("[data-sidebar=content]").getByRole("link", { name: "Panduan" })).toBeVisible();
    await expect(pengawas.locator("[data-sidebar=content]").getByText(/^Onboarding( Tim)?$/)).toHaveCount(0);
    await hrd.goto("/head-office/onboarding/");
    await expect(hrd).toHaveURL(/\/head-office\/data-karyawan\/$/);
    await hrd.locator("header").getByRole("button", { name: "Buka atau tutup menu" }).click();
    await expect(hrd.locator("[data-sidebar=content]").getByText("Onboarding", { exact: true })).toHaveCount(0);
    if (hrd.viewportSize()!.width === 360) await hrd.keyboard.press("Escape");
    const tab = hrd.getByRole("tab", { name: /^(Perlu )?pengganti( \d+)?$/i });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await hrd.reload();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await hrd.getByRole("tab", { name: /^Onboarding( berjalan)?( \d+)?$/i }).click();
    const lipat = hrd.getByRole("button", { name: "Buka atau tutup Onboarding berjalan" });
    await lipat.click();
    await expect(lipat).toHaveAttribute("aria-expanded", "true");
    await hrd.reload();
    await expect(lipat).toHaveAttribute("aria-expanded", "false");
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(baru.nama);
    await lihatKaryawanDariMenu(hrd, baru.nama);
    await expect(hrd.getByRole("heading", { name: "Dikerjakan karyawan" })).toBeVisible();
    for (const langkah of ["Terima seragam", "Meeting onboarding", "Masuk grup WA"]) {
      await hrd.getByRole("button", { name: "Centang " + langkah, exact: true }).click();
      const dialog = hrd.getByRole("dialog", { name: "Centang " + langkah + "?" });
      await dialog.getByRole("button", { name: "Centang", exact: true }).click();
      await expect(hrd.getByRole("button", { name: "Batalkan centang " + langkah, exact: true })).toBeVisible();
    }
    // Alur pengajuan perubahan Data diri diuji P15a.
    const sop = "SOP Uji " + kode;
    simpanContoh("sop-" + kode, sop, "SOP Outlet", ["Baca SOP uji sampai akhir."], kode);
    sql(`begin;
      update hrd.dokumen set versi_tampil_id=versi_terbaru_id,versi_konfirmasi_id=versi_terbaru_id,ikut_onboarding=true
        where drive_id=${literal("sop-" + kode)};
      insert into hrd.dokumen_konfirmasi(karyawan_id,versi_id)
        select k.id,d.versi_konfirmasi_id from hrd.karyawan k cross join hrd.dokumen d
        where k.nama_lengkap=${literal(baru.nama)} and d.drive_id<>${literal("sop-" + kode)} and d.ikut_onboarding
          and d.target in ('semua','team_outlet') and d.versi_konfirmasi_id is not null
        on conflict do nothing;
      commit;`);
    await karyawan.emulateMedia({ media: "screen" });
    await karyawan.goto(outlet + "panduan/");
    const { tautan: sopBelum, baris: barisSop } = await cariBarisPadaDaftarPanduan(karyawan, sop);
    await expect(barisSop).toContainText("Belum konfirmasi");
    await sopBelum.click();
    await paham.click();
    await expect(karyawan.getByRole("status").filter({ hasText: "Konfirmasi tercatat" })).toBeVisible();
    await karyawan.goto(outlet);
    await expect(karyawan.getByRole("heading", { name: "Halo, " + baru.nama })).toBeVisible();
    await expect(kartu.getByRole("link", { name: /^Tanda tangan SPK/ })).toHaveCount(0);
    await expect(kartu.getByRole("region", { name: "Progres onboarding" })).toHaveCount(0);
    await bandingP22(karyawan, info, "b-selesai");
    await hrd.reload();
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(baru.nama);
    await lihatKaryawanDariMenu(hrd, baru.nama);
    await expect(hrd.getByRole("heading", { name: /Onboarding selesai.*7 dari 7 langkah/i })).toBeVisible();
    await hrd.getByRole("button", { name: "Lihat langkah" }).click();
    await hrd.getByRole("button", { name: "Batalkan centang Terima seragam", exact: true }).click();
    await hrd.getByRole("dialog").getByRole("button", { name: "Batalkan centang", exact: true }).click();
    await expect(hrd.getByText(/^6 dari 7 langkah/)).toBeVisible();
    await expect(hrd.getByText("Batalkan centang onboarding", { exact: true })).toBeVisible();
  } finally { await Promise.all([admin.close(), manager.close(), crew.close(), petugas.close()]); }
});
