import { buktiP45 } from "./p45-bukti";
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { periksaStatusKanan } from "./status-kanan";

const konteks = { id:"uji-spv", nama:"Penyelia Contoh", outlet_id:"01", jabatan:"SPV", hari_ini:"2026-12-10",
  batas_sesudah:1, batas_mendadak:3, kuota_sakit:2, nominal_kompensasi:40000, tenggat_banding:null, sakit:{},
  rekan:[{ id:"uji-rekan", nama:"Karyawan Contoh" }] };
const ajuan = { id:"uji-ajuan", nomor:"IZ-20261210-001", jenis:"izin", rincian:"tidak_masuk", status:"Menunggu HRD",
  nama:konteks.nama, outlet:"Outlet Contoh", outlet_id:"01", tanggal:konteks.hari_ini, alasan:"Keterangan uji",
  info:"Sakit ke-1 bulan ini", sebab:"sakit", catatan:null, masuk:null, pulang:null, absen_kosong:null,
  diperiksa:null, ditransfer:null, bukti:[], bukti_tf:null, nominal:null, nama_absen:null,
  nama_penerima:null, cek_sistem:"Menunggu data absen" };

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json: hasil }));

async function akunP37(peran: "crew" | "finance", jabatan: "Staff" | "SPV" = "Staff") {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P37 hanya memakai Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p37-" + kode,"inventory",true);
  const id = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("Akun uji P37 tidak valid.");
  execFileSync("docker", ["exec","-i","supabase_db_" + jalur.id,"psql","-Xq","-v","ON_ERROR_STOP=1","-U","postgres"], {
    input: `begin;
      update public.undangan u set peran='${peran}' from public.profil p where p.id='${id}' and p.undangan_id=u.id;
      ${peran === "crew" ? `insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
        values ('P37-${kode}','01','Karyawan Contoh','${jabatan}',true,'${id}');` : ""}
      commit;`,
    stdio: ["pipe","pipe","pipe"],
  });
  return storageUji(sesi);
}

async function foto(page: Page,nama: string) {
  const folder = process.env.P37_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder,{ recursive:true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations:"disabled" });
}

test("P37 Staff mengirim izin dan membuka Banding serta Kompensasi", async ({ browser }, info) => {
  const browserKonteks = await browser.newContext({ ...info.project.use,storageState:await akunP37("crew") });
  try {
    const page = await browserKonteks.newPage();
    await rpc(page,"hrd_pengumuman",[]);
    await rpc(page,"hrd_pemberitahuan",{ belum:0,pesan:[] });
    await rpc(page,"hrd_m2_konteks",konteks);
    await rpc(page,"hrd_m2_daftar",[ajuan]);
    await page.route("**/rest/v1/rpc/hrd_m2_ajukan", (r) => {
      expect(r.request().postDataJSON().data).toMatchObject({ jenis:"izin", rincian:"tidak_masuk", sebab:"sakit",
        tanggal:konteks.hari_ini, alasan:"Keterangan uji",bukti:[] });
      return r.fulfill({ json:[{ nomor:ajuan.nomor }] });
    });
    await page.goto("/outlet/pengajuan-saya/");
    const daftar = page.getByRole("table",{ name:"Pengajuan saya" });
    await expect(daftar).toBeVisible();
    await expect(daftar).not.toHaveAttribute("aria-busy", "true");
    await expect(page.getByText(ajuan.nomor,{ exact:true })).toBeVisible();
    await periksaStatusKanan(daftar);
    await expect(page.getByRole("navigation",{ name:"Pagination tabel" })).toHaveCount(0);
    await foto(page,"pengajuan-saya");
    await page.getByRole("button",{ name:"Lihat " + ajuan.nomor }).click();
    const detail = page.getByRole("dialog",{ name:"Pengajuan saya" });
    await expect(detail.getByText("Keterangan uji")).toBeVisible();
    await foto(page,"rincian-pengajuan");
    await page.keyboard.press("Escape");
    await page.getByRole("button",{ name:"Buat pengajuan" }).click();
    const buat = page.getByRole("menuitem",{ name:"Perizinan" });
    await expect(buat).toBeVisible();
    await foto(page,"buat-pengajuan");
    await buat.click();
    await expect(page.getByRole("heading",{ name:"Perizinan baru" })).toBeVisible();
    await expect(page.getByText(/sisa 2/)).toBeVisible();
    await foto(page,"perizinan");
    await page.getByLabel("Keterangan").fill("Keterangan uji");
    await page.getByRole("button",{ name:"Kirim pengajuan" }).click();
    await expect(page.getByText(/Pengajuan terkirim/)).toBeVisible();
    await page.goto("/outlet/banding/");
    await expect(page.getByRole("heading",{ name:"Banding absensi" })).toBeVisible();
    await expect(page.getByText("Absen tanggal ini")).toHaveCount(0);
    await foto(page,"banding");
    await page.getByRole("link",{ name:"Kembali ke Pengajuan saya" }).click();
    await expect(page).toHaveURL(/pengajuan-saya/);
    await page.goto("/outlet/kompensasi/");
    await expect(page.getByRole("heading",{ name:"Kompensasi",exact:true })).toBeVisible();
    await expect(page.getByRole("combobox",{ name:"Yang tidak masuk" })).toBeVisible();
    await expect(page.getByText(/Cek jadwal/)).toHaveCount(0);
    await expect(page.getByText(/Rp\s*40\.000|per orang/)).toHaveCount(0);
    await foto(page,"kompensasi-crew");
  } finally { await browserKonteks.close(); }
});

