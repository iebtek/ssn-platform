import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { createInterface } from "node:readline";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

test.use({ actionTimeout: 10_000 });

const maintenance = "/head-office/maintenance/";
const checkpoint = "/head-office/laporan-checkpoint/";
const bulan = "Desember 2026";
const nomor = (n: number) => "KR-1201-0" + n + "-P90";
const judulLaporan = (n: number) => nomor(n) + " · CONTOH P90 0" + n;

async function gambar(page: Page, info: TestInfo, nama: string) {
  if (process.env.P90_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p90";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()?.width + ".png", animations: "disabled" });
}

function targetLokal() {
  const lane = portJalur();
  if (!lane.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + lane.api)
    throw new Error("Fixture P90 hanya untuk Supabase lokal.");
  return ["exec", "-i", "supabase_db_" + lane.id, "psql", "-XqAtw", "-v", "ON_ERROR_STOP=1", "-U", "postgres"];
}

function kelola(aksi: "isi" | "hapus", pg: string[]) {
  const input = execFileSync("python3", ["-B", "-c", "import p90,sys; print(p90.kueri(sys.argv[1]))", aksi],
    { cwd: "scripts/data-contoh", encoding: "utf8" });
  return JSON.parse(execFileSync("docker", pg, { input, encoding: "utf8", timeout: 30_000, stdio: ["pipe", "pipe", "pipe"] }));
}

function tungguKunciTransaksi(pg: string[]) {
  execFileSync("docker", pg, {
    input: `DO $$
BEGIN
  FOR i IN 1..30 LOOP
    IF NOT EXISTS (
      SELECT FROM pg_locks l
      JOIN pg_class c ON c.oid = l.relation
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE l.pid <> pg_backend_pid() AND l.granted
        AND n.nspname = 'public' AND c.relname IN ('profil', 'undangan')
        AND l.mode IN ('RowExclusiveLock', 'ShareRowExclusiveLock', 'ExclusiveLock', 'AccessExclusiveLock')
    ) THEN RETURN; END IF;
    PERFORM pg_sleep(0.1);
  END LOOP;
END $$;\n`,
    encoding: "utf8", timeout: 5_000, stdio: ["pipe", "pipe", "pipe"],
  });
}

async function pilih(page: Page, label: string, nilai: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: nilai, exact: true }).click();
}

async function ujiMaintenance(page: Page, info: TestInfo) {
  await page.goto(maintenance);
  const tabel = page.getByRole("table", { name: "Maintenance", exact: true });
  const cari = page.getByRole("searchbox", { name: "Cari laporan" });
  const cariContoh = async () => { await cari.fill("CONTOH P90"); };
  const baris = (n: number) => tabel.getByRole("row").filter({ hasText: nomor(n) });
  await cariContoh();
  for (const n of [1, 2]) await expect(baris(n)).toContainText("Perlu validasi");
  for (const n of [3, 4]) await expect(baris(n)).toContainText("Perlu verifikasi");
  await gambar(page, info, "maintenance");

  for (const n of [1, 2]) {
    await baris(n).getByRole("button", { name: "Aksi " + nomor(n), exact: true }).click();
    await page.getByRole("menuitem", { name: "Validasi", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: judulLaporan(n), exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: "Foto laporan", exact: true })).toHaveCount(0);
    if (n === 1) {
      await pilih(page, "Tingkat", "Ringan");
      await page.getByRole("radio", { name: "Sendiri", exact: true }).check();
      await page.clock.setFixedTime(new Date("2026-12-14T12:00:00+07:00"));
      await page.locator("#tanggal-maintenance").click();
      const kalender = page.getByRole("region", { name: bulan, exact: true });
      await kalender.getByRole("button", { name: /20 .*2026$/ }).click();
      await expect(page.getByLabel("Jam jatuh tempo")).toHaveCount(0);
      await page.getByLabel("Nominal manual (Rp)").fill("0");
      await page.getByLabel("Catatan validasi").fill("Data contoh");
      await gambar(page, info, "maintenance-validasi");
    } else await pilih(page, "Validasi", "Tidak valid");
    const simpan = page.getByRole("button", { name: "Validasi", exact: true });
    const respons = page.waitForResponse("**/rpc/hrd_ubah_maintenance");
    await simpan.click();
    expect((await respons).ok()).toBe(true);
    await cariContoh();
    await expect(baris(n)).toContainText(n === 1 ? "Belum dikerjakan" : "Dikecualikan");
  }

  for (const [n, putusan] of [[3, "Sesuai"], [4, "Belum sesuai"]] as const) {
    await baris(n).getByRole("button", { name: "Aksi " + nomor(n), exact: true }).click();
    await page.getByRole("menuitem", { name: "Lihat", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: judulLaporan(n), exact: true })).toBeVisible();
    await expect(page.getByRole("region", { name: /Foto (laporan|pengerjaan)/ })).toHaveCount(0);
    await expect(page.getByText("Catatan pengerjaan", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: putusan, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: putusan + " · 1 laporan" });
    const kirim = dialog.getByRole("button", { name: putusan, exact: true });
    if (putusan === "Belum sesuai") {
      await expect(kirim).toBeDisabled();
      await dialog.getByLabel("Alasan").fill("Data contoh, periksa ulang.");
      await gambar(page, info, "maintenance-verifikasi");
    }
    const respons = page.waitForResponse("**/rpc/hrd_verifikasi_maintenance");
    await kirim.click();
    expect((await respons).ok()).toBe(true);
    await cariContoh();
    await expect(baris(n)).toContainText(n === 3 ? "Terverifikasi" : "Belum sesuai");
  }
}

