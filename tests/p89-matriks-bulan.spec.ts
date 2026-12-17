import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { hapusAkunSkenario, sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { gambarP89 } from "./p89-bukti";
import { contohPengajuan } from "./p89-fixture";

const des = "2026-12-01";
const nov = "2026-11-01";
const lama = "2025-01-01";
const wib = "2026-12-14T04:00:00Z";
const hrd = ["owner", "manager", "hrd"] as const;
const gaji = [...hrd, "finance"] as const;
const transfer = ["owner", "manager", "finance"] as const;
type Peran = typeof gaji[number] | "crew";
type Sumber = "gaji" | "checkpoint" | "berkah" | "ajuan" | "absen";
type Layar = {
  id: string; rute: string; label: string; peran: readonly Peran[]; sumber: Sumber;
  tabel?: string; panjang?: number; semua?: boolean; kalender?: boolean; buka?: "pengaturan" | "status";
};
const layar: Layar[] = [
  { id: "periode", rute: "head-office/periode-gaji/?bulan=2026-12", label: "Bulan periode", peran: gaji, sumber: "gaji", kalender: true },
  { id: "penyesuaian", rute: "head-office/tunjangan-penyesuaian/?bulan=2026-12", label: "Bulan periode", peran: ["owner", "hrd"],
    sumber: "gaji", tabel: "Tunjangan/Penyesuaian", kalender: true },
  { id: "transfer", rute: "head-office/transfer-karyawan/?bulan=2026-12&tab=tf1", label: "Bulan periode", peran: transfer,
    sumber: "gaji", tabel: "Pembayaran karyawan", kalender: true },
  { id: "kompensasi", rute: "head-office/kompensasi/", label: "Bulan periode", peran: transfer,
    sumber: "gaji", tabel: "Kompensasi", kalender: true },
  { id: "checkpoint", rute: "head-office/laporan-checkpoint/", label: "Bulan", peran: ["owner", "manager"],
    sumber: "checkpoint", tabel: "Laporan CheckPoint" },
  { id: "seblak-aktif", rute: "head-office/komponen-gaji/?tab=seblak-berkah", label: "Bulan Seblak Berkah", peran: hrd, sumber: "berkah", tabel: "Seblak Berkah" },
  { id: "seblak-pengaturan", rute: "head-office/komponen-gaji/?tab=seblak-berkah", label: "Bulan Seblak Berkah", peran: hrd, sumber: "berkah",
    tabel: "Pengaturan per Outlet", buka: "pengaturan" },
  { id: "seblak-riwayat", rute: "head-office/komponen-gaji/?tab=seblak-berkah", label: "Bulan Seblak Berkah", peran: hrd, sumber: "berkah", tabel: "Riwayat penerima" },
  { id: "seblak-outlet", rute: "head-office/komponen-gaji/?tab=seblak-berkah", label: "Bulan Seblak Berkah", peran: hrd, sumber: "berkah",
    tabel: "Status Outlet", buka: "status" },
  { id: "verifikasi", rute: "head-office/verifikasi-pengajuan/", label: "Bulan", peran: hrd, sumber: "ajuan", tabel: "Verifikasi pengajuan", semua: true },
  { id: "pengajuan-saya", rute: "outlet/pengajuan-saya/", label: "Bulan", peran: ["crew"], sumber: "ajuan", tabel: "Pengajuan saya", semua: true },
  { id: "riwayat-absen", rute: "outlet/riwayat-absen/", label: "Periode", peran: ["crew"], sumber: "absen", tabel: "Riwayat absen", panjang: 30 },
];

const rpc = (nama: string) => "**/rest/v1/rpc/" + nama;
const pegawai = (i: number) => ({
  id: "P89-G-" + i, nama: "Karyawan Uji " + i, jabatan: "Staff", outlet_id: "01", outlet: "Outlet Uji",
  nominal: { tf1: 100000, tf2: 50000, total: 150000 }, hasil: null, bolehRinci: true,
  ringkasanHadir: 2, alasan: null, terlambat: [],
});
const tanggal = (bulan: string, i: number) => bulan.slice(0, 8) + String(i).padStart(2, "0");

async function pasang(page: Page, sumber: Sumber, panjang: () => number) {
  const daftar = <T,>(buat: (i: number) => T) => Array.from({ length: panjang() }, (_, i) => buat(i + 1));
  if (sumber === "gaji") {
    await page.route("**/functions/v1/periode-gaji", (r) => r.fulfill({ json: {
      bulan: r.request().postDataJSON().bulan ?? des, orang: daftar(pegawai), bayar: [], slip: {}, tf1Beku: {},
      tidakTampil: [], ditutup: null, temuan: { perluDicek: 0, fotoBelum: 0, absenKosong: 0, bandingMenunggu: 0, izinMenunggu: 0 },
    } }));
    await page.route(rpc("hrd_p55_baca"), (r) => r.fulfill({ json: { ditutup: false, checkpoint: {}, nilai: {}, pembagian: {} } }));
    await page.route(rpc("hrd_p57_baca"), (r) => r.fulfill({ json: { rekening: [], transfer: [], freelance: [], voucher: [] } }));
    await page.route(rpc("hrd_p57_kompensasi"), (r) => r.fulfill({ json: daftar((i) => ({
      ...pegawai(i), id: "P89-K-" + i, nomor: "KP-MATRIKS-" + i, mulai: "2026-11-04", nominal: 40000,
      dibayar_pada: null, pemulihan: [],
    })) }));
    await page.route(rpc("fin_ringkasan_wallet"), (r) => r.fulfill({ json: { menunggu: 0 } }));
    await page.route(rpc("hrd_p58_wa_tersedia"), (r) => r.fulfill({ json: [] }));
  }
  if (sumber === "checkpoint") await page.route(rpc("hrd_laporan_checkpoint"), (r) => {
    const bulan = r.request().postDataJSON().data?.bulan || des;
    return r.fulfill({ json: { bulan, bulan_ini: des, bulan_tersedia: [lama, nov, des], boleh_sampling: false,
      baris: daftar((i) => ({ id: String(i), tanggal: tanggal(bulan, 1 + i % 28), jenis: "Tiba",
        outlet: "Outlet Uji " + i, outlet_id: "01", waktu: wib, batas: "10:00", jam_server: wib,
        offline: false, jarak_meter: 5, status: "Tepat", status_waktu: "Tepat" })),
    } });
  });
  if (sumber === "berkah") await page.route(rpc("hrd_berkah_baca"), (r) => {
    const bulan = r.request().postDataJSON().p_bulan ?? des;
    return r.fulfill({ json: {
      aktif: des, hari: "2026-12-11", bulan_tersedia: [lama, nov, des], outlet_diatur: true, audit: [],
      pengaturan: { bulan, nominal: 20000, jumlah_voucher: 1, salin_dari: null, revisi: 1 },
      outlet: daftar((i) => ({ id: String(i), nama: "Outlet Uji " + i, dapat: true, bonus: true, aplikasi: "GoFood" })),
      voucher: [{ voucher: 1, tanggal: tanggal(bulan, 24), mulai: bulan, nominal: 20000 }],
      hasil: daftar((i) => ({ id: i, voucher: 1, karyawan_id: "P89-S-" + i, nama: "Crew Uji " + i, outlet_id: String(i),
        dompet: "GoPay", status: "layak", kejadian: [], dibayar_pada: null, tujuan_lengkap: true, review: null })),
    } });
  });
  if (sumber === "ajuan") await page.route(rpc("hrd_m2_daftar"), (r) => r.fulfill({ json: [
    ...daftar((i) => ({ ...contohPengajuan, id: String(i), nomor: "P89-MATRIKS-" + i })),
    { ...contohPengajuan, id: "nov", nomor: "P89-NOV", tanggal: nov },
    { ...contohPengajuan, id: "jan", nomor: "P89-JAN", tanggal: lama },
  ] }));
  if (sumber === "absen") await page.route(rpc("hrd_riwayat_absen"), (r) => {
    const bulan = r.request().postDataJSON()?.bulan || "2026-12";
    return r.fulfill({ json: {
      bulan, hari_ini: "2026-12-14", pilihan_bulan: ["2025-01", "2026-11", "2026-12"],
      baris: daftar((i) => ({ tanggal: tanggal(bulan + "-01", i), masuk: null, pulang: null, jadwal: "libur",
        penolakan: null, banding: [], izin_hari: null, izin_sebagian: null, lembur: false, fase_banding: "lewat" })),
    } });
  });
}

function crewSQL(input: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Matriks P89 memerlukan Supabase lokal.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
    { input, stdio: ["pipe", "pipe", "pipe"] });
}

