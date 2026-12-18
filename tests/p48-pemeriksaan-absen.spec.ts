import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import type { HariAbsen, RekapAbsen } from "../apps/web/app/head-office/rekap-absen/data";
import type { FotoAbsen } from "../apps/web/app/head-office/periksa-foto/data";
import { contohPagination } from "./p21f-fixture-pagination";

const jalur = portJalur();
const dashboard = "/head-office/dashboard-hrd/";
const foto = "/head-office/periksa-foto/";
const rekap = "/head-office/rekap-absen/";
const riwayat = "/outlet/riwayat-absen/";

function sql(query: string) {
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P48 hanya berjalan di Supabase lokal.");
  }
  return execFileSync("docker", ["exec","-i","supabase_db_" + jalur.id,"psql","-XqAt","-v","ON_ERROR_STOP=1","-U","postgres"], {
    input: query, encoding: "utf8", stdio: ["pipe","pipe","pipe"],
  }).trim();
}

async function tangkap(page: Page, info: TestInfo, nama: string, tinggiHP?: number) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!process.env.P48_BUKTI || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p48";
  await mkdir(folder, { recursive: true });
  const viewport = page.viewportSize()!;
  try {
    if (lebar === 360 && tinggiHP) await page.setViewportSize({ width:lebar,height:tinggiHP });
    await page.screenshot({ path: folder + "/" + nama + "-" + lebar + ".png", animations: "disabled", fullPage: true });
  } finally {
    if (lebar === 360 && tinggiHP) await page.setViewportSize(viewport);
  }
}

async function tungguRekap(page: Page) {
  const tabel = page.getByRole("table",{ name:"Rekap per orang" });
  const memuat = page.getByRole("status",{ name:"Memuat dokumen…", exact:true });
  await expect.poll(async () => await memuat.count() === 0 || await tabel.getByRole("row").count() > 1,
    { timeout:30_000 }).toBe(true);
}

