import { formatNamaOrang } from "../packages/domain/src/hrd/nama";
import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { bukaPengajuanKaryawan, lihatKaryawanDariMenu } from "./p59-aksi-karyawan";
import { portJalur } from "../scripts/lokal/port.mjs";

const jalur = portJalur();
const pendaftar = "/masuk/pendaftar/";
const karyawan = "/head-office/data-karyawan/";
const outlet = "/outlet/";
const lokasiP21a = "docs/modul/hrd/qa-screenshot/p21a";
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

async function opsi(page: Page, isian: string, nilai: string | RegExp, cari = false) {
  await (cari
    ? page.getByRole("button", { name: /^Outlet(?::|$)/ })
    : page.getByRole("combobox", { name: isian, exact: true })).click();
  await page.getByRole("option", { name: nilai }).click();
}

async function simpanBanding(page: Page, info: TestInfo, id: string, sempit = false) {
  if (!process.env.P15E_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const viewport = page.viewportSize()!;
  const lebar = viewport.width;
  const tinggi = sempit ? await page.evaluate(() => document.documentElement.scrollHeight) : viewport.height;
  if (tinggi > viewport.height) await page.setViewportSize({ width: lebar, height: tinggi });
  const aplikasi = await page.screenshot({ animations: "disabled", fullPage: sempit })
    .finally(async () => { if (tinggi > viewport.height) await page.setViewportSize(viewport); });
  const banding = await page.context().newPage();
  try {
    const berkas = pathToFileURL(resolve("docs/modul/hrd/referensi-mockup/mockup-hrd-lengkap.html"));
    await banding.goto(berkas.href);
    // Navigasi indeks mockup dapat menutupi bagian atas cuplikan ketika digulir.
    await banding.addStyleTag({ content: ".navmod { display: none }" });
    const layar = id === "hubung" ? "hubung" : "baru";
    const jenis = lebar === 360 ? "hp" : "desk";
    const mock = await banding.locator("#" + layar + " ." + jenis).first().screenshot({ animations: "disabled" });
    await banding.setViewportSize({ width: lebar * 2 + 44, height: 1200 });
    await banding.setContent(`<style>body{margin:0;background:#eee;font:16px system-ui}main{display:flex;align-items:flex-start;gap:12px;width:max-content;padding:8px}img{display:block}h2{font-size:16px;margin:0 0 6px}</style><main>${[[mock,id === "baru-rekening" || id === "baru-foto" ? "Mockup owner · acuan penunjuk langkah" : "Mockup owner"],[aplikasi,"Aplikasi lokal"]].map(([gambar,judul]) =>
      `<section><h2>${judul}</h2><img src="data:image/png;base64,${(gambar as Buffer).toString("base64")}"></section>`).join("")}</main>`);
    await banding.locator("main").screenshot({ path: "docs/modul/hrd/qa-screenshot/p15e/banding-" + id + "-" + lebar + "-terang.png" });
  } finally { await banding.close(); }
}

test("P15a · Masuk memberi jalur Daftar karyawan baru", async ({ page, baseURL }) => {
  await page.goto("/masuk/");
  await expect(page.getByRole("heading", { name: "Selamat datang" })).toBeVisible();
  await expect(page.getByText("Masuk ke SN System")).toBeVisible();
  await expect(page.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Klik di sini" })).toBeVisible();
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
  const nama = formatNamaOrang("Contoh Anggrek " + tanda);
  const namaPanggilan = formatNamaOrang("Anggrek " + tanda);
  const idKeluar = "P59-PENGGANTI-" + tanda;
  const pelamar = await browser.newContext({ ...info.project.use, baseURL, storageState: await sesiPendaftar(tanda) });
  const admin = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(await sesiUji("qa-p15a-hrd-" + tanda,"hrd",true)) });
  try {
    const akun = await pelamar.newPage();
    const hrd = await admin.newPage();
    await akun.goto("/central-kitchen/");
    await expect(akun).toHaveURL(pendaftar);
    await expect(akun.getByRole("heading", { name: "Hubungkan akunmu" })).toBeVisible();
    await akun.getByRole("button", { name: "Saya karyawan baru" }).click();
    await expect(akun.getByRole("heading", { name: "Daftar karyawan baru" })).toBeVisible();
    const lanjut = akun.getByRole("button", { name: "Lanjut", exact: true });
    await lanjut.click();
    await expect(akun.getByText("Isi outlet.", { exact: true })).toBeVisible();
    await expect(akun.getByRole("textbox", { name: "Nama lengkap", exact: true })).toBeFocused();
    await expect(akun.locator('[aria-current="step"]')).toHaveText("1Data kerja");
    await expect(akun.getByText(/Gmail: .{1,3}•••.+otomatis/)).toBeVisible();
    await optsDanNama(akun,nama);
    await optsJabatan(akun);
    await lanjut.click();
    await expect(akun.getByText("Isi nama panggilan.", { exact: true })).toBeVisible();
    await akun.getByRole("textbox", { name: "Nama panggilan" }).fill(namaPanggilan);
    const hp = akun.getByRole("textbox", { name: "No. HP", exact: true });
    await hp.fill("0700000000");
    await lanjut.click();
    await expect(akun.getByText("Nomor HP harus diawali 08 dan berisi 10–13 angka.")).toBeVisible();
    await expect(akun.getByText("Isi tanggal bergabung.", { exact: true })).toBeVisible();
    await hp.fill("+628000000000");
    await optsTanggalHariIni(akun, "Tanggal bergabung");
    await cekBilahPendaftaran(akun);
    await simpanBanding(akun,info,"baru-kerja",true);
    await lanjut.click();
    await expect(akun.getByRole("heading", { name: "Data diri", exact: true })).toBeVisible();
    await cekBilahPendaftaran(akun);
    await lanjut.click();
    await expect(akun.getByText("Isi tempat lahir.", { exact: true })).toBeVisible();
    const nik = akun.getByRole("textbox", { name: "NIK", exact: true });
    const pos = akun.getByRole("textbox", { name: "Kode pos", exact: true });
    await expect(nik).toBeFocused();
    await nik.fill("123");
    await pos.fill("123");
    await akun.getByRole("textbox", { name: "Tempat lahir", exact: true }).fill("Kota Uji");
    await optsTanggalHariIni(akun,"Tanggal lahir");
    await opsi(akun,"Jenis kelamin","Perempuan");
    await opsi(akun,"Ukuran seragam","M");
    await opsi(akun,"Provinsi","Jawa Timur");
    await opsi(akun,"Kota/Kabupaten","Kabupaten Nganjuk");
    await opsi(akun,"Provinsi","Jawa Barat");
    const kota = akun.getByRole("combobox", { name: "Kota/Kabupaten", exact: true });
    await kota.click();
    await expect(akun.getByRole("option",{ name:"Kabupaten Nganjuk",exact:true })).toHaveCount(0);
    await expect(akun.getByRole("option",{ name:"Kota Bandung",exact:true })).toBeVisible();
    await akun.getByRole("option",{ name:"Kota Bandung",exact:true }).click();
    const alamat = akun.getByRole("textbox", { name: "Alamat", exact: true });
    await alamat.fill("Alamat fiktif");
    await expect(alamat).toHaveValue("Alamat fiktif");
    await lanjut.click();
    for (const pesan of ["NIK harus tepat 16 angka.", "Kode pos harus tepat 5 angka.", "Umur harus 17–60 tahun."]) {
      await expect(akun.getByText(pesan, { exact: true })).toBeVisible();
    }
    await nik.fill(BigInt("0x" + randomBytes(6).toString("hex")).toString().padStart(16, "0"));
    await pos.fill("00000");
    await optsTanggalHariIni(akun,"Tanggal lahir", 25);
    await simpanBanding(akun,info,"baru-diri",true);
    await lanjut.click();
    await expect(akun.getByRole("heading", { name: "Rekening", exact: true })).toBeVisible();
    await cekBilahPendaftaran(akun);
    await lanjut.click();
    await expect(akun.getByText("Isi jenis rekening.", { exact: true })).toBeVisible();
    const bank = info.project.name !== "chromium-1280";
    await opsi(akun,"Jenis rekening",bank ? "Bank" : "E-wallet");
    await lanjut.click();
    await expect(akun.getByText(bank ? "Isi nama bank." : "Isi nama e-wallet.", { exact: true })).toBeVisible();
    const penyedia = akun.getByRole("textbox", { name: bank ? "Nama bank" : "Nama e-wallet", exact: true });
    await penyedia.fill("Contoh 12");
    await akun.getByRole("textbox", { name: bank ? "Nomor rekening" : "Nomor e-wallet", exact: true }).fill("00000000");
    await akun.getByRole("textbox", { name: "Atas nama", exact: true }).fill("Contoh");
    await lanjut.click();
    await expect(penyedia).toHaveAttribute("aria-invalid", "true");
    await expect(akun.getByText("Nama bank atau e-wallet hanya boleh berisi huruf dan spasi.")).toBeVisible();
    await penyedia.fill("Contoh");
    await simpanBanding(akun,info,"baru-rekening",true);
    await lanjut.click();
    await expect(akun.getByRole("heading", { name: "Foto", exact: true })).toBeVisible();
    await cekBilahPendaftaran(akun);
    await simpanBanding(akun,info,"baru-foto",true);
    const kirim = akun.getByRole("button", { name: "Kirim data" });
    await kirim.click();
    await expect(akun.getByText("Pilih foto karyawan.", { exact: true })).toBeVisible();
    await expect(akun.getByText("Pilih foto ktp.", { exact: true })).toBeVisible();
    const pilihKaryawan = akun.locator('[data-kolom-pengajuan="foto"] button').first();
    await expect(pilihKaryawan).toBeVisible();
    await expect(pilihKaryawan).toBeFocused();
    await expect(pilihKaryawan).toHaveAttribute("aria-invalid", "true");
    await expect(pilihKaryawan).toHaveAttribute("aria-describedby", /.+/);
    const foto = { name: "foto-fiktif.png", mimeType: "image/png", buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };
    await akun.locator('[data-kolom-pengajuan="foto"] input[type="file"]').setInputFiles(foto);
    await kirim.click();
    await expect(akun.getByText("Pilih foto ktp.", { exact: true })).toBeVisible();
    await akun.locator('[data-kolom-pengajuan="foto_ktp"] input[type="file"]').setInputFiles(foto);
    if (process.env.P21A_GAMBAR && info.project.name.startsWith("chromium")) {
      await mkdir(lokasiP21a, { recursive: true });
      await akun.getByRole("heading", { name: "Foto", exact: true }).locator("..").screenshot({
        path: lokasiP21a + "/foto-" + akun.viewportSize()!.width + ".png", animations: "disabled",
      });
    }
    await akun.getByRole("button", { name: "Perbesar foto karyawan" }).click();
    const pratinjau = akun.getByRole("dialog", { name: foto.name });
    await expect(pratinjau.getByRole("img", { name: "Foto karyawan" })).toBeVisible();
    await pratinjau.getByRole("button", { name: "Tutup" }).click();
    const kotakFoto = akun.locator('[data-kolom-pengajuan="foto"]');
    const pilihFoto = akun.waitForEvent("filechooser");
    await kotakFoto.getByRole("button", { name: "Ganti", exact: true }).click();
    await (await pilihFoto).setFiles({ ...foto, name: "foto-pengganti.png" });
    await expect(kotakFoto.getByText("foto-pengganti.png", { exact: true })).toBeVisible();
    await kotakFoto.getByRole("button", { name: "Hapus", exact: true }).click();
    await expect(kotakFoto.getByRole("button", { name: "Perbesar foto karyawan" })).toHaveCount(0);
    await kotakFoto.locator('input[type="file"]').setInputFiles(foto);
    const [terkirim] = await Promise.all([
      akun.waitForResponse("**/rest/v1/rpc/hrd_ajukan_data", { timeout: 30_000 }),
      kirim.click(),
    ]);
    expect(terkirim.ok()).toBe(true);
    await expect(akun.getByRole("heading", { name: "Data kamu sudah terkirim" })).toBeVisible();
    sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tanggal_keluar)
      values('${idKeluar}','03','Karyawan Keluar Uji ${tanda}','Staff',(now() at time zone 'Asia/Jakarta')::date);`);
    await hrd.goto(karyawan);
    await expect(hrd.getByRole("heading", { name: "Data Karyawan", exact: true })).toBeVisible();
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    const daftarKaryawan = hrd.getByRole("table", { name: "Data Karyawan", exact: true });
    const barisPemohon = daftarKaryawan.getByRole("row").filter({ hasText: nama });
    await expect(barisPemohon.getByRole("cell", { name: "Menunggu", exact: true })).toBeVisible();
    await expect(daftarKaryawan).not.toHaveAttribute("aria-busy", "true");
    await bukaPengajuanKaryawan(hrd, nama);
    await expect(hrd.getByRole("dialog").getByText(nama, { exact: true })).toBeVisible();
    await opsi(hrd, "Menggantikan *", "Bukan pengganti");
    await expect(hrd.getByRole("button", { name: "Setujui", exact: true })).toBeEnabled();
    const tersimpan = hrd.waitForResponse((r) => r.url().endsWith("/rpc/hrd_periksa_pengajuan"));
    const daftarSegar = hrd.waitForResponse((r) => r.url().endsWith("/rpc/hrd_daftar_karyawan") && r.ok());
    await hrd.getByRole("button", { name: "Setujui", exact: true }).click();
    expect((await tersimpan).ok()).toBe(true);
    await daftarSegar;
    await expect(daftarKaryawan).not.toHaveAttribute("aria-busy", "true");
    await lihatKaryawanDariMenu(hrd, nama);
    await expect(hrd.getByRole("heading", { name: "Data kerja" })).toBeVisible();
    await opsi(hrd,"Outlet","04-Pare", true);
    await hrd.getByRole("button", { name: "Simpan", exact: true }).click();
    await expect(hrd.getByRole("status").getByText("Data karyawan tersimpan.")).toBeVisible();
    await expect(hrd.getByText("Ubah data kerja", { exact: false }).first()).toBeVisible();
    await expect(hrd.getByRole("table", { name: "Riwayat" })
      .getByRole("cell", { name: "Outlet: 03 → 04", exact: true })).toBeVisible();

    await akun.reload();
    await expect(akun).toHaveURL(outlet);
    await expect(akun.getByRole("heading", { name: "Selamat bergabung, " + namaPanggilan, exact: true })).toBeVisible();
    await expect(akun.getByText(/04-Pare/)).toBeVisible();
    await expect(akun.getByText("Absen (Apps Script)", { exact: true })).toHaveCount(0);
    await akun.goto(outlet + "data-diri/");
    await expect(akun.getByRole("heading", { name: "Data diri", exact: true }).first()).toBeVisible();
    await expect(akun.getByText(nama,{ exact: true })).toBeVisible();
    await akun.getByRole("button", { name: "Ajukan perubahan" }).click();
    const panggilan = akun.getByRole("textbox", { name: "Nama panggilan" });
    await panggilan.fill(" ");
    await akun.getByRole("button", { name: "Kirim data" }).click();
    await expect(akun.getByText("Isi nama panggilan.", { exact: true })).toBeVisible();
    await expect(panggilan).toBeFocused();
    await panggilan.fill("Contoh Panggilan");
    await akun.getByRole("textbox", { name: "No. HP", exact: true }).fill("0700000000");
    await akun.getByRole("button", { name: "Kirim data" }).click();
    await expect(akun.getByText("Nomor HP harus diawali 08 dan berisi 10–13 angka.")).toBeVisible();
    await akun.getByRole("textbox", { name: "No. HP", exact: true }).fill("08000000001");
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
    const tanggal = new Date();
    const namaTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(tanggal);
    await hrd.getByRole("group", { name: "Tanggal keluar", exact: true }).getByRole("button").click();
    const hari = hrd.getByRole("button", { name: namaTanggal, exact: true });
    await expect(hari).toBeVisible();
    await hari.click();
    await hrd.getByRole("button", { name: "Simpan resign" }).click();
    await expect(hrd.getByText(/^Resign efektif .+\. Akses ditutup setelah tanggal itu\.$/)).toBeVisible();
    await akun.goto(outlet);
    await expect(akun.getByRole("heading", { name: "Selamat bergabung, " + namaPanggilan, exact: true })).toBeVisible();

    // Geser tanggal keluar satu hari ke belakang untuk mensimulasikan pergantian hari WIB.
    sql(`update hrd.karyawan set tanggal_keluar=(now() at time zone 'Asia/Jakarta')::date-1 where nama_lengkap='${nama}';`);
    await hrd.goto(karyawan);
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await lihatKaryawanDariMenu(hrd, nama);
    await expect(hrd.getByText("Karyawan sudah resign. Akses login dicabut. Aktifkan kembali untuk mengembalikannya.", { exact: true })).toBeVisible();
    await expect(hrd.getByText("Resign tersimpan.", { exact: true })).toHaveCount(0);
    await akun.goto(outlet);
    await expect(akun.getByRole("alert").getByText("Akses kamu sudah dicabut")).toBeVisible();
    await expect(akun).toHaveURL(/\/masuk\/$/);
    await expect(akun.getByRole("link", { name: "Absen (Apps Script)" })).toHaveCount(0);
  } finally {
    sql(`delete from hrd.karyawan where id='${idKeluar}';`);
    await Promise.all([admin.close(), pelamar.close()]);
  }
});

test("P15a · Manager bisa membaca detail kerja tanpa NIK atau rekening", async ({ browser, baseURL }, info) => {
  const tanda = randomUUID().slice(0, 8);
  const id = "UJI-MGR-" + tanda;
  const nama = formatNamaOrang("Contoh Telaga " + tanda);
  sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,bank)
    values('${id}','03','${nama}','Staff',true,'Bank Contoh');
    insert into hrd.karyawan_rahasia(karyawan_id,nik,nomor_rekening)
    values('${id}','uji-nik-4021','uji-rekening-4023');`);
  const context = await browser.newContext({ ...info.project.use, baseURL,
    storageState: storageUji(await sesiUji("qa-p15a-mgr-" + tanda, "manager", true)) });
  try {
    const page = await context.newPage();
    await page.goto(karyawan);
    await page.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    const baca = page.waitForResponse("**/rest/v1/rpc/hrd_detail_karyawan");
    await page.getByRole("button", { name: "Lihat detail " + nama, exact: true }).click();
    const respons = await baca;
    expect(respons.ok()).toBe(true);
    const data = await respons.json();
    expect(data).toMatchObject({ id, nama_lengkap: nama, outlet_id: "03" });
    for (const kunci of ["rahasia", "nik", "bank", "jenis_rekening", "nomor_rekening", "nama_pemilik_rekening", "foto_ktp"]) {
      expect(data).not.toHaveProperty(kunci);
    }
    await expect(page.getByRole("heading", { name: "Data kerja" })).toBeVisible();
    await expect(page.getByText(/4021|4023|Bank Contoh|^NIK$|^Nomor rekening$/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Buka data rahasia|Cabut akses|Simpan$/ })).toHaveCount(0);
  } finally { await context.close(); }
});

