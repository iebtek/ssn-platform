import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const menuHrd = [
  ["data-karyawan", "Data Karyawan", ["owner", "manager", "hrd"]],
  ["freelance", "Freelance", ["owner", "manager", "hrd"]],
  ["jadwal", "Jadwal", ["owner", "manager", "hrd"]],
  ["dashboard-hrd", "Beranda HRD", ["owner", "manager", "hrd"]],
  ["rekap-absen", "Rekap absen", ["owner", "manager", "hrd"]],
  ["periksa-foto", "Periksa foto", ["owner", "manager", "hrd"]],
  ["periode-gaji", "Periode gaji", ["owner", "manager", "hrd", "finance"]],
  ["komponen-gaji", "Komponen Gaji", ["owner", "manager", "hrd"]],
  ["tunjangan-penyesuaian", "Tunjangan/Penyesuaian", ["owner", "hrd"]],
] as const;

const tujuan = [
  ["verifikasi-pengajuan", "Verifikasi pengajuan", ["owner", "manager", "hrd"]],
  ["kompensasi", "Kompensasi", ["owner", "manager", "finance"]],
  ["transfer-karyawan", "Pembayaran karyawan", ["owner", "manager", "finance"]],
  ["maintenance", "Maintenance", ["owner", "manager"]],
  ["tugas-maintenance", "Tugas maintenance", ["owner", "logistik"]],
  ["checkpoint", "Checkpoint Logistik", ["owner", "manager", "logistik"]],
  ["pengantaran-barang", "Pengantaran barang", ["owner", "manager", "purchasing", "logistik"]],
  ["laporan-checkpoint", "Laporan CheckPoint", ["owner", "manager"]],
  ["atur-rute", "Atur rute", ["owner", "manager"]],
] as const;
type Jabatan = "Staff" | "SPV" | "Wakil SPV";