test("P37 HRD wajib isi catatan penolakan", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p37-hrd", "hrd", true);
  const browserKonteks = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await browserKonteks.newPage();
    let ditolak = false;
    await page.route("**/rest/v1/rpc/hrd_m2_daftar", (r) => r.fulfill({ json:[{ ...ajuan,
      status: ditolak ? "Ditolak" : "Menunggu HRD" },
      { ...ajuan, id: "uji-ditolak", nomor: "IZ-UJI-DITOLAK", status: "Ditolak" }] }));
    await page.route("**/rest/v1/rpc/hrd_m2_putuskan", (r) => {
      expect(r.request().postDataJSON().data).toMatchObject({ id:ajuan.id,putusan:"Ditolak",catatan:"Catatan uji" });
      ditolak = true;
      return r.fulfill({ json:null });
    });
    await page.goto("/head-office/verifikasi-pengajuan/");
    await expect(page.getByRole("table",{ name:"Verifikasi pengajuan" })).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: ajuan.nomor })).toContainText("Tidak masuk · Sakit");
    const aksiDitolak = page.getByRole("button",{ name:"Aksi IZ-UJI-DITOLAK", exact:true });
    await aksiDitolak.click();
    await expect(page.getByRole("menuitem")).toHaveText(["Lihat"]);
    await page.keyboard.press("Escape");
    await expect(aksiDitolak).toBeFocused();
    await foto(page,"verifikasi");
    await page.getByRole("button",{ name:"Filter Jenis" }).click();
    await expect(page.getByRole("option",{ name:"Perizinan" })).toBeVisible();
    await foto(page,"filter-jenis");
    await page.keyboard.press("Escape");
    await page.getByRole("button",{ name:"Aksi " + ajuan.nomor }).click();
    await page.getByRole("menuitem",{ name:"Tolak" }).click();
    const dialog = page.getByRole("dialog",{ name:"Tolak pengajuan" });
    await expect(dialog.getByRole("button",{ name:"Tolak",exact:true })).toBeDisabled();
    await foto(page,"tolak");
    await dialog.getByLabel("Catatan penolakan (wajib)").fill("Catatan uji");
    await dialog.getByRole("button",{ name:"Tolak",exact:true }).click();
    await expect(page.getByText("Pengajuan ditolak.",{ exact:true })).toBeVisible();
    const baris = page.getByRole("row").filter({ hasText: ajuan.nomor });
    await expect(baris.getByText("Ditolak",{ exact:true })).toBeVisible();
    await expect(baris.getByRole("button",{ name:"Lihat " + ajuan.nomor, exact:true })).toBeVisible();
  } finally { await browserKonteks.close(); }
});

