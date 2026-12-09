import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { sesiUji, storageUji } from "./local-auth.mjs";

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
async function foto(page: Page,nama: string) {
  const folder = process.env.P37_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder,{ recursive:true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations:"disabled" });
}

test("P37 Crew mengirim izin dan membuka Banding serta Kompensasi", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p37-crew", "manager", true);
  const browserKonteks = await browser.newContext({ ...info.project.use,storageState:storageUji(sesi) });
  try {
    const page = await browserKonteks.newPage();
    await rpc(page,"peran_saya","crew");
    await rpc(page,"hrd_team_outlet",true);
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
    await expect(page.getByText(ajuan.nomor,{ exact:true })).toBeVisible();
    await expect(daftar.getByRole("columnheader").nth(1)).toHaveText("Status");
    await expect(page.getByRole("navigation",{ name:"Pagination tabel" })).toHaveCount(0);
    await foto(page,"pengajuan-saya");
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
    await foto(page,"kompensasi-crew");
  } finally { await browserKonteks.close(); }
});

test("P37 HRD wajib isi catatan penolakan dan Finance wajib menyiapkan bukti", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p37-hrd", "hrd", true);
  const browserKonteks = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await browserKonteks.newPage();
    let ditolak = false;
    await page.route("**/rest/v1/rpc/hrd_m2_daftar", (r) => r.fulfill({ json:[{ ...ajuan,
      status: ditolak ? "Ditolak" : "Menunggu HRD" }] }));
    await page.route("**/rest/v1/rpc/hrd_m2_putuskan", (r) => {
      expect(r.request().postDataJSON().data).toMatchObject({ id:ajuan.id,putusan:"Ditolak",catatan:"Catatan uji" });
      ditolak = true;
      return r.fulfill({ json:null });
    });
    await page.goto("/head-office/verifikasi-pengajuan/");
    await expect(page.getByRole("table",{ name:"Verifikasi pengajuan" })).toBeVisible();
    await expect(page.getByText("Tidak masuk · Sakit",{ exact:true })).toBeVisible();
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
    await expect(page.getByText("Ditolak",{ exact:true })).toBeVisible();

    await rpc(page,"peran_saya","finance");
    const kp = { ...ajuan,nomor:"KP-20261210-001",jenis:"kompensasi",rincian:"tidak_hadir",sebab:null,info:null,
      status:"Disetujui",nominal:40000,nama_penerima:"Penyelia Contoh",nama_absen:"Karyawan Contoh" };
    await rpc(page,"hrd_m2_daftar",[kp]);
    await rpc(page,"hrd_m2_wallet_status",{ [kp.id]:{ akun_wallet:"Wallet Outlet Contoh" } });
    await page.goto("/head-office/kompensasi/");
    await expect(page.getByRole("table",{ name:"Kompensasi" })).toBeVisible();
    await foto(page,"kompensasi-finance");
    await page.getByRole("button",{ name:"Transfer " + kp.nomor }).click();
    const transfer = page.getByRole("dialog",{ name:"Transfer kompensasi" });
    await expect(transfer.getByRole("button",{ name:"Tandai Sudah TF" })).toBeDisabled();
    await expect(transfer.getByLabel("Bukti transfer")).toBeVisible();
    await expect(transfer.getByText("Wallet · Wallet Outlet Contoh",{ exact:true })).toBeVisible();
    await foto(page,"transfer");
  } finally { await browserKonteks.close(); }
});

test("P37 Pengaturan Wallet memisahkan pilihan akun outlet dari supplier", async ({ browser }, info) => {
  const sesi = await sesiUji("qa-p37-wallet-setting", "owner", true);
  const browserKonteks = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await browserKonteks.newPage();
    await rpc(page,"fin_pengaturan_wallet",{ status:"tersambung",ada_token:true,terputus_pada:null,akun:[
      { id:"ck",nama:"Wallet Supplier Contoh",diizinkan:true },{ id:"outlet",nama:"Wallet Outlet Contoh",diizinkan:false },
    ] });
    await rpc(page,"hrd_m2_wallet_pengaturan",Array.from({ length:5 },(_,i) =>
      ({ outlet:"0" + (i+1),nama:"Outlet Contoh " + (i+1),akun:i===0 ? "outlet" : null })));
    await page.goto("/head-office/pengaturan-wallet/");
    await expect(page.getByRole("heading",{ name:"Wallet outlet untuk Kompensasi HRD" })).toBeVisible();
    await expect(page.getByRole("checkbox",{ name:"Wallet Supplier Contoh" })).toBeChecked();
    await expect(page.getByRole("checkbox",{ name:"Wallet Outlet Contoh" })).toHaveCount(0);
    await expect(page.getByRole("combobox",{ name:/Wallet outlet/ })).toHaveCount(5);
    await page.getByRole("combobox",{ name:"Wallet outlet 05" }).scrollIntoViewIfNeeded();
    await foto(page,"pengaturan-wallet");
    await page.getByRole("combobox",{ name:"Wallet outlet 02" }).click();
    await expect(page.getByRole("option",{ name:"Wallet Supplier Contoh" })).toHaveCount(0);
    await expect(page.getByRole("option",{ name:"Wallet Outlet Contoh" })).toHaveCount(0);
  } finally { await browserKonteks.close(); }
});
