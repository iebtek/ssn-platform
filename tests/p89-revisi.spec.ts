import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { bekukanRekapGaji, siapkanRekapGaji, tampilkanRekap, type OverlayGaji, type SumberGaji } from "../packages/domain/src/hrd/rekap-gaji";
import { masukanOutlet } from "../packages/domain/test/p53-fixture.mjs";
import { portJalur } from "../scripts/lokal/port.mjs";
import { hapusAkunSkenario, sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";
import { contohPengajuan } from "./p89-fixture";

const rpc = (nama: string) => "**/rest/v1/rpc/" + nama;
const beranda = "/head-office/dashboard-hrd/";
const verifikasi = "/head-office/verifikasi-pengajuan/";
const rekap = "/head-office/rekap-absen/";
const calon = [
  { id: "P89-A", nama: "CREW UJI", tetap: true },
  { id: "P89-B", nama: "CREW UJI", tetap: false },
  { id: "P89-C", nama: " crew   uji ", tetap: false },
];

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

function sql(query: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Fixture P89 memerlukan Supabase lokal.");
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"],
  }).trim();
}

test("Rekap gaji membuka baris kejadian di Outlet lama", async ({ page }) => {
  const kode = "P89-" + randomUUID().slice(0, 8);
  const nama = "Crew Pindah " + kode;
  sql(`begin;
    insert into hrd.outlet(id,nama) values ('${kode}-A','${kode} Outlet Lama'),('${kode}-B','${kode} Outlet Baru');
    insert into hrd.karyawan(id,nama_lengkap,outlet_id,jabatan,tampil_di_web)
      values ('${kode}','${nama}','${kode}-A','Staff',true);
    insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
      select gen_random_uuid(),jenis,'${kode}','${kode}','${kode}-A',hari,
        (hari+pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,lokasi,'p89/${kode}/'||jenis||'.jpg',lokasi='gps_gagal'
      from (values ('masuk',time '09:00','gps_gagal'),('pulang',time '17:00','dalam_radius')) b(jenis,pukul,lokasi)
      cross join lateral (select (statement_timestamp() at time zone 'Asia/Jakarta')::date hari) d;
    update hrd.karyawan set outlet_id='${kode}-B' where id='${kode}';
    commit;`);
  try {
    await page.goto(beranda);
    const tautan = page.getByRole("link", { name: "Rekap " + kode + " Outlet Lama", exact: true });
    await expect(tautan.locator("xpath=ancestor::li")).toContainText("1 temuan");
    await expect(page.getByRole("link", { name: "Rekap " + kode + " Outlet Baru", exact: true })).toHaveCount(0);
    const permintaan = page.waitForRequest((r) => r.url().endsWith("/rpc/hrd_p48_rekap") && r.postDataJSON()?.p_outlet === kode + "-A");
    await tautan.click();
    await permintaan;
    await expect(page).toHaveURL(new RegExp(rekap + "\\?bulan=\\d{4}-\\d{2}&tab=perlu-dicek&outlet=" + kode + "-A"));
    const baris = page.getByRole("table", { name: "Perlu dicek" }).getByRole("row").filter({ hasText: nama });
    await expect(baris).toHaveCount(1);
    await expect(baris).toContainText("Outlet Lama");
  } finally {
    sql(`delete from hrd.absen_kejadian where subjek_id='${kode}';
      delete from hrd.karyawan where id='${kode}';
      delete from hrd.outlet where id in ('${kode}-A','${kode}-B');`);
  }
});

