import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import type { BarisAbsen, KalenderAbsen } from "../apps/web/app/outlet/riwayat-absen/data";

const idCrew = "P47-UJI";
const tanggal = "2026-12-28";
const hariIni = "2026-12-29";
const nomor = "BD-20261229-001";
const jam = {
  berlaku_mulai: "1900-01-01", jam_masuk: "09:45", jam_pulang: "21:45",
  toleransi_telat_menit: 5, batas_pulang_cepat_menit: 30, mode_lembur: "per_hari",
} as const;
const dasar: BarisAbsen = {
  tanggal, masuk: null, pulang: null, jadwal: null, perlu_dicek: false, jam,
  atribut: [], izin_hari: null, izin_sebagian: null, sebab_cepat: null, lembur: false,
  fase_banding: "normal", batas_banding: "2027-01-02T16:59:00Z", bagian_kosong: null,
  penolakan: null, bisa_banding_telat: false, banding: [],
};
const kosongPulang: BarisAbsen = { ...dasar, masuk: "09:45", bagian_kosong: "pulang" };

async function akunCrew() {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Fixture P47 hanya memakai Supabase lokal.");
  }
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p47-" + kode, "inventory", true);
  const id = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(id)) throw new Error("Akun uji P47 tidak valid.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `begin;
      update public.undangan u set peran='crew' from public.profil p where p.id='${id}' and p.undangan_id=u.id;
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
      values ('P47-${kode}','01','Crew Contoh P47','Staff',true,'${id}');
      commit;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
  return storageUji(sesi);
}

const rpc = (page: Page, nama: string, hasil: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (route) => route.fulfill({ json: hasil }));

async function foto(page: Page, nama: string) {
  const folder = process.env.P47_BUKTI;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled", fullPage: true });
}

test("P76 · Riwayat absen kembali ke periode terbaru saat periode pilihan kosong", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await konteks.newPage();
    await rpc(page, "hrd_pengumuman", []);
    await page.route("**/rest/v1/rpc/hrd_riwayat_absen", (route) => {
      const lama = route.request().postDataJSON()?.bulan === "2026-11";
      return route.fulfill({ json: { bulan: lama ? "2026-11" : "2026-12", hari_ini: hariIni,
        pilihan_bulan: ["2026-12", "2026-11"], baris: lama ? [] : [kosongPulang] } satisfies KalenderAbsen });
    });
    await page.goto("/outlet/riwayat-absen/?bulan=2026-11");
    const tabel = page.getByRole("table", { name: "Riwayat absen" });
    await tabel.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(page.getByRole("combobox", { name: "Periode", exact: true })).toContainText("Desember 2026");
    await expect(tabel.getByText("Pulang kosong", { exact: true })).toBeVisible();
  } finally {
    await konteks.close();
  }
});