test("P37 Finance wajib menyiapkan bukti transfer", async ({ browser },info) => {
  const browserKonteks = await browser.newContext({ ...info.project.use,storageState:await akunP37("finance") });
  try {
    const page = await browserKonteks.newPage();
    const kp = { ...ajuan,nomor:"KP-20261210-001",jenis:"kompensasi",rincian:"tidak_hadir",sebab:null,info:null,
      status:"Disetujui",nominal:40000,nama_penerima:"Penyelia Contoh",nama_absen:"Karyawan Contoh" };
    await rpc(page,"hrd_p57_baca",{ rekening: [], voucher: [], freelance: [], transfer: [] });
    await rpc(page,"hrd_p57_kompensasi",[{ id:kp.id, nomor:kp.nomor, nama:kp.nama_penerima, mulai:kp.tanggal,
      jabatan:"SPV", outlet:"Outlet Contoh", nominal:kp.nominal, akun:"Wallet Outlet Contoh", lengkap:true, pemulihan:[] }]);
    await page.goto("/head-office/kompensasi/");
    await expect(page.getByRole("table",{ name:"Kompensasi" })).toBeVisible();
    if (process.env.P44_GAMBAR && info.project.name.startsWith("chromium"))
      await page.screenshot({ path: `${process.env.P44_GAMBAR}/komp-${page.viewportSize()?.width}.png`, animations: "disabled" });
    await foto(page,"kompensasi-finance");
    await page.getByRole("button",{ name:"Aksi " + kp.nomor,exact:true }).click();
    await page.getByRole("menuitem",{ name:"Bayar",exact:true }).click();
    const transfer = page.getByRole("dialog",{ name:"Bayar" });
    await expect(transfer.getByRole("button",{ name:"Bayar",exact:true })).toBeDisabled();
    await expect(transfer.getByRole("button",{ name:"Pilih berkas",exact:true })).toBeVisible();
    await expect(transfer.getByText("Wallet · Wallet Outlet Contoh",{ exact:true })).toBeVisible();
    await expect(transfer.getByLabel("Biaya admin", { exact: true })).toHaveValue("0");
    if (process.env.P44_GAMBAR && info.project.name.startsWith("chromium"))
      await page.screenshot({ path: `${process.env.P44_GAMBAR}/komp-transfer-${page.viewportSize()?.width}.png`, animations: "disabled" });
    await foto(page,"transfer");
  } finally { await browserKonteks.close(); }
});

test("P37 Crew ditolak dari Head Office dan membaca hasil pengajuan lewat lonceng resmi", async ({ browser },info) => {
  const crew = await browser.newContext({ ...info.project.use,storageState:await akunP37("crew") });
  const hrd = await browser.newContext({ ...info.project.use,
    storageState:storageUji(await sesiUji("qa-p37-notifikasi-hrd","hrd",true)) });
  try {
    const page = await crew.newPage();
    await rpc(page,"hrd_pengumuman",[]);
    for (const path of ["/head-office/","/head-office/verifikasi-pengajuan/","/head-office/kompensasi/"]) {
      await page.goto(path);
      await expect(page.getByRole("heading",{ name:"Halaman ini bukan untuk peranmu" })).toBeVisible();
    }
    await page.goto("/outlet/kompensasi/");
    await expect(page.getByRole("heading", { name: "Kompensasi", exact: true })).toBeVisible();
    await page.goto("/outlet/perizinan/");
    await page.getByLabel("Keterangan").fill("Keterangan fiktif untuk uji lonceng");
    const [hasilKirim] = await Promise.all([
      page.waitForResponse((respons) => respons.url().endsWith("/rpc/hrd_m2_ajukan")
        && respons.request().method() === "POST"),
      page.getByRole("button", { name: "Kirim pengajuan" }).click(),
    ]);
    expect(hasilKirim.ok()).toBe(true);
    const pesanKirim = page.getByText(/Pengajuan terkirim · IZ-/);
    await expect(pesanKirim).toBeVisible();
    const nomor = (await pesanKirim.textContent())?.match(/IZ-\d{8}-\d{3,}/)?.[0];
    expect(nomor).toBeTruthy();

    const pemeriksa = await hrd.newPage();
    await pemeriksa.goto("/head-office/");
    await pemeriksa.getByRole("button",{ name:/^Pengumuman, \d+ belum dibaca$/ }).click();
    const panel = pemeriksa.getByRole("dialog",{ name:"Pengumuman" });
    const kabar = panel.getByRole("link",{ name:new RegExp(nomor!) });
    await expect(kabar).toHaveAttribute("href",/^\/head-office\/verifikasi-pengajuan\/\?pemberitahuan=[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i);
    await kabar.click();
    await expect(pemeriksa).toHaveURL(/\/head-office\/verifikasi-pengajuan\/$/);
    await expect(pemeriksa.getByRole("table",{ name:"Verifikasi pengajuan" })).toBeVisible();
    await pemeriksa.getByRole("searchbox",{ name:"Cari nama atau nomor" }).fill(nomor!);
    await pemeriksa.getByRole("button",{ name:"Aksi " + nomor }).click();
    await expect(pemeriksa.getByRole("menuitem")).toHaveText(["Lihat", "Tolak", "Setujui"]);
    await buktiP45(pemeriksa,"verifikasi-pengajuan");
    await pemeriksa.getByRole("menuitem",{ name:"Tolak" }).click();
    const tolak = pemeriksa.getByRole("dialog",{ name:"Tolak pengajuan" });
    await tolak.getByLabel("Catatan penolakan (wajib)").fill("Catatan uji lonceng");
    await tolak.getByRole("button",{ name:"Tolak",exact:true }).click();
    await expect(pemeriksa.getByText("Pengajuan ditolak.",{ exact:true })).toBeVisible();

    await page.reload();
    const lonceng = page.getByRole("button",{ name:/^Pengumuman, \d+ belum dibaca$/ });
    await lonceng.click();
    const hasil = page.getByRole("dialog",{ name:"Pengumuman" }).getByRole("link",{ name:new RegExp(nomor! + " ditolak") });
    await expect(hasil).toHaveAttribute("href",/^\/outlet\/pengajuan-saya\/\?pemberitahuan=[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i);
    const idPemberitahuan = new URLSearchParams((await hasil.getAttribute("href"))!.split("?")[1]).get("pemberitahuan");
    await foto(page,"lonceng-pengajuan");
    const [dibaca] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith("/rpc/hrd_baca_pemberitahuan")),
      hasil.click(),
    ]);
    expect(dibaca.ok()).toBe(true);
    expect(dibaca.request().postDataJSON()).toEqual({ id:idPemberitahuan });
    await expect(page).toHaveURL(/\/outlet\/pengajuan-saya\/$/);
    await expect(page.getByRole("row").filter({ hasText:nomor! }).getByText("Ditolak",{ exact:true })).toBeVisible();
    await expect(lonceng).toHaveCount(0);
  } finally { await Promise.all([crew.close(),hrd.close()]); }
});