test("peringatan menyaring hari tanpa mengubah hitungan gaji dan slip", async () => {
  const sesi = await sesiUji("qa-p3a-owner", "owner", true);
  const bulan = "2025-05-01";
  const { tarif, dendaTelat } = masukanOutlet();
  const payload = JSON.parse(sql(`begin;
    insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,tanggal_tercatat,tanggal_keluar,skema_manual)
    values ('P89-GAJI-HO','HO','Crew Uji HO','Staff',true,'2025-01-01',null,'Normal'),
      ('P89-GAJI-AWAL','01','Crew Uji Awal','Staff',true,'2025-05-10',null,'Normal'),
      ('P89-GAJI-AKHIR','01','Crew Uji Akhir','Staff',true,'2025-01-01','2025-05-15','Normal');
    insert into hrd.absen_kejadian(id,jenis,pelaku_id,subjek_id,outlet_id,tanggal,waktu,diterima_pada,offline,lokasi,foto,perlu_dicek)
    select gen_random_uuid(),e.jenis,k.id,k.id,k.outlet_id,h.tanggal,
      (h.tanggal+e.pukul) at time zone 'Asia/Jakarta',statement_timestamp(),false,
      case when h.temuan and e.jenis='masuk' then 'gps_gagal' else 'dalam_radius' end,
      'p89/'||k.id||'/'||h.tanggal||'/'||e.jenis||'.jpg',h.temuan and e.jenis='masuk'
    from (values ('P89-GAJI-HO',date '2025-05-05',true),
      ('P89-GAJI-AWAL',date '2025-05-05',true),('P89-GAJI-AWAL',date '2025-05-12',false),
      ('P89-GAJI-AKHIR',date '2025-05-10',false),('P89-GAJI-AKHIR',date '2025-05-20',true)) h(id,tanggal,temuan)
    join hrd.karyawan k on k.id=h.id cross join (values ('masuk',time '10:00'),('pulang',time '18:00')) e(jenis,pukul);
    insert into hrd.p48_putusan(jenis,sumber,subjek,tanggal,putusan,akun)
    values ('hari','crew','P89-GAJI-AWAL','2025-05-12','sah','${sesi.user.id}'),
      ('hari','crew','P89-GAJI-AKHIR','2025-05-10','sah','${sesi.user.id}');
    insert into hrd.p54_tf1_beku(bulan,karyawan_id,nominal)
    values ('${bulan}','P89-GAJI-HO',10000);
    insert into hrd.p54_slip_resmi(bulan,karyawan_id,versi,terbit_pada,isi)
    values ('${bulan}','P89-GAJI-HO',1,statement_timestamp(),'{"id":"P89-GAJI-HO"}');
    select jsonb_build_object('asli',hrd.p54_masukan('${bulan}'),
      'layar',hrd_p54_sumber('${bulan}','${sesi.user.id}'));
    rollback;`)) as { asli: SumberGaji; layar: { sumber: SumberGaji; overlay: OverlayGaji; tanda: string } };

  expect(payload.asli.temuan.perluDicek - payload.layar.sumber.temuan.perluDicek).toBe(3);
  expect(payload.layar.sumber.orang).toEqual(payload.asli.orang);
  const { overlay, tanda } = payload.layar;
  const hitung = (data: SumberGaji) => {
    const sumber = { ...data, tarif: { ...tarif, periode: bulan }, denda: dendaTelat,
      orang: data.orang.filter((k) => k.id.startsWith("P89-GAJI-")) };
    return bekukanRekapGaji(siapkanRekapGaji(bulan, sumber, overlay), overlay.tf1Beku);
  };
  const sebelum = hitung(payload.asli);
  const sesudah = hitung(payload.layar.sumber);
  expect(sesudah.orang).toEqual(sebelum.orang);
  expect(sesudah.tidakTampil).toEqual(sebelum.tidakTampil);
  expect(sesudah.temuan.absenKosong).toBe(sebelum.temuan.absenKosong);

  const data = tampilkanRekap(sesudah, overlay, null, tanda);
  for (const id of ["P89-GAJI-AWAL", "P89-GAJI-AKHIR"]) {
    const orang = data.orang.find((o) => o.id === id);
    expect(orang?.hasil?.komponen.hadir).toBe(1);
    expect(orang?.nominal?.total).toBeGreaterThan(0);
  }
  const ho = data.orang.find((o) => o.id === "P89-GAJI-HO");
  expect(ho).toMatchObject({ hasil: null, riwayatTransfer: true, nominal: { tf1: 10000, tf2: null } });
  expect(data.slip["P89-GAJI-HO"]).toMatchObject({ versi: 1, isi: { id: "P89-GAJI-HO" } });
});