test("P48 HRD meninjau foto dan kelayakan, Crew menerima alasan", async ({ browser }, info) => {
  const kode = randomUUID().slice(0,8);
  const outlet = "P48-" + kode;
  const nama = { foto:"Crew Foto " + kode, tolak:"Crew Tolak " + kode, sah:"Crew Sah " + kode };
  const id = Object.fromEntries(Object.keys(nama).map((s) => [s,outlet + "-" + s]));
  const [pemotret, ditolak] = await Promise.all([
    sesiUji("qa-p48-a-" + kode,"inventory",true), sesiUji("qa-p48-b-" + kode,"inventory",true),
  ]);
  const a = String(pemotret.user.id), b = String(ditolak.user.id);
  const ids = Object.keys(nama).flatMap((subjek) => ["masuk","pulang"].map((jenis) => ({ subjek,jenis,bukti:randomUUID() })));
  const hari = new Date().toLocaleDateString("sv-SE",{ timeZone:"Asia/Jakarta" });
  const bulan = hari.slice(0,7);
  const opsi = { ...info.project.use, colorScheme: "light" as const };
  const ho = await browser.newContext({ ...opsi,storageState:await storagePeran("hrd") });
  const crew = await browser.newContext({ ...opsi,storageState:storageUji(ditolak) });
  const manager = await browser.newContext({ ...opsi,storageState:await storagePeran("manager") });
  const page = await ho.newPage();
  sql(`begin;
    update public.undangan u set peran='crew' from public.profil p where p.id in ('${a}','${b}') and p.undangan_id=u.id;
    insert into hrd.outlet(id,nama) values('${outlet}','Outlet QA ${kode}');
    insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
      batas_pulang_cepat_menit,mode_lembur,nominal_lembur) values('${outlet}','1900-01-01','09:45','21:45',5,30,'per_hari',0);
    insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,wajib_absen,tanggal_tercatat) values
      ('${id.foto}','${a}','${outlet}','${nama.foto}','Staff',true,true,date '${hari}'-45),
      ('${id.tolak}','${b}','${outlet}','${nama.tolak}','Staff',true,true,date '${hari}'-45),
      ('${id.sah}',null,'${outlet}','${nama.sah}','Staff',true,true,date '${hari}'-45),
      ('${outlet}-belum',null,'${outlet}','Crew Belum ${kode}','Staff',true,true,date '${hari}'-45);
    with versi as (
      insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
      values ('${outlet}',date '${hari}','Jadwal uji P48','hrd') returning id
    )
    insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
    select id,1,'${outlet}-belum','Crew Belum ${kode}','Staff','${outlet}',true,'1111111' from versi;
    insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
    values ${ids.map(({subjek,jenis,bukti}) => {
      const jam = subjek === "sah" ? (jenis === "masuk" ? "20:00" : "22:00") : (jenis === "masuk" ? "09:45" : "21:45");
      const lokasi = subjek === "tolak" && jenis === "masuk" ? "gps_gagal" : "dalam_radius";
      return `('${bukti}','${jenis}','${id.foto}','${id[subjek]}','${outlet}','${hari}',
        (date '${hari}'+time '${jam}') at time zone 'Asia/Jakarta',now(),false,'${lokasi}','${a}/${bukti}.jpg',${lokasi !== "dalam_radius"})`;
    }).join(",")};
    commit;`);
  try {
    const gambar = await page.evaluate(async () => {
      const kanvas = document.createElement("canvas");
      kanvas.width = 280;
      kanvas.height = 220;
      const ctx = kanvas.getContext("2d")!;
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0,0,280,220);
      ctx.fillStyle = "#475569";
      ctx.font = "bold 23px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Foto contoh",140,116);
      const blob = await new Promise<Blob>((resolve) => kanvas.toBlob((isi) => resolve(isi!),"image/jpeg"));
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    });
    await Promise.all(ids.map(async ({ bukti }) => {
      const respons = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/storage/v1/object/hrd-absensi/" + a + "/" + bukti + ".jpg", {
        method:"POST", headers:{ apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization:"Bearer " + pemotret.access_token, "Content-Type":"image/jpeg" }, body:Buffer.from(gambar),
      });
      expect(respons.status).toBe(200);
    }));
    await page.goto(dashboard);
    await expect(page.getByRole("heading",{ name:"Beranda HRD",exact:true })).toBeVisible();
    await expect(page.getByRole("table",{ name:"Absensi hari ini per Outlet" }).getByText("Outlet QA " + kode,{ exact:false })).toBeVisible();
    await expect(page.getByRole("link",{ name:/^[\d.]+ perizinan$/ })).toHaveAttribute("href","/head-office/verifikasi-pengajuan/?status=menunggu&jenis=izin");
    await expect(page.getByRole("link",{ name:"Periksa foto",exact:true }).last()).toHaveAttribute("href", /periksa-foto\/\?sejak=/);
    await tangkap(page,info,"dashhrd",1310);
    await page.getByRole("link",{ name:/Absensi hari ini/ }).click();
    await page.getByRole("textbox",{ name:"Cari nama" }).fill(kode);
    const belum = page.getByRole("table",{ name:"Rekap per orang" });
    await tungguRekap(page);
    await expect(belum.getByRole("row").filter({ hasText:"Crew Belum " + kode })).toBeVisible({ timeout:30_000 });
    await expect(belum.getByRole("row").filter({ hasText:nama.sah })).toHaveCount(0);
    await page.goto(dashboard);
    await page.getByRole("link",{ name:"Perlu pengganti",exact:true }).click();
    await expect(page.getByRole("tab",{ name:/Pengganti|pengganti/ })).toHaveAttribute("aria-selected","true");
    await page.goto(dashboard);
    await page.getByRole("link",{ name:"Periksa foto",exact:true }).last().click();
    await expect(page).toHaveURL(/periksa-foto/);
    const tabelFoto = page.getByRole("table",{ name:"Periksa foto" });
    await page.getByRole("textbox",{ name:"Cari nama" }).fill(kode);
    await expect(tabelFoto.getByRole("columnheader").nth(1)).toHaveText("Status");
    await expect(tabelFoto.getByRole("row").filter({ hasText:nama.foto })).toBeVisible();
    const perbesar = tabelFoto.getByRole("button",{ name:"Perbesar foto Masuk " + nama.foto });
    if (page.viewportSize()?.width === 1280) {
      await expect.poll(() => perbesar.locator("img").evaluate((el) => (el as HTMLImageElement).naturalWidth).catch(() => 0)).toBeGreaterThan(0);
    }
    await tangkap(page,info,"foto");
    await perbesar.focus();
    await perbesar.press("Enter");
    const besar = page.getByRole("dialog",{ name:/Foto absen/ });
    await expect(besar.getByRole("img",{ name:"Foto Masuk" })).toBeVisible();
    await besar.getByRole("tab",{ name:/Pulang/ }).click();
    const pulang = besar.getByRole("img",{ name:"Foto Pulang" });
    await expect.poll(() => pulang.evaluate((el) => (el as HTMLImageElement).naturalWidth).catch(() => 0)).toBeGreaterThan(0);
    await expect(besar.getByRole("checkbox",{ name:"Apron" })).toHaveCount(0);
    await tangkap(page,info,"foto-besar");
    await besar.getByRole("button",{ name:"OK",exact:true }).click();
    await expect(tabelFoto.getByRole("row").filter({ hasText:nama.foto })).toHaveCount(0);
    await tabelFoto.getByRole("button",{ name:"Tolak " + nama.tolak,exact:true }).click();
    const tolakFoto = page.getByRole("dialog",{ name:/Tolak absen/ });
    await expect(tolakFoto.getByRole("button",{ name:"Tolak absen" })).toBeDisabled();
    await tolakFoto.getByRole("textbox",{ name:/Alasan/ }).fill("Bukti foto perlu diperbarui");
    await tangkap(page,info,"foto-tolak");
    await tolakFoto.getByRole("button",{ name:"Tolak absen" }).click();
    await expect(page.getByText("1 pemeriksaan foto tersimpan.",{ exact:true })).toBeVisible();
    await expect(tabelFoto.getByRole("row").filter({ hasText:nama.tolak })).toHaveCount(0);

    const [permintaanRekap] = await Promise.all([
      page.waitForRequest((r) => r.url().endsWith("/rpc/hrd_p48_rekap")),
      page.goto(rekap + "?outlet=" + outlet),
    ]);
    expect(permintaanRekap.postDataJSON()).toMatchObject({ p_outlet:outlet });
    const tabelOrang = page.getByRole("table",{ name:"Rekap per orang" });
    await tungguRekap(page);
    const orang = tabelOrang.getByRole("row").filter({ hasText:nama.sah });
    await expect(orang).toBeVisible({ timeout:30_000 });
    await tangkap(page,info,"rekapabsen");
    await page.getByRole("tab",{ name:/Perlu dicek/ }).click();
    const cek = page.getByRole("table",{ name:"Perlu dicek" });
    await expect(cek.getByRole("columnheader").nth(1)).toHaveText("Status");
    await expect(cek.getByRole("row").filter({ hasText:nama.sah })).toContainText("Jam tidak wajar");
    const barisTolak = cek.getByRole("row").filter({ hasText:nama.tolak });
    await expect(barisTolak).toContainText("GPS gagal");
    await expect(barisTolak).toContainText("Foto ditolak");
    if (page.viewportSize()?.width === 360) {
      const gulir = await cek.locator("..").evaluate((el) => el.scrollWidth > el.clientWidth);
      expect(gulir).toBe(true);
    }
    await cek.getByRole("checkbox",{ name:new RegExp("Pilih " + nama.sah) }).check();
    await tangkap(page,info,"rekapabsen-cek");
    await page.getByRole("button",{ name:"Sah terpilih" }).click();
    await expect(page.getByText("1 hari disahkan.",{ exact:true })).toBeVisible();
    await expect(cek.getByRole("row").filter({ hasText:nama.sah })).toHaveCount(0);
    await cek.getByRole("button",{ name:new RegExp("^Tolak " + nama.tolak) }).click();
    const tolakHari = page.getByRole("dialog",{ name:/Tolak absen/ });
    await tolakHari.getByRole("textbox",{ name:/Alasan/ }).fill("Lokasi kerja belum terverifikasi");
    await tangkap(page,info,"rekapabsen-tolak");
    await tolakHari.getByRole("button",{ name:"Tolak absen" }).click();
    await expect(cek.getByRole("row").filter({ hasText:nama.tolak })).toHaveCount(0);
    await page.getByRole("tab",{ name:/Rekap per orang/ }).click();
    await orang.getByRole("link",{ name:/Lihat rincian/ }).click();
    const total = page.getByRole("region",{ name:"Total jam" });
    await expect(total).toContainText("2 j 0 m");
    await expect(page.getByRole("region",{ name:"Hadir" })).toContainText("1 hari");
    await tangkap(page,info,"rekapabsen-rinci",1130);
    await page.getByRole("button",{ name:/Jejak keputusan/ }).click();
    await expect(page.getByRole("dialog",{ name:"Jejak keputusan" })).toContainText("Hari disahkan");

    const halamanCrew = await crew.newPage();
    await halamanCrew.goto(riwayat);
    await expect(halamanCrew.getByRole("table",{ name:"Riwayat absen" })).toContainText("Ditolak HRD");
    await halamanCrew.getByRole("button",{ name:/Pengumuman, 2 belum dibaca/ }).click();
    await expect(halamanCrew.getByText("Bukti foto perlu diperbarui")).toHaveCount(1);
    await expect(halamanCrew.getByText("Lokasi kerja belum terverifikasi")).toHaveCount(1);
    const tautan = halamanCrew.getByRole("link",{ name:/Lokasi kerja belum terverifikasi/ });
    const tujuan = new URL((await tautan.getAttribute("href")) ?? "",halamanCrew.url());
    expect(tujuan.pathname).toBe(riwayat);
    expect(tujuan.searchParams.get("bulan")).toBe(bulan);
    await tautan.click();
    await expect(halamanCrew.getByRole("table",{ name:"Riwayat absen" }).getByRole("link",{ name:/Banding/ })).toBeVisible();
    const manajer = await manager.newPage();
    await manajer.goto(foto);
    await expect(manajer.getByRole("table",{ name:"Periksa foto" })).toBeVisible();
    await expect(manajer.getByRole("columnheader",{ name:"Aksi" })).toHaveCount(0);
  } finally {
    await Promise.all([ho.close(),crew.close(),manager.close()]);
    sql(`begin;
      delete from hrd.p48_putusan where subjek in ('${id.foto}','${id.tolak}','${id.sah}');
      delete from hrd.absen_kejadian where subjek_id in ('${id.foto}','${id.tolak}','${id.sah}');
      delete from hrd.jadwal_outlet_anggota where versi_id in (select id from hrd.jadwal_outlet_versi where outlet_id='${outlet}');
      delete from hrd.jadwal_outlet_versi where outlet_id='${outlet}';
      delete from hrd.karyawan where id in ('${id.foto}','${id.tolak}','${id.sah}','${outlet}-belum');
      delete from hrd.jam_kerja_outlet where outlet_id='${outlet}';
      delete from hrd.outlet where id='${outlet}';
      delete from hrd.pemberitahuan where penerima in ('${a}','${b}');
      commit;`);
  }
});

