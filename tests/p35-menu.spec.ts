import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";

const tujuan = [
  ["verifikasi-pengajuan", "Verifikasi pengajuan", ["owner", "manager", "hrd"]],
  ["kompensasi", "Kompensasi", ["owner", "manager", "finance"]],
  ["maintenance", "Maintenance", ["owner", "manager"]],
  ["tugas-maintenance", "Tugas maintenance", ["logistik"]],
  ["checkpoint", "CheckPoint", ["owner", "manager", "logistik"]],
  ["ambil-barang", "Ambil barang", ["owner", "manager", "logistik"]],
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
  const jumlah = await grupTertutup.count();
  for (let i = 0; i < jumlah; i++) {
    await grupTertutup.first().click();
    await expect(grupTertutup).toHaveCount(jumlah - i - 1);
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
      await expect(main.getByRole("heading", { name: "Dashboard Head Office" })).toBeVisible();
      const sidebar = await bukaSidebar(page, "Menu Head Office");
      for (const [jalur, , izin] of tujuan) {
        const boleh = (izin as readonly string[]).includes(peran);
        const rute = "/head-office/" + jalur + "/";
        await expect(sidebar.locator('a[href="' + rute + '"]')).toHaveCount(boleh ? 1 : 0);
      }
      await buktiMenu(page, info, sidebar, "menu-" + peran);
      await expect(sidebar.getByRole("link", { name: "Request jemput barang", exact: true })).toHaveCount(0);
      for (const [jalur, label, izin] of tujuan) {
        const boleh = (izin as readonly string[]).includes(peran);
        await page.goto("/head-office/" + jalur + "/");
        await expect(main.getByRole("heading", { name: boleh ? label : "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
        if (!boleh) continue;
        const logistikAktif = ["checkpoint", "ambil-barang", "laporan-checkpoint", "atur-rute"].includes(jalur);
        const maintenanceAktif = jalur === "maintenance" || jalur === "tugas-maintenance";
        const halamanSementara = !logistikAktif && !maintenanceAktif;
        if (halamanSementara) await expect(main.getByText("Segera hadir", { exact: true })).toBeVisible();
        if (logistikAktif) await expect(main.getByText("Segera hadir", { exact: true })).toHaveCount(0);
        if (maintenanceAktif) await expect(main.getByRole("table", { name: label, exact: true })).toBeVisible();
        if (halamanSementara && process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL) {
          await expect(main.getByRole("link", { name: /Buka di aplikasi lama/ }))
            .toHaveAttribute("href", process.env.NEXT_PUBLIC_APLIKASI_LAMA_URL);
        }
        if (peran === "owner" || jalur === "tugas-maintenance") await bukti(page, info, "ho-" + jalur);
      }
      if (peran === "logistik") {
        await page.goto("/head-office/checkpoint-logistik/");
        await expect(main.getByRole("heading", { name: "CheckPoint", exact: true })).toBeVisible();
      }
    } finally {
      await context.close();
    }
  });
}

for (const jabatan of ["Staff", "SPV", "Wakil SPV"] as const) {
  test("P35 · menu Team Outlet untuk " + jabatan, async ({ browser, baseURL }, info) => {
    const context = await browser.newContext({ ...info.project.use, baseURL, storageState: await gunakanPeran("crew", jabatan) });
    try {
      const page = await context.newPage();
      const bolehKompensasi = jabatan !== "Staff";
      await page.goto("/outlet/");
      const sidebar = await bukaSidebar(page, "Menu Team Outlet");
      const ruteOutlet = [
        ["pengajuan-saya", "Pengajuan saya", true], ["perizinan", "Perizinan", true],
        ["banding", "Banding", true], ["kompensasi", "Kompensasi", bolehKompensasi],
        ["lapor-kerusakan", "Lapor kerusakan", true],
      ] as const;
      for (const [jalur, , boleh] of ruteOutlet) {
        await expect(sidebar.locator('a[href="/outlet/' + jalur + '/"]')).toHaveCount(boleh ? 1 : 0);
      }
      const pemilih = page.getByRole("button", { name: /Pilih workspace/ });
      await pemilih.click();
      await expect(page.getByRole("menuitem")).toHaveCount(1);
      await expect(page.getByRole("menuitem")).toContainText("Team Outlet");
      await page.keyboard.press("Escape");
      await buktiMenu(page, info, sidebar, "menu-" + jabatan.toLowerCase().replaceAll(" ", "-"));
      const main = page.getByRole("main");
      for (const [jalur, label, boleh] of ruteOutlet) {
        await page.goto("/outlet/" + jalur + "/");
        await expect(main.getByRole("heading", { name: boleh ? label : "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
        if (boleh && jabatan === "SPV") await bukti(page, info, "outlet-" + jalur);
      }
      for (const jalur of ["/head-office/", ...tujuan.map(([slug]) => "/head-office/" + slug + "/")]) {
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