test("P47 Crew meninjau riwayat dan mengajukan Banding dengan tanggal terikat", async ({ browser }, info) => {
  const konteks = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  try {
    const page = await konteks.newPage();
    await rpc(page, "hrd_pengumuman", []);
    await rpc(page, "hrd_pemberitahuan", { pesan: [], belum: 0 });
    let terkirim = false;
    await page.route("**/rest/v1/rpc/hrd_riwayat_absen", (route) => {
      const bulanLalu = route.request().postDataJSON()?.bulan === "2026-11";
      const kalender: KalenderAbsen = {
        bulan: bulanLalu ? "2026-11" : "2026-12", hari_ini: hariIni, pilihan_bulan: ["2026-12", "2026-11"],
        baris: bulanLalu ? [
          { ...kosongPulang, tanggal: "2026-11-30", fase_banding: "lewat", batas_banding: "2026-12-02T16:59:00Z" },
          { ...dasar, tanggal: "2026-11-29", jadwal: "libur" },
          { ...dasar, tanggal: "2026-11-28", masuk: "07:00", pulang: "15:40",
            jam: { ...jam, jam_masuk: "07:00", jam_pulang: "15:00", mode_lembur: "per_jam" } },
          { ...dasar, tanggal: "2026-11-27", masuk: "09:45", pulang: "21:45", lembur: true },
        ] : [
          { ...kosongPulang, tanggal: hariIni },
          { ...kosongPulang, banding: terkirim ? [{ id: "uji-p47", nomor, status: "Menunggu HRD", rincian: "lupa_absen", tf2: false }] : [] },
          { ...dasar, tanggal: "2026-12-27", masuk: "09:45", pulang: "21:45", perlu_dicek: true },
          { ...dasar, tanggal: "2026-12-26", masuk: "09:51", pulang: "21:45", atribut: ["Apron"] },
          { ...dasar, tanggal: "2026-12-25", masuk: "09:45", pulang: "21:45", lembur: true },
          { ...dasar, tanggal: "2026-12-24", atribut: ["Topi"] },
          ...Array.from({ length: 23 }, (_, i) => ({ ...dasar, tanggal: "2026-12-" + String(23 - i).padStart(2, "0") })),
        ],
      };
      return route.fulfill({ json: kalender });
    });
    await page.route("**/rest/v1/rpc/hrd_m2_konteks", (route) => {
      const dipilih = route.request().postDataJSON().data?.tanggal_banding;
      return route.fulfill({ json: {
        id: idCrew, nama: "Crew Contoh P47", outlet_id: "01", jabatan: "Staff", hari_ini: hariIni,
        batas_sesudah: 1, batas_mendadak: 3, kuota_sakit: 2, nominal_kompensasi: 40000, sakit: {}, rekan: [],
        banding: dipilih ? { ...kosongPulang, tanggal: dipilih } : undefined,
      } });
    });
    await page.route("**/rest/v1/rpc/hrd_m2_ajukan", (route) => {
      expect(route.request().postDataJSON().data).toMatchObject({
        jenis: "banding", rincian: "lupa_absen", tanggal, subjek_id: idCrew, absen_kosong: "pulang", alasan: "Perlu melengkapi jam pulang",
      });
      terkirim = true;
      return route.fulfill({ json: [{ nomor }] });
    });

    await page.goto("/outlet/riwayat-absen/");
    const tabel = page.getByRole("table", { name: "Riwayat absen" });
    const navigasi = page.getByRole("navigation", { name: "Pagination tabel" });
    await expect(tabel.getByRole("columnheader").nth(1)).toHaveText("Status");
    const barisHariIni = tabel.getByRole("row", { name: /29 Des.*Pulang kosong/ });
    await expect(barisHariIni).toBeVisible();
    await expect(barisHariIni.getByRole("link", { name: /Banding/ })).toHaveCount(0);
    await expect(tabel.getByText("Perlu dicek", { exact: true })).toHaveClass(/bg-violet/);
    await expect(tabel.getByText("Belum dicatat").first()).toBeVisible();
    await expect(tabel.getByText("Alpa", { exact: true })).toHaveCount(0);
    await expect(tabel.getByText("Apron")).toBeVisible();
    await expect(navigasi).toBeVisible();
    const hadir = page.getByRole("region", { name: "Hadir" });
    const lembur = page.getByRole("region", { name: "Lembur" });
    const atribut = page.getByRole("region", { name: "Pelanggaran atribut" });
    await expect(hadir.getByText("periode 1–29 Des", { exact: true })).toBeVisible();
    await expect(hadir).toContainText("2 hari");
    await expect(lembur.getByText("Jum, 25 Des", { exact: true })).toBeVisible();
    await expect(lembur).not.toContainText("mnt CK");
    await expect(atribut.getByText("Sab, 26 Des · Apron", { exact: true })).toBeVisible();
    await expect(atribut).not.toContainText("Topi");
    await expect(page.getByRole("region", { name: "Total jam" })).toContainText("24 j 0 m");
    const ukuran = await tabel.locator("..").evaluate((el) => ({ luar: el.clientWidth, isi: el.scrollWidth }));
    if (page.viewportSize()!.width === 360) expect(ukuran.isi).toBeGreaterThan(ukuran.luar);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await foto(page, "riwayat");

    await page.getByRole("combobox", { name: "Periode" }).click();
    await page.getByRole("option", { name: "November 2026" }).click();
    await expect(tabel.getByText("Libur", { exact: true })).toBeVisible();
    await expect(tabel.getByLabel("Lewat batas banding")).toBeVisible();
    await expect(navigasi).toHaveCount(0);
    await expect(tabel.getByRole("link", { name: /Banding/ })).toHaveCount(0);
    await expect(hadir.getByText("periode 1–30 Nov", { exact: true })).toBeVisible();
    await expect(lembur.getByText("Sab, 28 Nov · 40 mnt CK", { exact: true })).toBeVisible();
    await expect(atribut).toHaveText("Pelanggaran atribut0 kali");
    await expect(page.getByRole("region", { name: "Telat" })).toHaveText("Telat0 kali");
    await foto(page, "riwayat-lewat-batas");

    await page.getByRole("combobox", { name: "Periode" }).click();
    await page.getByRole("option", { name: "Desember 2026" }).click();
    await tabel.getByRole("link", { name: /Banding.*28 Des/ }).click();
    await expect(page).toHaveURL(/banding\/\?tanggal=2026-12-28/);
    await expect(page.getByRole("heading", { name: "Banding absensi" })).toBeVisible();
    await expect(page.getByText("Yang kosong · Jam pulang")).toBeVisible();
    await expect(page.getByText("Pengaju · Crew Contoh P47")).toBeVisible();
    await expect(page.getByRole("link", { name: "Kembali ke Riwayat absen" })).toBeVisible();
    await foto(page, "form-banding");
    await page.getByLabel("Alasan").fill("Perlu melengkapi jam pulang");
    await page.getByRole("button", { name: "Kirim banding" }).click();
    const pesan = page.getByText("Banding terkirim · " + nomor);
    await expect(pesan).toBeVisible();
    await expect(pesan).toHaveCount(1);
    await expect(page).toHaveURL(/riwayat-absen\/\?bulan=2026-12$/);
    await expect(tabel.getByText("Menunggu banding", { exact: true })).toBeVisible();
    await page.reload();
    await expect(tabel.getByText("Menunggu banding", { exact: true })).toBeVisible();
    await expect(pesan).toHaveCount(0);

    await page.goto("/outlet/banding/");
    await expect(page.getByText("Tidak ada catatan yang bisa dibanding pada tanggal ini.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Kirim banding" })).toBeDisabled();
  } finally {
    await konteks.close();
  }
});