test("verifikasi mempertahankan penerima dan mengirim ID opsi nama kembar", async ({ page, hasTouch }) => {
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 520 : 720 });
  const ajuan = { ...contohPengajuan, jenis: "kompensasi", rincian: "tidak_hadir", sebab: null,
    nama_penerima: calon[0].nama, nama_absen: "Crew Tidak Masuk", nominal: 40000 };
  await page.route(rpc("hrd_m2_daftar"), (r) => r.fulfill({ json: [ajuan] }));
  await page.route(rpc("hrd_m2_penerima"), (r) => r.fulfill({ json: calon }));
  const dikirim: string[] = [];
  await page.route(rpc("hrd_m2_putuskan"), (r) => {
    dikirim.push(r.request().postDataJSON().data.penerima);
    return r.fulfill({ status: 204 });
  });
  await page.goto(verifikasi);
  for (const id of ["", "P89-B", "P89-C"]) {
    await page.getByRole("table").getByRole("button", { name: /Aksi P89-AJUAN/ }).click();
    await page.getByRole("menuitem", { name: "Setujui" }).click();
    const dialog = page.getByRole("dialog", { name: "Setujui pengajuan" });
    const penerima = dialog.getByRole("combobox", { name: "Penerima transfer", exact: true });
    await expect(penerima).toContainText("Crew Uji · P89-A (saat ini)");
    await penerima.click();
    for (const { id: kandidat } of calon) {
      await expect(page.getByRole("option", { name: new RegExp("^Crew Uji · " + kandidat) })).toHaveCount(1);
    }
    if (id) {
      const opsi = page.getByRole("option", { name: "Crew Uji · " + id, exact: true });
      if (hasTouch) await opsi.tap({ timeout: 6000 });
      else await opsi.click({ timeout: 6000 });
      await expect(penerima).toContainText("Crew Uji · " + id);
    } else {
      const saatIni = page.getByRole("option", { name: "Crew Uji · P89-A (saat ini)", exact: true });
      await expect(saatIni).toHaveAttribute("aria-selected", "true");
      await gambarP89(page, "revisi-penerima-kembar");
      if (hasTouch) await saatIni.tap({ timeout: 6000 });
      else await saatIni.click({ timeout: 6000 });
    }
    await expect(penerima).toHaveAttribute("aria-expanded", "false");
    await dialog.getByRole("button", { name: "Setujui", exact: true }).click({ timeout: 6000 });
    await expect(dialog).toHaveCount(0);
  }
  expect(dikirim).toEqual(["", "P89-B", "P89-C"]);
});