async function pilih(page: Page, pemilih: Locator, bulan: string) {
  await pemilih.click();
  await page.getByRole("button", { name: bulan, exact: true }).click();
  await expect(pemilih).toContainText(bulan);
}

async function buktiNav(nav: Locator, info: TestInfo, tahap: string) {
  const ukuran = () => nav.evaluate((el) => {
    let batas = innerHeight;
    for (let induk = el.parentElement; induk; induk = induk.parentElement) {
      const kotak = induk.getBoundingClientRect();
      if (/auto|scroll|hidden|clip/.test(getComputedStyle(induk).overflowY))
        batas = Math.min(batas, kotak.top + induk.clientTop + induk.clientHeight);
    }
    const kotak = el.getBoundingClientRect();
    const kontrol = [...el.querySelectorAll("button")].map((b) => {
      const r = b.getBoundingClientRect();
      return { atas: r.y, bawah: r.bottom, lebar: r.width, tinggi: r.height };
    });
    return { jarak: batas - kotak.bottom, tinggi: kotak.height, lebar: kotak.width, kontrol };
  });
  const awal = await ukuran();
  await nav.scrollIntoViewIfNeeded();
  const akhir = await ukuran();
  await info.attach(tahap, { body: JSON.stringify({ awal, akhir }), contentType: "application/json" });
  expect(akhir.kontrol).toHaveLength(5);
  expect(akhir.kontrol.every((b) => b.lebar > 0 && b.tinggi > 0)).toBe(true);
  expect(akhir.jarak).toBeGreaterThanOrEqual(15.5);
  for (const kontrol of await nav.getByRole("button").all()) await expect(kontrol).toBeInViewport({ ratio: 0.99 });
}