test("P48 rincian menghitung bulan penuh meski tabel berpindah halaman", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use,storageState:await storagePeran("manager") });
  try {
    const page = await konteks.newPage();
    const bulan = "2026-11";
    const jam = {
      berlaku_mulai:"1900-01-01", jam_masuk:"09:45", jam_pulang:"21:45",
      toleransi_telat_menit:5, batas_pulang_cepat_menit:30, mode_lembur:"per_hari",
    } as const;
    const hari: HariAbsen[] = Array.from({ length:26 },(_,i) => ({
      tanggal:bulan + "-" + String(26-i).padStart(2,"0"), masuk:"09:45", pulang:"21:45",
      jam, jadwal:"masuk", perlu_dicek:false, bagian_kosong:null, penolakan:null, banding:[],
      izin_hari:null, izin_sebagian:null, lembur:false, outlet_id:"01", outlet:"Outlet Contoh",
      revisi:null, sebab:[], jejak:[], belum_absen:false,
    }));
    const hasil: RekapAbsen = {
      sampai:bulan + "-30", tertutup:false, outlet:[{ id:"01",nama:"Outlet Contoh" }],
      orang:[{ id:"P48-REKAP",nama:"Crew Contoh",outlet_id:"01",outlet:"Outlet Contoh",hari }],
    };
    await page.route("**/rest/v1/rpc/hrd_p48_rekap",(route) => route.fulfill({ json:hasil }));
    await page.goto(rekap + "?bulan=" + bulan + "&karyawan=P48-REKAP");
    const ringkasan = page.getByRole("region",{ name:"Total jam" });
    await expect(ringkasan).toContainText("312 j 0 m");
    const pagination = page.getByRole("navigation",{ name:"Pagination tabel" });
    await expect(pagination).toBeVisible();
    await pagination.getByRole("button",{ name:"Halaman berikutnya" }).click();
    await expect(ringkasan).toContainText("312 j 0 m");
    await expect(page.getByRole("table",{ name:"Rincian per hari" }).getByRole("row")).toHaveCount(2);
    await page.getByRole("tab",{ name:/Perlu dicek/ }).click();
    await expect(ringkasan).toContainText("312 j 0 m");
    await expect(pagination).toHaveCount(0);
  } finally {
    await konteks.close();
  }
});