async function cekBilahPendaftaran(page: Page) {
  const bilah = page.locator("[data-bilah-aksi]");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => {
    const batas = (await bilah.boundingBox())!;
    return Math.abs(batas.y + batas.height - page.viewportSize()!.height);
  }).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
}

async function optsTanggalHariIni(page: Page, label: string, tahunLalu = 0) {
  await page.getByRole("group", { name: label, exact: true }).getByRole("button").click();
  const tanggal = new Date();
  if (tahunLalu) {
    tanggal.setDate(1);
    tanggal.setFullYear(tanggal.getFullYear() - tahunLalu);
    await opsi(page,"Tahun kalender",String(tanggal.getFullYear()));
  }
  const hari = new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  }).format(tanggal);
  await page.getByRole("button", { name: hari, exact: true }).click();
}

async function optsDanNama(page: Page, nama: string) {
  await opsi(page,"Outlet","03-Kaliombo", true);
  await page.getByRole("textbox", { name: "Nama lengkap" }).fill(nama);
}
async function optsJabatan(page: Page) { await opsi(page,"Jabatan","Staff"); }

test("P15a · pendaftar memilih nama di outlet dan HRD menyetujui pilihan", async ({ browser, baseURL }, info) => {
  const tanda = randomUUID().slice(0,8);
  const nama = formatNamaOrang("Contoh Uji Cempaka " + tanda);
  sql(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web) values
    ('UJI-${tanda}','03','${nama}','Staff',true),('LUAR-${tanda}','04','Contoh Luar ${tanda}','Staff',true);
    update hrd.karyawan set email='uji.p21a.lama.${tanda}'||chr(64)||'gmail.com' where id='UJI-${tanda}';`);
  const pelamar = await browser.newContext({ ...info.project.use, baseURL, storageState: await sesiPendaftar(tanda) });
  const admin = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(await sesiUji("qa-p15a-hrd-" + tanda,"hrd",true)) });
  try {
    const akun = await pelamar.newPage();
    const hrd = await admin.newPage();
    await akun.goto(pendaftar);
    await opsi(akun,"Outlet","04-Pare");
    await opsi(akun,"Nama","Contoh Luar " + tanda);
    const daftarNama = akun.waitForResponse((r) => r.url().endsWith("/rpc/hrd_nama_pendaftar") && r.ok());
    await opsi(akun,"Outlet","03-Kaliombo");
    const namaOutlet = await (await daftarNama).json() as { id: string; nama: string }[];
    const pilihan = namaOutlet.find((k) => k.nama === nama);
    expect(pilihan).toEqual({ id: expect.stringMatching(/^[a-f0-9-]{36}$/), nama });
    await expect(akun.getByRole("button", { name: "Kirim ke HRD" })).toBeDisabled();
    await opsi(akun,"Nama",nama);
    await simpanBanding(akun,info,"hubung");
    await akun.getByRole("button", { name: "Kirim ke HRD" }).click();
    await expect(akun.getByRole("heading", { name: "Data kamu sudah terkirim" })).toBeVisible();
    await expect(akun.getByRole("list", { name: "Status pendaftaran" }).getByRole("listitem")).toHaveCount(3);
    await expect(akun.getByRole("button", { name: "Segarkan status" }).locator("svg")).toHaveCount(1);
    await expect(akun.getByRole("button", { name: "Keluar", exact: true })).toBeVisible();
    if (process.env.P21A_GAMBAR && info.project.name.startsWith("chromium")) {
      await mkdir(lokasiP21a, { recursive: true });
      await akun.screenshot({ path: lokasiP21a + "/sukses-" + akun.viewportSize()!.width + ".png", animations: "disabled" });
    }
    await hrd.goto(karyawan);
    await hrd.getByRole("textbox", { name: "Cari nama atau ID" }).fill(nama);
    await bukaPengajuanKaryawan(hrd, nama);
    await expect(hrd.getByRole("dialog").getByText("Karyawan pilihan pendaftar")).toBeVisible();
    await expect(hrd.getByRole("dialog").getByText("Contoh Luar " + tanda)).toHaveCount(0);
    await hrd.getByRole("button", { name: "Setujui", exact: true }).click();
    await expect(hrd.getByRole("dialog")).toHaveCount(0);
    expect(sql(`select public.periksa_undangan_baru(jsonb_build_object('user',jsonb_build_object(
      'email','uji.p21a.lama.${tanda}'||chr(64)||'gmail.com',
      'app_metadata',jsonb_build_object('provider','google')))) #>> '{error,message}';`).trim()).toBe("AKSES_DICABUT");
    await akun.reload();
    await expect(akun).toHaveURL(outlet);
  } finally { await admin.close(); await pelamar.close(); }
});

test("P15e · Management tidak lagi melihat aksi impor web", async ({ browser, baseURL }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, baseURL,
    storageState: storageUji(await sesiUji("qa-p15a-owner-" + randomUUID().slice(0,8),"owner",true)) });
  try {
    const page = await konteks.newPage();
    await page.route("**/rest/v1/rpc/hrd_daftar_karyawan", (route) =>
      route.fulfill({ json: { karyawan: [], pengajuan: [], sudah_impor: false } }));
    await page.goto(karyawan);
    await expect(page.getByRole("heading", { name: "Data Karyawan", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /Impor/ })).toHaveCount(0);
  } finally { await konteks.close(); }
});