test("P47 tepi daftar Riwayat absen mengikuti Supplier", async ({ browser }, info) => {
  const crew = await browser.newContext({ ...info.project.use, storageState: await akunCrew() });
  const inventory = await browser.newContext({ ...info.project.use, storageState: await storagePeran("inventory") });
  try {
    const riwayat = await crew.newPage();
    const supplier = await inventory.newPage();
    await rpc(riwayat, "hrd_riwayat_absen", {
      bulan: "2026-12", hari_ini: hariIni, pilihan_bulan: ["2026-12"],
      baris: [kosongPulang, { ...dasar, tanggal: "2026-12-27", atribut: ["Topi", "Apron", "Sarung tangan", "Sepatu"] }],
    });
    await Promise.all([riwayat.goto("/outlet/riwayat-absen/"), supplier.goto("/central-kitchen/supplier/")]);
    async function posisi(page: Page, nama: string) {
      const tabel = page.getByRole("table", { name: nama });
      const heading = page.getByRole("heading", { level: 1, name: nama });
      const filter = page.getByRole("toolbar", { name: /Pencarian dan filter/ });
      await expect(tabel).toBeVisible();
      await expect(filter).toBeVisible();
      const [t, h, f] = await Promise.all([tabel.boundingBox(), heading.boundingBox(), filter.boundingBox()]);
      return { tabel: t!.x - h!.x, filter: f!.x - h!.x };
    }
    await expect(riwayat.getByRole("region", { name: "Hadir" })).toHaveText("Hadir0 hari");
    await expect(riwayat.getByRole("region", { name: "Lembur" })).toHaveText("Lembur0 hari");
    await expect(riwayat.getByRole("region", { name: "Total jam" })).not.toContainText("yang sudah dihitung");
    const atribut = riwayat.getByRole("region", { name: "Pelanggaran atribut" });
    const keterangan = atribut.getByText("Min, 27 Des · Topi, Apron, Sarung tangan, Sepatu", { exact: true });
    await expect(keterangan).toBeVisible();
    const [kotakKeterangan, kartu] = await Promise.all([keterangan.boundingBox(), atribut.boundingBox()]);
    expect(kotakKeterangan!.x + kotakKeterangan!.width).toBeLessThan(kartu!.x + kartu!.width);
    const [layarRiwayat, layarSupplier] = await Promise.all([posisi(riwayat, "Riwayat absen"), posisi(supplier, "Supplier")]);
    expect(Math.abs(layarRiwayat.tabel - layarSupplier.tabel)).toBeLessThanOrEqual(2);
    expect(Math.abs(layarRiwayat.filter - layarSupplier.filter)).toBeLessThanOrEqual(2);
  } finally {
    await Promise.all([crew.close(), inventory.close()]);
  }
});