async function ujiCheckpoint(page: Page, info: TestInfo) {
  // Gunakan baris RPC nyata P90. Isolasi tabel dari fixture Playwright lain yang berjalan paralel.
  await page.route("**/rpc/hrd_laporan_checkpoint", async (rute) => {
    const response = await rute.fetch();
    if (!response.ok()) return rute.fulfill({ response });
    const data = await response.json();
    return rute.fulfill({ response, json: { ...data, baris: data.baris.filter(
      (b: { keterangan: string }) => b.keterangan.startsWith("CONTOH P90 ")) } });
  });
  await page.goto(checkpoint);
  const pilihanBulan = page.getByRole("button", { name: "Bulan", exact: true });
  await expect(pilihanBulan).toBeEnabled();
  if ((await pilihanBulan.textContent())?.trim() !== bulan) {
    await pilihanBulan.click();
    const kelompok = page.getByRole("group", { name: /^Bulan \d{4}$/ });
    const tahunTujuan = Number(bulan.slice(-4));
    const tahunAktif = Number((await kelompok.getAttribute("aria-label"))?.slice(-4));
    if (tahunAktif !== tahunTujuan) {
      await page.getByRole("button", { name: tahunAktif > tahunTujuan ? "Tahun sebelumnya" : "Tahun berikutnya" }).click();
    }
    await kelompok.getByRole("button", { name: bulan, exact: true }).click();
  }
  const tabel = page.getByRole("table", { name: "Laporan CheckPoint", exact: true });
  await expect(tabel.getByRole("cell", { name: "Perlu dicek", exact: true })).toHaveCount(2);
  await expect(tabel.getByRole("cell", { name: "Tepat", exact: true })).toHaveCount(1);
  await expect(tabel.getByRole("cell", { name: "Telat", exact: true })).toHaveCount(1);
  await gambar(page, info, "laporan-checkpoint");
  for (const [putusan, status, pesan] of [
    ["Setujui", "Tepat", "1 CheckPoint disetujui."],
    ["Tolak", "Tidak dihitung", "1 CheckPoint ditolak."],
  ] as const) {
    const baris = tabel.getByRole("row").filter({ has: page.getByRole("cell", { name: "Perlu dicek", exact: true }) }).first();
    const aksi = baris.getByRole("button", { name: /^Aksi Tiba/ });
    await aksi.click();
    await page.getByRole("menuitem", { name: "Lihat", exact: true }).click();
    const detail = page.getByRole("dialog", { name: /^Tiba ·/ });
    await expect(detail.getByText(/CONTOH P90 0[12]/)).toBeVisible();
    await expect(detail.getByRole("button", { name: /foto bukti/i })).toHaveCount(0);
    await detail.getByRole("button", { name: "Batal", exact: true }).click();
    await aksi.click();
    await page.getByRole("menuitem", { name: putusan, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: putusan + " · 1 kejadian" });
    const kirim = dialog.getByRole("button", { name: putusan, exact: true });
    if (putusan === "Tolak") {
      await expect(kirim).toBeDisabled();
      await dialog.getByLabel("Alasan (wajib)").fill("Data contoh, catatan ditolak.");
      await gambar(page, info, "checkpoint-tolak");
    }
    const respons = page.waitForResponse("**/rpc/hrd_putuskan_checkpoint");
    await kirim.click();
    expect((await respons).ok()).toBe(true);
    await expect(page.getByText(pesan, { exact: true })).toBeVisible();
    await expect(tabel.getByRole("cell", { name: status, exact: true })).toHaveCount(putusan === "Setujui" ? 2 : 1);
  }
  await expect(tabel.getByRole("cell", { name: "Perlu dicek", exact: true })).toHaveCount(0);
}

test("P90 · Owner membuka dan memutuskan Maintenance dan CheckPoint tanpa foto", async ({ browser, baseURL }, info) => {
  const pg = targetLokal();
  const kunci = spawn("docker", pg, { stdio: ["pipe", "pipe", "pipe"] });
  const baris = createInterface({ input: kunci.stdout });
  let terisi = false;
  try {
    const siap = Promise.race([once(baris, "line"), once(kunci, "exit").then(() => [])]);
    kunci.stdin.write("SELECT 'siap' FROM pg_advisory_lock(90000, 1);\n");
    expect(await siap).toEqual(["siap"]);
    tungguKunciTransaksi(pg);
    expect(kelola("isi", pg).status).toBe("terisi");
    terisi = true;
    const sesi = await sesiUji("qa-p90-owner", "owner", true);
    const konteks = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(sesi) });
    try {
      const page = await konteks.newPage();
      await ujiMaintenance(page, info);
      await ujiCheckpoint(page, info);
    } finally {
      await konteks.close();
    }
  } finally {
    try {
      if (terisi) {
        tungguKunciTransaksi(pg);
        expect(kelola("hapus", pg).status).toBe("terhapus");
      }
    } finally {
      baris.close();
      kunci.stdin.end("\\q\n");
    }
  }
});
