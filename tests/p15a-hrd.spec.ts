import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { portJalur } from "../scripts/lokal/port.mjs";

const jalur = portJalur();
const pendaftar = "/masuk/pendaftar/";
const karyawan = "/head-office/data-karyawan/";
const outlet = "/outlet/";
const berkas = "tests/fixtures/p15a-master-karyawan.csv";
test.use({ storageState: { cookies: [], origins: [] }, actionTimeout: 12_000 });

function sql(query: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!jalur.id || url !== "http://127.0.0.1:" + jalur.api) throw new Error("Tes P15a memerlukan Supabase lokal.");
  return execFileSync("docker", ["exec","-i","supabase_db_" + jalur.id,"psql","-XqAt","-v","ON_ERROR_STOP=1","-U","postgres"], {
    input: query, stdio: ["pipe","pipe","pipe"], encoding: "utf8",
  });
}

async function sesiPendaftar(alias: string) {
  const email = ["uji.p15a." + alias,"gmail.com"].join("@");
  const sesi = randomUUID();
  const id = randomUUID();
  const refresh = randomBytes(8).toString("hex").slice(0,12);
  sql(`begin;
    insert into auth.users(id,email,instance_id,aud,role,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data,
       confirmation_token,recovery_token,email_change,email_change_token_new)
    values('${id}','${email}','00000000-0000-0000-0000-000000000000','authenticated','authenticated',now(),now(),now(),
      '{"provider":"google","providers":["google"]}','{"full_name":"Contoh Karyawan"}','','','','');
    insert into auth.sessions(id,user_id,aal,created_at,updated_at) values('${sesi}','${id}','aal1',now(),now());
    insert into auth.refresh_tokens(instance_id,token,user_id,session_id,revoked,created_at,updated_at)
      values('00000000-0000-0000-0000-000000000000','${refresh}','${id}','${sesi}',false,now(),now());
    commit;`);
  const respons = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
  });
  const sesiLokal = await respons.json();
  if (!respons.ok) throw new Error("Auth lokal gagal membuat sesi pendaftar (" + respons.status + ", " + sesiLokal.error_code + ").");
  return storageUji(sesiLokal);
}

async function opsi(page: Page, isian: string, nilai: string | RegExp) {
  await page.getByRole("combobox", { name: isian, exact: true }).click();
  await page.getByRole("option", { name: nilai }).click();
}