async function gunakanPeran(peran: string, jabatan: Jabatan = "Staff") {
  if (peran !== "crew" && peran !== "finance") return storagePeran(peran);
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Fixture P35 hanya memakai Supabase lokal.");
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p35-" + kode, "inventory", true);
  const uid = String(sesi.user.id);
  const nama = peran === "crew" ? "Karyawan contoh" : "Tim Finance";
  if (!/^[a-f\d-]{36}$/.test(uid)) throw new Error("Akun uji P35 tidak valid.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: `begin;
      update auth.users set raw_user_meta_data=jsonb_build_object('full_name','${nama}') where id='${uid}';
      update public.undangan u set peran='${peran}' from public.profil p
        where p.id='${uid}' and p.undangan_id=u.id;
      ${peran === "crew" ? `insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id)
        values ('P35-${kode}','03','Karyawan contoh','${jabatan}',true,'${uid}');` : ""}
      commit;`,
    stdio: ["pipe", "pipe", "pipe"],
  });
  sesi.user.user_metadata.full_name = nama;
  return storageUji(sesi);
}

async function bukti(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P35_GAMBAR || !info.project.name.startsWith("chromium")) return;
  await mkdir(process.env.P35_GAMBAR, { recursive: true });
  await page.screenshot({ path: process.env.P35_GAMBAR + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled", style: "[data-sonner-toaster] { visibility:hidden }" });
}

async function bukaSidebar(page: Page, judul: string) {
  const tombol = page.locator("header").getByRole("button", { name: "Buka atau tutup menu" });
  await expect(tombol).toHaveAttribute("aria-expanded", /^(true|false)$/);
  if (await tombol.getAttribute("aria-expanded") === "false") await tombol.click();
  const sidebar = page.getByRole("navigation", { name: judul, exact: true });
  await expect(sidebar).toBeVisible();
  const grupTertutup = sidebar.locator("button[aria-expanded=false]");
  while (await grupTertutup.count()) {
    const label = (await grupTertutup.first().innerText()).trim();
    const tombolGrup = sidebar.getByRole("button", { name: label, exact: true });
    await tombolGrup.click();
    await expect(tombolGrup).toHaveAttribute("aria-expanded", "true");
  }
  return sidebar;
}

async function buktiMenu(page: Page, info: TestInfo, sidebar: Locator, nama: string) {
  if (!process.env.P35_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const area = sidebar.locator('xpath=ancestor::*[@data-sidebar="content"][1]');
  const panjang = await area.evaluate((el) => {
    el.scrollTop = 0;
    return el.scrollHeight > el.clientHeight;
  });
  await bukti(page, info, nama);
  if (panjang) {
    await area.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await bukti(page, info, nama + "-lanjutan");
  }
}

for (const peran of ["owner", "manager", "hrd", "finance", "logistik", "inventory", "purchasing"]) {
  test("P35 · menu dan akses Head Office " + peran, async ({ browser, baseURL }, info) => {
    const context = await browser.newContext({ ...info.project.use, baseURL, storageState: await gunakanPeran(peran) });
    try {
      const page = await context.newPage();
      await page.goto("/head-office/");
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
      const sidebar = await bukaSidebar(page, "Menu Head Office");
      for (const [jalur, , izin] of [...menuHrd, ...tujuan]) {
        const tampilDiMenu = jalur !== "kompensasi" && (izin as readonly string[]).includes(peran);
        const rute = "/head-office/" + jalur + "/";
        await expect(sidebar.locator('a[href="' + rute + '"]')).toHaveCount(tampilDiMenu ? 1 : 0);
      }
      await buktiMenu(page, info, sidebar, "menu-" + peran);
      await expect(sidebar.getByRole("link", { name: "Request jemput barang", exact: true })).toHaveCount(0);
      await expect(sidebar.locator('a[href="/head-office/ambil-barang/"]')).toHaveCount(0);
      for (const [jalur, label, izin] of tujuan) {
        const boleh = (izin as readonly string[]).includes(peran);
        await page.goto("/head-office/" + jalur + "/");
        const heading = jalur === "kompensasi" ? "Pembayaran karyawan" : label;
        await expect(main.getByRole("heading", { name: boleh ? heading : "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
        if (!boleh) continue;
        if (jalur === "kompensasi") {
          await expect(page).toHaveURL(/\/head-office\/transfer-karyawan\/\?tab=kompensasi$/);
          await expect(main.getByRole("tab", { name: /^Kompensasi/ })).toHaveAttribute("aria-selected", "true");
        }
        const logistikAktif = ["checkpoint", "pengantaran-barang", "laporan-checkpoint", "atur-rute"].includes(jalur);
        if (logistikAktif) await expect(main.getByText("Segera hadir", { exact: true })).toHaveCount(0);
        if (jalur === "checkpoint") {
          await expect(main.getByRole("region", { name: "Antar ke outlet", exact: true })).toBeVisible();
          if (["owner", "manager"].includes(peran)) {
            await main.getByRole("tab", { name: "Pantau", exact: true }).click();
            await expect(main.getByRole("heading", { name: "Antar ke outlet hari ini", exact: true })).toBeVisible();
          } else {
            await expect(main.getByRole("tab", { name: "Pantau", exact: true })).toHaveCount(0);
          }
        }
        if (jalur === "pengantaran-barang") {
          await expect(main.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true })).toBeVisible();
          await main.getByRole("tab", { name: "Pantau", exact: true }).click();
          await expect(main.getByRole("table", { name: "Riwayat pengantaran", exact: true })).toBeVisible();
        }
        if (!logistikAktif) await expect(main.getByRole("table", { name: label, exact: true })).toBeVisible();
        if (peran === "owner" || jalur === "tugas-maintenance") await bukti(page, info, "ho-" + jalur);
      }
      for (const [jalur, label, izin] of menuHrd) {
        const boleh = (izin as readonly string[]).includes(peran);
        await page.goto("/head-office/" + jalur + "/");
        await expect(main.getByRole("heading", { name: boleh ? new RegExp(jalur === "periode-gaji" ? "^Periode " : "^" + label) : "Halaman ini bukan untuk peranmu" }).first()).toBeVisible();
        if (boleh && jalur === "periode-gaji") {
          const jejak = page.getByRole("navigation", { name: "Jejak halaman" });
          await expect(jejak.getByRole("link")).toHaveText(["Head Office", "HRD", "Gaji"]);
          await expect(jejak.getByRole("link", { name: "Gaji" })).toHaveAttribute("href", "/head-office/periode-gaji/");
          await expect(jejak.getByRole("link", { name: "HRD" })).toHaveAttribute("href",
            peran === "finance" ? "/head-office/periode-gaji/" : "/head-office/dashboard-hrd/");
        }
      }
      const bolehCheckpoint = ["owner", "manager", "logistik"].includes(peran);
      const bolehPengantaran = ["owner", "manager", "purchasing", "logistik"].includes(peran);
      for (const [lama, boleh, target, judul] of [
        ["checkpoint-logistik", bolehCheckpoint, "/head-office/checkpoint/", "Checkpoint Logistik"],
        ["ambil-barang", bolehPengantaran, "/head-office/pengantaran-barang/", "Pengantaran barang"],
      ] as const) {
        await page.goto("/head-office/" + lama + "/");
        if (boleh) {
          await expect(page).toHaveURL((url) => url.pathname === target);
          await expect(main.getByRole("heading", { name: judul, exact: true })).toBeVisible();
        } else {
          await expect(main.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
        }
      }
    } finally {
      await context.close();
    }
  });
}

for (const jabatan of ["Staff", "SPV", "Wakil SPV"] as const) {
  test("P35 · menu Crew untuk " + jabatan, async ({ browser, baseURL }, info) => {
    const context = await browser.newContext({ ...info.project.use, baseURL, storageState: await gunakanPeran("crew", jabatan) });
    try {
      const page = await context.newPage();
      await page.goto("/outlet/");
      const sidebar = await bukaSidebar(page, "Menu Crew");
      const ruteOutlet = [
        ["pengajuan-saya", "Pengajuan saya", true], ["perizinan", "Perizinan baru", true],
        ["banding", "Banding absensi", true], ["kompensasi", "Kompensasi", true],
        ["lapor-kerusakan", "Lapor kerusakan", true],
      ] as const;
      const diSidebar = new Set(["pengajuan-saya", "lapor-kerusakan"]);
      for (const [jalur, , boleh] of ruteOutlet) {
        await expect(sidebar.locator('a[href="/outlet/' + jalur + '/"]')).toHaveCount(boleh && diSidebar.has(jalur) ? 1 : 0);
      }
      const pemilih = page.getByRole("button", { name: /Pilih workspace/ });
      await pemilih.click();
      await expect(page.getByRole("menuitem")).toHaveText([
        /Crew.*Aktivitas karyawan/,
        /Outlet.*Operasional outlet/,
      ]);
      await page.keyboard.press("Escape");
      await buktiMenu(page, info, sidebar, "menu-" + jabatan.toLowerCase().replaceAll(" ", "-"));
      const main = page.getByRole("main");
      for (const [jalur, label, boleh] of ruteOutlet) {
        await page.goto("/outlet/" + jalur + "/");
        await expect(main.getByRole("heading", { name: boleh ? label : "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
        if (boleh && jabatan === "SPV") await bukti(page, info, "outlet-" + jalur);
      }
      for (const jalur of ["/head-office/", ...[...menuHrd, ...tujuan].map(([slug]) => "/head-office/" + slug + "/")]) {
        await page.goto(jalur);
        await expect(main.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
        await expect(page.getByRole("navigation", { name: "Menu Head Office", exact: true })).toHaveCount(0);
      }
    } finally {
      await context.close();
    }
  });
}

test("P35 · rute baru meminta login untuk tamu", async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ ...info.project.use, baseURL, storageState: { cookies: [], origins: [] } });
  try {
    const page = await context.newPage();
    for (const jalur of ["/outlet/kompensasi/", "/head-office/tugas-maintenance/"]) {
      await page.goto(jalur);
      await expect(page).toHaveURL(/\/masuk\/$/);
    }
  } finally {
    await context.close();
  }
});