for (const kasus of layar) for (const peran of kasus.peran) {
  test("Matriks bulan P89 · " + kasus.id + " · " + peran, async ({ browser }, info) => {
    test.setTimeout(60_000);
    const alias = "qa-" + randomUUID().slice(0, 8);
    const sesi = peran === "crew" ? await sesiUji(alias, "inventory", true) : undefined;
    if (sesi) crewSQL(`update public.undangan u set peran='crew' from public.profil p
      where p.undangan_id=u.id and p.id='${sesi.user.id}';
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
      values ('${alias}','01','Crew Uji Bulan','Staff',true,'${sesi.user.id}');`);
    const context = await browser.newContext({ ...info.project.use, storageState: sesi ? storageUji(sesi) : await storagePeran(peran) });
    try {
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date(wib));
      const lebar = page.viewportSize()!.width;
      await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
      const simpanBukti = peran === kasus.peran[0];
      const pemilih = page.getByRole("button", { name: kasus.label, exact: true });
      const nav = page.getByRole("navigation", { name: "Pagination tabel", exact: true });
      const tabel = page.getByRole("table", { name: kasus.tabel ?? "Temuan periode", exact: true });
      const baris = tabel.locator("tbody tr:has(td:not([colspan]))");
      let jumlah = 25;
      await pasang(page, kasus.sumber, () => jumlah);
      for (jumlah of kasus.tabel ? [25, 26, kasus.panjang ?? 117] : [25]) {
        await page.goto("/" + kasus.rute);
        if (kasus.buka === "pengaturan") await page.getByRole("button", { name: "Pengaturan", exact: true }).click();
        await expect(pemilih).toBeEnabled({ timeout: 15_000 });
        const riwayat = kasus.id === "seblak-riwayat" || kasus.buka === "status";
        if (kasus.semua) await pilih(page, pemilih, "Desember 2026");
        if (riwayat) await pilih(page, pemilih, "November 2026");
        if (kasus.buka === "status") await page.getByRole("tab", { name: "Status outlet", exact: true }).click();
        await expect(baris).toHaveCount(kasus.tabel ? 25 : 7);
        await expect(pemilih).toContainText(riwayat ? "November 2026" : "Desember 2026");
        if (jumlah === 25) {
          await expect(nav).toHaveCount(0);
          await pemilih.click();
          const kisi = page.getByRole("group", { name: "Bulan 2026", exact: true });
          await expect(kisi.getByRole("button")).toHaveCount(12);
          await expect(kisi.getByRole("button", { name: riwayat ? "November 2026" : "Desember 2026", exact: true }))
            .toHaveAttribute("aria-pressed", "true");
          const oktober = kisi.getByRole("button", { name: "Oktober 2026", exact: true });
          if (kasus.kalender) await expect(oktober).toBeEnabled();
          else await expect(oktober).toBeDisabled();
          await expect(page.getByRole("button", { name: "Semua bulan", exact: true })).toHaveCount(kasus.semua ? 1 : 0);
          await page.getByRole("button", { name: "Tahun sebelumnya" }).click();
          await expect(page.getByRole("group", { name: "Bulan 2025", exact: true }).getByRole("button")).toHaveCount(12);
          await page.getByRole("button", { name: "Tahun berikutnya" }).click();
          await expect(kisi).toBeVisible();
          if (simpanBukti) await gambarP89(page, "bulan-" + kasus.id);
          if (kasus.semua) {
            await page.getByRole("button", { name: "Semua bulan", exact: true }).click();
            await expect(pemilih).toContainText("Semua bulan");
            await expect(nav).toHaveCount(1);
          } else {
            await page.keyboard.press("Escape");
            if (kasus.sumber !== "berkah") await pilih(page, pemilih, "November 2026");
          }
        } else {
          await buktiNav(nav, info, "ambang-" + jumlah);
          await nav.getByRole("button", { name: "Halaman terakhir", exact: true }).click();
          await expect(baris).toHaveCount(jumlah % 25);
          await buktiNav(nav, info, "halaman-terakhir-" + jumlah);
          await nav.getByRole("button", { name: "Halaman pertama", exact: true }).click();
          await expect(baris).toHaveCount(25);
          const ukuran = nav.getByRole("combobox", { name: "Baris per halaman" });
          await ukuran.click();
          await page.getByRole("option", { name: "50", exact: true }).click();
          await expect(ukuran).toContainText("50");
          await expect(baris).toHaveCount(Math.min(jumlah, 50));
          const terakhir = nav.getByRole("button", { name: "Halaman terakhir", exact: true });
          if (jumlah > 50) await terakhir.click();
          else await expect(terakhir).toBeDisabled();
          await expect(baris).toHaveCount(jumlah > 50 ? jumlah % 50 : jumlah);
          await buktiNav(nav, info, "ukuran-50-" + jumlah);
          if (simpanBukti && jumlah === (kasus.panjang ?? 117)) await gambarP89(page, "halaman-" + kasus.id);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      }
    } finally {
      await context.close();
      if (sesi) {
        crewSQL(`delete from hrd.karyawan where id='${alias}';`);
        hapusAkunSkenario(alias);
      }
    }
  });
}
