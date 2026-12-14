import { appendFile, mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { sqlP91 } from "./p91-lokal";

const hari = "2026-12-14";
const waktu = hari + "T08:00:00+07:00";
const bulan = hari.slice(0, 7) + "-01";
const tanggal = (i: number) => new Date(Date.UTC(2026, 11, 14 + i)).toISOString().slice(0, 10);

const layar = [
  { nama: "Ambil barang", url: "/head-office/checkpoint/", rpc: "hrd_daftar_ambil", peran: ["owner", "manager", "logistik"] },
  { nama: "Riwayat ambil barang", url: "/head-office/checkpoint/?tab=pantau", rpc: "hrd_daftar_ambil", peran: ["owner", "manager", "logistik"] },
  { nama: "Jadwal Khusus", url: "/head-office/atur-rute/", rpc: "hrd_atur_rute", peran: ["owner", "manager"] },
  { nama: "Maintenance", url: "/head-office/maintenance/", rpc: "hrd_daftar_maintenance", peran: ["owner", "manager"] },
  { nama: "Tugas maintenance", url: "/head-office/tugas-maintenance/", rpc: "hrd_daftar_maintenance", peran: ["owner", "logistik"] },
  { nama: "Laporan outlet ini", url: "/outlet/lapor-kerusakan/", rpc: "hrd_daftar_maintenance", peran: ["owner", "crew"] },
  { nama: "Laporan CheckPoint", url: "/head-office/laporan-checkpoint/", rpc: "hrd_laporan_checkpoint", peran: ["owner", "manager"] },
] as const;

function dataUji(tes: typeof layar[number], jumlah: number) {
  const baris = Array.from({ length: jumlah }, (_, i) => ({
    id: "p91-" + i, nomor: "CONTOH P91 " + (i + 1), outlet_id: "01", outlet: "Outlet Uji",
    tingkat: "Ringan", pelaksana: "Sendiri", aset: "Peralatan uji " + i, dibuat: waktu,
    lokasi: "Outlet", nominal: 10000, status: tes.nama === "Tugas maintenance" ? "Belum dikerjakan" : "Terverifikasi",
    validasi: "Valid", jatuh_tempo: waktu,
  }));
  switch (tes.rpc) {
    case "hrd_daftar_ambil": return { hari_ini: hari, koreksi: true, lapor: true, daftar: baris.map((r) => ({
      ...r, tanggal: hari, status: "Menunggu", supplier: "Supplier uji", antar_ke: "Outlet uji", tujuan: "01",
      barang: [{ nama: "Barang uji", jumlah: 2, satuan: "kg" }], boleh_lapor: true, boleh_koreksi: true,
    })) };
    case "hrd_atur_rute": return { rutin: [], lokasi: [], pengecualian: baris.map((_, i) => ({
      tanggal: tanggal(i), jenis: "Tidak jalan", keterangan: "Keterangan uji", outlet: [], tiba: [],
    })) };
    case "hrd_laporan_checkpoint": return { bulan, bulan_ini: bulan, bulan_tersedia: [bulan], boleh_sampling: true,
      baris: baris.map((r) => ({ ...r, tanggal: hari, jenis: "Tiba", status: "Tepat", waktu,
        status_waktu: "Tepat", batas: "17:00", jam_server: waktu, jarak_meter: 5, radius_meter: 100 })) };
    default: return { sekarang: waktu, outlet: "01", outlet_pelapor: [{ id: "01", nama: "Outlet Uji" }],
      aturan: { tarif: {}, maks_pokok: 0, pembulatan: 1000 }, bulan: [], laporan: baris };
  }
}

async function ukurKontrol(nav: Locator) {
  return nav.evaluate((el) => {
    const kotak = (node: Element) => {
      const { left, top, right, bottom } = node.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const viewport = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const pemotong = [viewport];
    let kaki = viewport.bottom;
    let wadahGulir = false;
    for (let wadah = el.parentElement; wadah; wadah = wadah.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(wadah);
      const potongX = /^(auto|scroll|clip|hidden)$/.test(overflowX);
      const potongY = /^(auto|scroll|clip|hidden)$/.test(overflowY);
      if (!potongX && !potongY) continue;
      const batas = kotak(wadah);
      const kiri = batas.left + wadah.clientLeft;
      const atas = batas.top + wadah.clientTop;
      pemotong.push({
        left: potongX ? kiri : viewport.left, right: potongX ? kiri + wadah.clientWidth : viewport.right,
        top: potongY ? atas : viewport.top, bottom: potongY ? atas + wadah.clientHeight : viewport.bottom,
      });
      if (potongY) kaki = Math.min(kaki, atas + wadah.clientHeight);
      if (/^(auto|scroll)$/.test(overflowY)) wadahGulir = true;
    }
    const kontrol = [...el.querySelectorAll("button, [role=combobox]")].filter((node) => node.getClientRects().length)
      .map((node) => ({ nama: node.getAttribute("aria-label") ?? node.getAttribute("role") ?? node.textContent,
        kotak: kotak(node) }));
    return { kontrol, pemotong, jarakBawah: kaki - kotak(el).bottom, wadahGulir };
  });
}

async function periksaPosisi(page: Page, nav: Locator, info: TestInfo, tahap: string, mentok = false) {
  const ukur = await ukurKontrol(nav);
  const { kontrol, pemotong, jarakBawah, wadahGulir } = ukur;
  const terpotong = kontrol.filter(({ kotak }) => pemotong.some((batas) => kotak.left < batas.left - 0.5 ||
    kotak.top < batas.top - 0.5 || kotak.right > batas.right + 0.5 || kotak.bottom > batas.bottom + 0.5));
  await info.attach(tahap, { body: JSON.stringify(ukur), contentType: "application/json" });
  if (process.env.P91_PAGINATION_BUKTI && info.project.name.startsWith("chromium")) {
    const folder = process.env.P91_PAGINATION_BUKTI;
    await mkdir(folder, { recursive: true });
    const judul = info.titlePath.at(-2)!;
    const layar = judul.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
    const id = layar + "," + info.project.name + "," + tahap;
    const batasKontrol = Math.max(...kontrol.map(({ kotak }) => kotak.bottom));
    await appendFile(folder + "/ukuran.csv", [id, kontrol.length, batasKontrol, jarakBawah, terpotong.length].join(",") + "\n");
    const contoh = judul.endsWith(" · owner") && (tahap === "26-awal" || tahap === "117-akhir-mentok");
    if (contoh) await page.screenshot({ path: folder + "/" + layar + "-" + info.project.name + "-" + tahap + ".png", animations: "disabled" });
  }
  expect.soft(kontrol.map(({ nama }) => nama)).toEqual([
    "Baris per halaman", "Halaman pertama", "Halaman sebelumnya", "Halaman berikutnya", "Halaman terakhir",
  ]);
  expect.soft(terpotong, tahap + " · tombol atau pemilih terpotong").toEqual([]);
  if (mentok) {
    expect.soft(wadahGulir).toBe(true);
    expect.soft(Math.abs(jarakBawah - 16), tahap + " · jarak bawah nyata").toBeLessThanOrEqual(1);
  }
}

async function gulirMentok(nav: Locator) {
  await nav.evaluate((el) => {
    for (let wadah = el.parentElement; wadah; wadah = wadah.parentElement) {
      if (/^(auto|scroll)$/.test(getComputedStyle(wadah).overflowY)) wadah.scrollTop = wadah.scrollHeight;
    }
  });
}

async function akunPagination(peran: (typeof layar)[number]["peran"][number]) {
  if (peran !== "crew") return storagePeran(peran);
  const akun = await sesiUji("qa-p91-pagination-" + randomUUID(), "inventory", true);
  sqlP91(`update public.undangan u set peran='crew' from public.profil p, fixture
    where p.id=(d->>'uid')::uuid and p.undangan_id=u.id`, { uid: akun.user.id });
  sqlP91(`insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
    select 'P91-'||left(d->>'uid',8),'01','Crew uji','Staff',true,(d->>'uid')::uuid from fixture`, { uid: akun.user.id });
  return storageUji(akun);
}

for (const tes of layar) for (const peran of tes.peran) {
  test.describe(tes.nama + " · " + peran, () => {
    test.use({ storageState: async ({}, pakai) => pakai(await akunPagination(peran)) });
    test("pagination untuk 25, 26 dan 117 baris di 720 px tinggi", async ({ page }, info) => {
      const viewport = page.viewportSize()!;
      await page.setViewportSize({ width: viewport.width, height: 720 });
      let jumlah = 25;
      await page.route("**/rest/v1/rpc/" + tes.rpc, (r) => r.fulfill({ json: dataUji(tes, jumlah) }));
      if (tes.rpc === "hrd_daftar_ambil") await page.route("**/rpc/hrd_checkpoint_hari", (r) => r.fulfill({ json: {
        sekarang: waktu, tanggal: hari, boleh_catat: true,
        rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" }, catatan: [], lokasi: [],
      } }));
      const nav = page.getByRole("navigation", { name: "Pagination tabel", exact: true });
      for (jumlah of [25, 26, 117]) {
        await page.goto(tes.url);
        if (tes.rpc === "hrd_atur_rute") await page.getByRole("tab", { name: "Jadwal Khusus" }).click();
        if (tes.nama === "Laporan outlet ini" && peran === "owner") {
          await page.getByRole("combobox", { name: "Outlet", exact: true }).click();
          await page.getByRole("option", { name: "Outlet Uji", exact: true }).click();
        }
        const tabel = page.getByRole("table", { name: tes.nama, exact: true });
        await expect(tabel.getByRole("row")).toHaveCount(26);
        if (jumlah === 25) { await expect(nav).toHaveCount(0); continue; }
        await expect(nav).toBeVisible();
        await periksaPosisi(page, nav, info, jumlah + "-awal");
        await gulirMentok(nav);
        await periksaPosisi(page, nav, info, jumlah + "-mentok", true);
        await nav.getByRole("combobox", { name: "Baris per halaman" }).click();
        await page.getByRole("option", { name: "50", exact: true }).click();
        await expect(tabel.getByRole("row")).toHaveCount((jumlah === 117 ? 50 : 26) + 1);
        await periksaPosisi(page, nav, info, jumlah + "-ukuran-50");
        const berikut = nav.getByRole("button", { name: "Halaman berikutnya" });
        let halaman = 1;
        while (await berikut.isEnabled()) {
          await periksaPosisi(page, nav, info, jumlah + "-sebelum-klik-" + halaman);
          await berikut.click();
          await expect(nav).toContainText(++halaman + " dari 3");
        }
        await periksaPosisi(page, nav, info, jumlah + "-akhir");
        await gulirMentok(nav);
        await periksaPosisi(page, nav, info, jumlah + "-akhir-mentok", true);
        await expect(tabel.getByRole("row")).toHaveCount((jumlah === 117 ? 17 : 26) + 1);
      }
    });
  });
}