async function simpanBanding(page: Page, info: TestInfo, id: string, sempit = false) {
  if (!process.env.P15A_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const lebar = page.viewportSize()!.width;
  const bahan = "/tmp/p15a-mock-" + id + "-" + lebar + ".png";
  const [mock, aplikasi] = await Promise.all([readFile(bahan), page.screenshot({ animations: "disabled", fullPage: sempit })]);
  const banding = await page.context().newPage();
  try {
    await banding.setViewportSize({ width: lebar * 2 + 44, height: 1200 });
    await banding.setContent(`<style>body{margin:0;background:#eee;font:16px system-ui}main{display:flex;align-items:flex-start;gap:12px;width:max-content;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>${[[mock,"Mockup owner"],[aplikasi,"Aplikasi lokal"]].map(([gambar,judul]) =>
      `<section><h2>${judul}</h2><img src="data:image/png;base64,${(gambar as Buffer).toString("base64")}"></section>`).join("")}</main>`);
    await banding.locator("main").screenshot({ path: "docs/modul/hrd/qa-screenshot/p15a/banding-" + id + "-" + lebar + "-terang.png" });
  } finally { await banding.close(); }
}

test("P15a · Masuk memberi jalur Daftar karyawan baru", async ({ page, baseURL }, info) => {
  await page.goto("/masuk/");
  await expect(page.getByRole("heading", { name: "Selamat datang" })).toBeVisible();
  await expect(page.getByText("Masuk ke SN System")).toBeVisible();
  await expect(page.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Klik di sini" })).toBeVisible();
  await simpanBanding(page,info,"masuk");
  const sesi = await sesiPendaftar(randomUUID().slice(0,8));
  await page.addInitScript((sesiLokal) => {
    if (location.search === "?p15a=selesai") {
      for (const { name,value } of sesiLokal) localStorage.setItem(name,value);
    }
  }, sesi.origins[0].localStorage);
  await page.route("**/auth/v1/settings", (route) => route.fulfill({ json: { external: { google: true } } }));
  await page.route("**/auth/v1/authorize?**", (route) => route.fulfill({
    contentType: "text/html",
    body: "<script>location.replace(" + JSON.stringify(baseURL + "/masuk/?p15a=selesai") + ")</script>",
  }));
  await page.getByRole("button", { name: "Klik di sini" }).click();
  await expect(page).toHaveURL(pendaftar + "?daftar=baru");
  await expect(page.getByRole("heading", { name: "Daftar karyawan baru" })).toBeVisible();
});

test("P15a · pendaftar mengirim data, HRD setujui, lalu crew melihat data sendiri", async ({ browser, baseURL }, info) => {
  const tanda = randomUUID().slice(0,8);
  const nama = "Contoh Anggrek " + tanda;
  const namaPanggilan = "Anggrek " + tanda;
  const pelamar = await browser.newContext({ ...info.project.use, baseURL, storageState: await sesiPendaftar(tanda) });
  const admin = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(await sesiUji("qa-p15a-hrd-" + tanda,"hrd",true)) });
  try {
    const akun = await pelamar.newPage();
    const hrd = await admin.newPage();
    await akun.goto("/central-kitchen/");
    await expect(akun).toHaveURL(pendaftar);
    await expect(akun.getByRole("heading", { name: "Hubungkan akunmu" })).toBeVisible();
    await simpanBanding(akun,info,"hubung");
    await akun.getByRole("button", { name: "Saya karyawan baru" }).click();
    await expect(akun.getByRole("heading", { name: "Daftar karyawan baru" })).toBeVisible();
    const lanjut = akun.getByRole("button", { name: "Lanjut", exact: true });
    await lanjut.click();
    await expect(akun.getByText("Isi outlet.", { exact: true })).toBeVisible();
    await expect(akun.getByRole("combobox", { name: "Outlet", exact: true })).toBeFocused();
    await optsDanNama(akun,nama);
    await optsJabatan(akun);
    await lanjut.click();
    await expect(akun.getByText("Isi nama panggilan.", { exact: true })).toBeVisible();
    await akun.getByRole("textbox", { name: "Nama panggilan" }).fill(namaPanggilan);
    await simpanBanding(akun,info,"baru",true);
    await lanjut.click();
    await expect(akun.getByRole("heading", { name: "Data diri", exact: true })).toBeVisible();
    await lanjut.click();
    await expect(akun.getByText("Isi tempat lahir.", { exact: true })).toBeVisible();
    for (const label of ["Tempat lahir","Alamat","Provinsi","Kota/Kabupaten","Kode pos","Ukuran seragam","No. HP","NIK","No. KK"]) {
      await akun.getByRole("textbox", { name: label, exact: true }).fill("Contoh");
    }
    await optsTanggalHariIni(akun,"Tanggal lahir");
    await opsi(akun,"Jenis kelamin","Perempuan");
    await lanjut.click();
    await expect(akun.getByRole("heading", { name: "Rekening", exact: true })).toBeVisible();
    await lanjut.click();
    await expect(akun.getByText("Isi jenis rekening.", { exact: true })).toBeVisible();
    const bank = info.project.name !== "chromium-1280";
    await opsi(akun,"Jenis rekening",bank ? "Bank" : "E-wallet");
    await lanjut.click();
    await expect(akun.getByText(bank ? "Isi nama bank." : "Isi nama e-wallet.", { exact: true })).toBeVisible();
    for (const label of [bank ? "Nama bank" : "Nama e-wallet", bank ? "Nomor rekening" : "Nomor e-wallet", "Atas nama"]) {
      await akun.getByRole("textbox", { name: label, exact: true }).fill("Contoh");
    }
    await lanjut.click();
    await expect(akun.getByRole("heading", { name: "Foto", exact: true })).toBeVisible();
    const kirim = akun.getByRole("button", { name: "Kirim data" });
    await kirim.click();
    await expect(akun.getByText("Pilih foto karyawan.", { exact: true })).toBeVisible();
    await expect(akun.getByText("Pilih foto ktp.", { exact: true })).toBeVisible();
    const foto = { name: "foto-fiktif.png", mimeType: "image/png", buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };
    await akun.getByLabel("Foto karyawan", { exact: true }).setInputFiles(foto);
    await kirim.click();
    await expect(akun.getByText("Pilih foto ktp.", { exact: true })).toBeVisible();
    await akun.getByLabel("Foto KTP", { exact: true }).setInputFiles(foto);
    await kirim.click();
    await expect(akun.getByRole("heading", { name: "Menunggu persetujuan" })).toBeVisible();
    await hrd.goto(karyawan);
    await expect(hrd.getByRole("heading", { name: "Data Karyawan", exact: true })).toBeVisible();
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await expect(hrd.getByRole("button", { name: "Periksa pengajuan " + nama })).toBeVisible();
    await simpanBanding(hrd,info,"daftarkar");
    await hrd.getByRole("button", { name: "Periksa pengajuan " + nama }).click();
    await expect(hrd.getByRole("dialog").getByText(nama, { exact: true })).toBeVisible();
    await simpanBanding(hrd,info,"setuju");
    await hrd.getByRole("button", { name: "Setujui", exact: true }).click();
    const lihat = hrd.getByRole("button", { name: "Lihat detail " + nama });
    await expect(lihat).toBeVisible();
    await lihat.click();
    await expect(hrd.getByRole("heading", { name: "Data kerja" })).toBeVisible();
    await simpanBanding(hrd,info,"detkar",true);
    await opsi(hrd,"Outlet","04-Pare");
    await hrd.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(hrd.getByRole("status").getByText("Data karyawan tersimpan.")).toBeVisible();
    await expect(hrd.getByText("Ubah data kerja", { exact: false }).first()).toBeVisible();
    await expect(hrd.getByText("Outlet · 03 → 04", { exact: true })).toBeVisible();

    await akun.reload();
    await expect(akun).toHaveURL(outlet);
    await expect(akun.getByRole("heading", { name: "Halo, " + namaPanggilan, exact: true })).toBeVisible();
    await expect(akun.getByText(/04-Pare/)).toBeVisible();
    await expect(akun.getByRole("link", { name: "Absen (Apps Script)" })).toHaveAttribute("href", process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL!);
    await simpanBanding(akun,info,"berandaA");
    await akun.goto(outlet + "data-diri/");
    await expect(akun.getByRole("heading", { name: "Data diri", exact: true }).first()).toBeVisible();
    await expect(akun.getByText(nama,{ exact: true })).toBeVisible();
    await simpanBanding(akun,info,"diri");
    await akun.getByRole("button", { name: "Ajukan perubahan" }).click();
    const panggilan = akun.getByRole("textbox", { name: "Nama panggilan" });
    await panggilan.fill(" ");
    await akun.getByRole("button", { name: "Kirim data" }).click();
    await expect(akun.getByText("Isi nama panggilan.", { exact: true })).toBeVisible();
    await expect(panggilan).toBeFocused();
    await panggilan.fill("Contoh Panggilan");
    await akun.getByRole("button", { name: "Kirim data" }).click();
    await expect(akun.getByRole("status").getByText("Menunggu", { exact: true })).toBeVisible();

    for (const jalan of ["/central-kitchen/", karyawan]) {
      await akun.goto(jalan);
      await expect(akun.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    }
    if (info.project.name === "chromium-1280") await hrd.getByRole("button", { name: "Resign / dikeluarkan" }).click();
    else {
      await hrd.getByRole("button", { name: "Lainnya", exact: true }).last().click();
      await hrd.getByRole("menuitem", { name: "Resign / dikeluarkan" }).click();
    }
    await expect(hrd.getByRole("dialog", { name: /^Resign · / }).getByText("Pratinjau pembayaran")).toBeVisible();
    const tanggal = new Date(Date.now() - 86_400_000);
    const namaTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(tanggal);
    await hrd.getByRole("group", { name: "Tanggal keluar", exact: true }).getByRole("button").click();
    const hari = hrd.getByRole("button", { name: namaTanggal, exact: true });
    if (await hari.count() === 0 && Number(new Intl.DateTimeFormat("en", { day:"numeric",timeZone:"Asia/Jakarta" }).format(new Date())) === 1)
      await hrd.getByRole("button", { name: "Bulan sebelumnya" }).click();
    await expect(hari).toBeVisible();
    await hari.click();
    await simpanBanding(hrd,info,"resign");
    await hrd.getByRole("button", { name: "Simpan resign" }).click();
    await expect(hrd.getByText("Resign tersimpan.", { exact: true })).toBeVisible();
    await akun.goto(outlet);
    await expect(akun.getByRole("alert").getByText("Akses kamu sudah dicabut")).toBeVisible();
    await expect(akun).toHaveURL(/\/masuk\/$/);
    await expect(akun.getByRole("link", { name: "Absen (Apps Script)" })).toHaveCount(0);
  } finally { await admin.close(); await pelamar.close(); }
});

test("P15a · Manager bisa membaca detail kerja tanpa NIK, KK, atau rekening", async ({ browser, baseURL }, info) => {
  const tanda = randomUUID().slice(0, 8);
  const id = "UJI-MGR-" + tanda;
  const nama = "Contoh Telaga " + tanda;
  sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,bank)
    values('${id}','03','${nama}','Staff',true,'Bank Contoh');
    insert into hrd.karyawan_rahasia(karyawan_id,nik,kk,nomor_rekening)
    values('${id}','uji-nik-4021','uji-kk-4022','uji-rekening-4023');`);
  const context = await browser.newContext({ ...info.project.use, baseURL,
    storageState: storageUji(await sesiUji("qa-p15a-mgr-" + tanda, "manager", true)) });
  try {
    const page = await context.newPage();
    await page.goto(karyawan);
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    const baca = page.waitForResponse("**/rest/v1/rpc/hrd_detail_karyawan");
    await page.getByRole("button", { name: "Lihat detail " + nama }).click();
    const respons = await baca;
    expect(respons.ok()).toBe(true);
    const data = await respons.json();
    expect(data).toMatchObject({ id, nama_lengkap: nama, outlet_id: "03" });
    for (const kunci of ["rahasia", "nik", "kk", "bank", "jenis_rekening", "nomor_rekening", "nama_pemilik_rekening", "foto_ktp"]) {
      expect(data).not.toHaveProperty(kunci);
    }
    await expect(page.getByRole("heading", { name: "Data kerja" })).toBeVisible();
    await expect(page.getByText(/4021|4022|4023|Bank Contoh|^NIK$|^No\. KK$|^Nomor rekening$/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Buka data rahasia|Cabut akses|Simpan$/ })).toHaveCount(0);
  } finally { await context.close(); }
});

async function optsTanggalHariIni(page: Page, label: string) {
  await page.getByRole("group", { name: label, exact: true }).getByRole("button").click();
  const hari = new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  }).format(new Date());
  await page.getByRole("button", { name: hari, exact: true }).click();
}

async function optsDanNama(page: Page, nama: string) {
  await opsi(page,"Outlet","03-Kaliombo");
  await page.getByRole("textbox", { name: "Nama lengkap" }).fill(nama);
}
async function optsJabatan(page: Page) { await opsi(page,"Jabatan","Staff"); }

test("P15a · pendaftar mengetik nama dan HRD memilih kandidat di outlet tersebut", async ({ browser, baseURL }, info) => {
  const tanda = randomUUID().slice(0,8);
  const nama = "Contoh Uji Cempaka " + tanda;
  sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web) values
    ('UJI-${tanda}','03','${nama}','Staff',true),('LUAR-${tanda}','04','${nama}','Staff',true);`);
  const pelamar = await browser.newContext({ ...info.project.use, baseURL, storageState: await sesiPendaftar(tanda) });
  const admin = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(await sesiUji("qa-p15a-hrd-" + tanda,"hrd",true)) });
  try {
    const akun = await pelamar.newPage();
    const hrd = await admin.newPage();
    await akun.goto(pendaftar);
    await expect(akun.getByRole("combobox", { name: "Nama", exact: false })).toHaveCount(0);
    await optsDanNama(akun,nama);
    await akun.getByRole("button", { name: "Kirim ke HRD" }).click();
    await expect(akun.getByRole("heading", { name: "Menunggu persetujuan" })).toBeVisible();
    await hrd.goto(karyawan);
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await hrd.getByRole("button", { name: "Periksa pengajuan " + nama }).click();
    await hrd.getByRole("combobox", { name: "Karyawan yang cocok" }).click();
    await expect(hrd.getByRole("option", { name: nama + " · UJI-" + tanda })).toBeVisible();
    expect(await hrd.getByRole("option").count()).toBeLessThanOrEqual(3);
    await expect(hrd.getByRole("option", { name: /LUAR-/ })).toHaveCount(0);
    await hrd.getByRole("option", { name: nama + " · UJI-" + tanda }).click();
    await hrd.getByRole("button", { name: "Setujui", exact: true }).click();
    await expect(hrd.getByRole("dialog")).toHaveCount(0);
    await akun.reload();
    await expect(akun).toHaveURL(outlet);
  } finally { await admin.close(); await pelamar.close(); }
});