test("P37 Pengaturan Wallet memisahkan pilihan akun outlet dari supplier", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p37-wallet-setting", "owner", true);
  const browserKonteks = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await browserKonteks.newPage();
    await rpc(page,"fin_pengaturan_wallet",{ status:"tersambung",ada_token:true,terputus_pada:null,akun:[
      { id:"ck",nama:"Wallet Supplier Contoh",diizinkan:true },{ id:"outlet",nama:"Wallet Outlet Contoh",diizinkan:false },
    ] });
    await rpc(page,"hrd_m2_wallet_pengaturan",["00","01","02","03","04","05","HO"].map((outlet) =>
      ({ outlet,nama:"Outlet Contoh " + outlet,akun:outlet==="01" ? "outlet" : null })));
    await page.goto("/head-office/pengaturan-wallet/");
    await page.getByRole("tab", { name: "Akun", exact: true }).click();
    await page.getByRole("tab", { name: "Pembayaran Supplier", exact: true }).click();
    await expect(page.getByRole("switch",{ name:"Wallet Supplier Contoh" })).toBeChecked();
    await expect(page.getByRole("switch",{ name:"Wallet Outlet Contoh" })).toHaveCount(0);
    await expect(page.getByRole("tab",{ name:"Akun", exact:true })).toHaveAttribute("aria-selected","true");
    await page.getByRole("tab", { name: "Pembayaran Karyawan", exact: true }).click();
    await expect(page.getByRole("combobox",{ name:/Wallet outlet/ })).toHaveCount(7);
    await page.getByRole("combobox",{ name:"Wallet outlet 05" }).scrollIntoViewIfNeeded();
    await foto(page,"pengaturan-wallet");
    await page.getByRole("combobox",{ name:"Wallet outlet 02" }).click();
    await expect(page.getByRole("option",{ name:"Wallet Supplier Contoh" })).toHaveCount(0);
    await expect(page.getByRole("option",{ name:"Wallet Outlet Contoh" })).toHaveCount(0);
  } finally { await browserKonteks.close(); }
});