test("Crew mengirim ID yang tidak masuk meskipun tiga label namanya sama", async ({ browser }, info) => {
  const idAkun = randomUUID().slice(0, 8);
  const alias = "qa-" + idAkun;
  const sesi = await sesiUji(alias, "inventory", true);
  const uid = sesi.user.id;
  const id = "P89-OPS-" + idAkun;
  sql(`update public.undangan u set peran='crew' from public.profil p where p.undangan_id=u.id and p.id='${uid}';
    insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
    values ('${id}','01','Penyelia Uji','SPV',true,'${uid}');`);
  const context = await browser.newContext({ ...info.project.use, storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    await page.route(rpc("hrd_m2_konteks"), (r) => r.fulfill({ json: {
      id, nama: "Penyelia Uji", outlet_id: "01", jabatan: "SPV", hari_ini: "2026-12-14",
      batas_sesudah: 2, batas_mendadak: 2, kuota_sakit: 1, nominal_kompensasi: 40000, sakit: {},
      rekan: calon.map(({ id, nama }) => ({ id, nama })),
    } }));
    const dikirim: string[] = [];
    await page.route(rpc("hrd_m2_ajukan"), (r) => {
      dikirim.push(r.request().postDataJSON().data.absen);
      return r.fulfill({ json: [{ nomor: "P89-UJI" }] });
    });
    await page.route(rpc("hrd_m2_daftar"), (r) => r.fulfill({ json: [] }));
    await page.goto("/outlet/kompensasi/");
    const pilih = page.getByRole("combobox", { name: "Yang tidak masuk" });
    await pilih.click();
    for (const r of calon) await expect(page.getByRole("option", { name: "Crew Uji · " + r.id, exact: true })).toHaveCount(1);
    await page.getByRole("option", { name: "Crew Uji · P89-B", exact: true }).click();
    await pilih.click();
    await page.getByRole("option", { name: "Crew Uji · P89-C", exact: true }).click();
    await page.getByLabel("Alasan").fill("Pengajuan sintetis");
    await page.getByRole("button", { name: "Kirim kompensasi" }).click();
    await expect(page).toHaveURL(/terkirim=P89-UJI/);
    expect(dikirim).toEqual(["P89-C"]);
  } finally {
    await context.close();
    sql(`delete from hrd.karyawan where id='${id}';`);
    hapusAkunSkenario(alias);
  }
});

async function tidakTerpotong(page: Page, judul: string) {
  const daftar = page.getByRole("region", { name: "Daftar " + judul, exact: true });
  await expect(daftar).toBeVisible();
  const terpotong = await daftar.locator("li a, li p, li > div").evaluateAll((el) =>
    el.filter((node) => node.scrollWidth > node.clientWidth + 1).map((node) => node.textContent));
  expect(terpotong).toEqual([]);
  return daftar;
}

test("Beranda memberi ruang untuk angka panjang, rincian banyak Outlet dan dua tautan", async ({ page, hasTouch }) => {
  const lebar = page.viewportSize()!.width;
  await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
  const tempat = Array.from({ length: 15 }, (_, i) => ({
    id: "P89-" + i, nama: "Outlet Uji " + i + " dengan nama panjang", berikutnya: "2026-12-17",
    versi: null, anggota_jadwal: 0, terjadwal: 0, masuk: 0, telat: 0, belum: 0, lokasi: 0, belum_jam_masuk: false,
  }));
  const rincian = tempat.map((o) => ({ outlet_id: o.id, nama: o.nama, jumlah: 1234567 }));
  await page.route(rpc("hrd_p86_beranda"), (r) => r.fulfill({ json: {
    hari: "2026-12-13", dimuat: "2026-12-13T04:30:00Z", outlet: tempat, foto: { jumlah: 50_000_000, sejak: "2026-12-10" },
    pengajuan: { izin: 1234567, kompensasi: 9876543, banding: 2 }, freelance: 1, aktif: 10, pengganti: 2,
    onboarding: { berjalan: 3, menunggu_hrd: 1 }, gaji: { bulan: "2026-12-01", temuan: 2 }, celah: [],
    rincian: { foto: rincian, batas_banding: "2027-01-02T16:59:00Z", pengganti: rincian, gaji: rincian,
      onboarding: rincian.map((o) => ({ ...o, langkah: 4 })) },
  } }));
  await page.route(rpc("hrd_m2_daftar"), (r) => r.fulfill({ json: [] }));
  await page.goto(beranda);
  const daftar = await tidakTerpotong(page, "Verifikasi HRD");
  await expect(daftar.getByText(/Outlet Uji 14 dengan nama panjang/)).toBeVisible();
  const foto = daftar.getByRole("link", { name: "Periksa foto", exact: true }).locator("xpath=ancestor::li");
  await expect(foto.getByText("50.000.000 foto", { exact: true })).toHaveClass(/bg-warning/);
  const jadwal = await tidakTerpotong(page, "Jadwal dan pengganti");
  await expect(jadwal.getByRole("link", { name: "Belum tersedia" }).locator("xpath=ancestor::li")).toContainText("15 Outlet");
  await expect(page.getByText("15 kosong", { exact: true })).toHaveClass(/bg-destructive/);
  const rekapGaji = await tidakTerpotong(page, "Rekap gaji");
  const outletAkhir = rekapGaji.getByRole("link", { name: "Rekap Outlet Uji 14 dengan nama panjang", exact: true });
  await outletAkhir.scrollIntoViewIfNeeded();
  await expect(outletAkhir).toBeInViewport({ ratio: 0.99 });
  const onboarding = await tidakTerpotong(page, "Onboarding");
  await expect(onboarding.getByText("1.234.567 tugas belum selesai").first()).toBeVisible();
  await daftar.scrollIntoViewIfNeeded();
  await gambarP89(page, "revisi-beranda-isi");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  const perizinan = daftar.getByRole("link", { name: "1.234.567 perizinan", exact: true });
  const kompensasi = daftar.getByRole("link", { name: "9.876.543 kompensasi", exact: true });
  await kompensasi.scrollIntoViewIfNeeded();
  await expect(perizinan).toBeInViewport();
  await expect(kompensasi).toBeInViewport();
  await gambarP89(page, "revisi-beranda-tautan");
  for (const [label, jenis] of [["1.234.567 perizinan", "izin"], ["9.876.543 kompensasi", "kompensasi"]]) {
    const tautan = page.getByRole("link", { name: label, exact: true });
    if (hasTouch) await tautan.tap();
    else await tautan.click();
    await expect(page).toHaveURL(verifikasi + "?status=menunggu&jenis=" + jenis);
    await expect(page.getByRole("heading", { name: "Verifikasi pengajuan", exact: true })).toBeVisible();
    await page.goBack();
  }
});


test("kalender pengajuan muncul meski dibuka sebelum data bulan tersedia", async ({ page }) => {
  let lanjut!: () => void;
  const tunggu = new Promise<void>((selesai) => { lanjut = selesai; });
  await page.route(rpc("hrd_m2_daftar"), async (r) => {
    await tunggu;
    await r.fulfill({ json: [contohPengajuan] });
  });
  try {
    await page.goto(verifikasi);
    const pilih = page.getByRole("button", { name: "Bulan", exact: true });
    await pilih.click();
    await expect(page.getByRole("button", { name: "Semua bulan", exact: true })).toBeVisible();
    lanjut();
    const tahun = page.getByRole("group", { name: "Bulan 2026", exact: true });
    await expect(tahun.getByRole("button")).toHaveCount(12);
    await tahun.getByRole("button", { name: "Desember 2026", exact: true }).click();
    await expect(pilih).toContainText("Desember 2026");
  } finally {
    lanjut();
  }
});