test("P15a · pratinjau CSV contoh dan pengiriman impor oleh Management", async ({ browser, baseURL }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, baseURL,
    storageState: storageUji(await sesiUji("qa-p15a-owner-" + randomUUID().slice(0,8),"owner",true)) });
  try {
    const page = await konteks.newPage();
    await page.route("**/rest/v1/rpc/hrd_daftar_karyawan", (route) =>
      route.fulfill({ json: { karyawan: [], pengajuan: [], sudah_impor: false } }));
    await page.route("**/rest/v1/rpc/hrd_impor_karyawan", async (route) => {
      const data = route.request().postDataJSON().data;
      expect(data).toHaveLength(2);
      expect(data[0]).toMatchObject({ id:"UJI-701", tampil_di_web:true, tanggal_tercatat:"2026-12-04" });
      expect(data[1]).toMatchObject({ id:"UJI-702", tampil_di_web:false, tanggal_keluar:"2026-12-03" });
      await route.fulfill({ json: { jumlah: 2, undangan: 0, perlu_dicek: 1 } });
    });
    await page.goto(karyawan);
    await page.getByRole("button", { name: "Impor data karyawan" }).click();
    await page.getByLabel("Berkas CSV").setInputFiles(berkas);
    await expect(page.getByText(/Email kosong/)).toBeVisible();
    await expect(page.getByRole("table", { name: "Pratinjau impor karyawan" }).getByText("Contoh Teratai")).toBeVisible();
    await page.getByRole("button", { name: "Impor", exact: true }).click();
    await expect(page.getByRole("status").getByText(/2 karyawan diimpor/)).toBeVisible();
  } finally { await konteks.close(); }
});