test("P48 daftar Rekap dan Periksa foto memakai tepi dan kaki tabel Supplier", async ({ browser, browserName }, info) => {
  test.skip(browserName !== "chromium","Perbandingan ukuran memakai Chromium di kedua lebar.");
  const [ho, ck] = await Promise.all([
    browser.newContext({ ...info.project.use,storageState:await storagePeran("manager") }),
    browser.newContext({ ...info.project.use,storageState:await storagePeran("inventory") }),
  ]);
  try {
    const [hrd, supplier] = await Promise.all([ho.newPage(),ck.newPage()]);
    await contohPagination(supplier,"supplier");
    const angka = Array.from({ length:26 },(_,i) => i + 1);
    const tanggal = "2026-11-26";
    const tanpaFoto: FotoAbsen[] = angka.map((n) => ({
      sumber:"crew", subjek:"P48-F-" + n, tanggal, nama:"Crew Contoh " + n, outlet_id:"01", outlet:"Outlet Contoh",
      bukti:[], masuk:null, pulang:null, status:"belum", atribut:[], alasan:null, revisi:null, terkunci:false,
    }));
    const kosong: HariAbsen = {
      tanggal, masuk:null, pulang:null, jam:null, jadwal:null, perlu_dicek:false, bagian_kosong:null, penolakan:null, banding:[],
      izin_hari:null, izin_sebagian:null, lembur:false, outlet_id:"01", outlet:"Outlet Contoh", revisi:null, sebab:[], jejak:[], belum_absen:false,
    };
    const daftar: RekapAbsen = {
      sampai:"2026-11-30", tertutup:false, outlet:[{ id:"01",nama:"Outlet Contoh" }],
      orang:angka.map((n) => ({ id:"P48-R-" + n,nama:"Crew Contoh " + n,outlet_id:"01",outlet:"Outlet Contoh",hari:[kosong] })),
    };
    await hrd.route("**/rest/v1/rpc/hrd_p48_foto",(route) => route.fulfill({ json:tanpaFoto }));
    await hrd.route("**/rest/v1/rpc/hrd_p48_rekap",(route) => route.fulfill({ json:daftar }));
    async function posisi(page: Page, nama: string) {
      const tabel = page.getByRole("table",{ name:nama });
      const halaman = page.getByRole("navigation",{ name:"Pagination tabel" });
      const pencarian = page.getByRole("toolbar",{ name:/Pencarian dan filter/ });
      const judul = page.getByRole("heading",{ level:1 });
      await expect(halaman).toBeVisible();
      const cari = pencarian.getByRole("textbox",{ name:/Cari/ }).or(pencarian.getByRole("searchbox",{ name:/Cari/ }));
      const kolom = pencarian.getByRole("button",{ name:"Kolom",exact:true });
      const [t,h,c,k,kaki] = await Promise.all([tabel.boundingBox(),judul.boundingBox(),cari.boundingBox(),
        kolom.boundingBox(),halaman.evaluate((nav) => {
          let kartu = nav.parentElement;
          while (kartu && getComputedStyle(kartu).overflowY !== "auto") kartu = kartu.parentElement;
          if (!kartu) throw new Error("Wadah gulir tabel tidak ditemukan.");
          return kartu.getBoundingClientRect().top + kartu.scrollHeight - kartu.scrollTop - nav.getBoundingClientRect().bottom;
        })]);
      return { tabel:t!.x-h!.x, filter:c!.x-h!.x, lebarCari:c!.width, barisCari:Math.abs(c!.y-k!.y), kaki };
    }
    await Promise.all([supplier.goto("/central-kitchen/supplier/"),hrd.goto(foto)]);
    const [acuan, periksa] = await Promise.all([posisi(supplier,"Supplier"),posisi(hrd,"Periksa foto")]);
    await hrd.goto(rekap + "?bulan=2026-11");
    const rekapOrang = await posisi(hrd,"Rekap per orang");
    for (const hasil of [periksa,rekapOrang]) {
      expect(Math.abs(hasil.tabel-acuan.tabel)).toBeLessThanOrEqual(2);
      expect(Math.abs(hasil.filter-acuan.filter)).toBeLessThanOrEqual(2);
      expect(Math.abs(hasil.kaki-acuan.kaki)).toBeLessThanOrEqual(2);
      expect(Math.abs(hasil.lebarCari-acuan.lebarCari)).toBeLessThanOrEqual(2);
      expect(hasil.barisCari).toBeLessThanOrEqual(2);
    }
  } finally {
    await Promise.all([ho.close(),ck.close()]);
  }
});