const tautanBanding = "590332b1-79a8-4030-b339-16697f03f149";
const pemberitahuan = "8c845e5f-39cd-481c-a994-236ec40220b6";
const ajuanP47 = {
  id: tautanBanding, nomor, jenis: "banding", rincian: "lupa_absen", status: "Menunggu HRD",
  tanggal, nama: "Crew Contoh P47", outlet: "Outlet Contoh", alasan: "Perlu melengkapi jam pulang",
  absen_kosong: "pulang", nominal: null, bukti: [], cek_sistem: "Menunggu data absen",
};

for (const peran of ["crew", "hrd"] as const) {
  test("P47 lonceng membuka Banding yang tepat untuk " + peran, async ({ browser }, info) => {
    const crew = peran === "crew";
    const storage = crew ? await akunCrew() : storageUji(await sesiUji("qa-p47-hrd-" + randomUUID(), "hrd", true));
    const konteks = await browser.newContext({ ...info.project.use, storageState: storage });
    try {
      const page = await konteks.newPage();
      const jalur = crew ? "/outlet/pengajuan-saya/" : "/head-office/verifikasi-pengajuan/";
      const judul = crew ? "Pengajuan saya" : "Verifikasi pengajuan";
      const kabar = crew ? "Hasil banding" : "Banding baru";
      const ajuan = crew ? { ...ajuanP47, status: "Disetujui" } : ajuanP47;
      await rpc(page, "hrd_pengumuman", []);
      await rpc(page, "hrd_m2_daftar", [
        { ...ajuan, id: "Banding-lain", nomor: "BD-20261228-002", alasan: "Catatan dari baris yang berbeda" },
        ajuan,
      ]);
      await rpc(page, "hrd_pemberitahuan", { belum: 1, pesan: [{
        id: pemberitahuan, judul: kabar, teks: "Pengajuan " + nomor,
        alamat: jalur + "?banding=" + tautanBanding, dikirim: "2026-12-28T14:00:00Z", dibaca: null,
      }] });
      let baca = 0;
      await page.route("**/rest/v1/rpc/hrd_baca_pemberitahuan", (route) => {
        expect(route.request().postDataJSON()).toMatchObject({ id: pemberitahuan });
        baca++;
        return route.fulfill({ json: null });
      });
      await page.goto(jalur);
      await expect(page.getByRole("table", { name: judul })).toBeVisible();
      await page.getByRole("button", { name: "Pengumuman, 1 belum dibaca" }).click();
      await page.getByRole("link", { name: new RegExp(kabar) }).click();
      await expect(page).toHaveURL(new RegExp("banding=" + tautanBanding));
      const detail = page.getByRole("dialog", { name: judul });
      await expect(detail.getByText("Perlu melengkapi jam pulang")).toBeVisible();
      await expect(detail.getByText("Catatan dari baris yang berbeda")).toHaveCount(0);
      expect(baca).toBe(1);
      await foto(page, "lonceng-" + peran);
      if (!crew) {
        await detail.getByRole("button", { name: "Setujui" }).click();
        await expect(page.getByRole("dialog", { name: "Setujui pengajuan" }).getByText(ajuan.alasan)).toBeVisible();
        await page.getByRole("button", { name: "Batal", exact: true }).click();
      } else {
        await detail.getByRole("button", { name: "Tutup" }).click();
      }
      await expect(page).not.toHaveURL(/banding=/);
      if (crew) {
        await page.getByRole("button", { name: "Lihat " + nomor }).click();
        await expect(detail.getByText(ajuan.alasan)).toBeVisible();
      }
    } finally {
      await konteks.close();
    }
  });
}
