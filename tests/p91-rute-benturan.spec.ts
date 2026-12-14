import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storagePeran } from "./local-auth.mjs";

const jalur = portJalur();
function argumenPsql() {
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Tes rute P91 memerlukan Supabase lokal.");
  }
  return ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"];
}
function sql(input: string) {
  return execFileSync("docker", argumenPsql(), { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}
function transaksi() {
  const proses = spawn("docker", argumenPsql(), { stdio: ["pipe", "pipe", "pipe"] });
  let teks = "", galat = "";
  proses.stdout.setEncoding("utf8").on("data", (bagian: string) => { teks += bagian; });
  proses.stderr.setEncoding("utf8").on("data", (bagian: string) => { galat += bagian; });
  const selesai = new Promise<{ kode: number | null; galat: string }>((resolve, reject) => {
    proses.once("error", reject);
    proses.once("close", (kode) => resolve({ kode, galat }));
  });
  return { proses, keluar: () => teks, selesai };
}

test("dua urutan simpan bersamaan tetap menolak benturan outlet", async ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Uji transaksi database cukup sekali per jalur");
  const akun = await sesiUji("qa-p91-rute-" + randomUUID(), "owner", true);
  const tanggal = "2099-01-01";
  const hari = new Date(tanggal + "T00:00:00Z").getUTCDay() || 7;
  expect(sql(`select not exists(select from hrd.rute_param where hari=${hari})
    and not exists(select from hrd.rute_pengecualian where tanggal='${tanggal}')`)).toBe("t");
  const reguler = { mode: "rutin", hari, outlet: ["01"], tiba: ["09:00"] };
  const khusus = { mode: "pengecualian", tanggal, jenis: "Tambah rute", outlet: ["01"], tiba: ["15:00"] };
  for (const [dulu, kedua] of [[khusus, reguler], [reguler, khusus]]) {
    const a = transaksi(), b = transaksi();
    const awalan = `begin; set local statement_timeout='12s'; set local role authenticated;
      set local request.jwt.claim.sub='${akun.user.id}';`;
    const jalankan = (rute: typeof dulu) => `select hrd_simpan_rute('${JSON.stringify(rute)}');`;
    const label = "p91-rute-" + randomUUID();
    try {
      a.proses.stdin.write(awalan + jalankan(dulu) + "select 'siap';\n");
      await expect.poll(a.keluar).toContain("siap");
      b.proses.stdin.end(awalan + `set local application_name='${label}';` + jalankan(kedua) + "commit;");
      await expect.poll(() => sql(`select exists(select from pg_stat_activity
        where application_name='${label}' and wait_event_type='Lock')`)).toBe("t");
      a.proses.stdin.end("commit;");
      expect((await a.selesai).kode).toBe(0);
      const hasil = await b.selesai;
      expect(hasil.galat).toContain(kedua.mode === "rutin" ? "jadwal khusus" : "jadwal reguler");
      expect(hasil.kode).not.toBe(0);
    } finally {
      if (!a.proses.stdin.writableEnded) a.proses.stdin.end("rollback;");
      if (!b.proses.stdin.writableEnded) b.proses.stdin.end("rollback;");
      await Promise.all([a.selesai, b.selesai]);
      sql(`delete from hrd.rute_pengecualian where tanggal='${tanggal}'; delete from hrd.rute_param where hari=${hari};`);
    }
  }
});

test("form Reguler melewati Khusus lampau dan menyebut tanggal benturan yang masih berlaku", async ({ page }) => {
  const hariIni = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const pukulWib = new Date(hariIni + "T00:15:00+07:00");
  await page.clock.setFixedTime(pukulWib);
  const patokan = new Date(hariIni + "T00:00:00Z");
  const namaHari = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(patokan);
  const seminggu = 7 * 24 * 60 * 60 * 1_000;
  const dariHariIni = (minggu: number) => new Date(+patokan + minggu * seminggu).toISOString().slice(0, 10);
  const tampil = (tanggal: string) => tanggal.split("-").reverse().join("/");
  const lalu = dariHariIni(-1);
  const depan = dariHariIni(1);
  const akun = await storagePeran("owner");
  await page.addInitScript((nilai) => {
    for (const { name, value } of nilai) localStorage.setItem(name, value);
  }, akun.origins[0].localStorage);
  await page.route("**/rpc/hrd_atur_rute", (rute) => rute.fulfill({ json: {
    rutin: [], pengecualian: [
      { tanggal: depan, jenis: "Tambah rute", outlet: ["03"], tiba: ["16:00"] },
      { tanggal: hariIni, jenis: "Tambah rute", outlet: ["01"], tiba: ["15:00"] },
      { tanggal: lalu, jenis: "Tambah rute", outlet: ["02"], tiba: ["09:00"] },
    ], lokasi: [{ id: "01", nama: "Outlet Uji Satu" }, { id: "02", nama: "Outlet Uji Dua" }],
  } }));
  await page.route("**/rpc/hrd_simpan_rute", (rute) => rute.fulfill({ status: 204 }));
  await page.goto("/head-office/atur-rute/");
  await page.getByRole("button", { name: "Tambah jadwal reguler" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Tambah jadwal reguler" });
  await dialog.getByRole("combobox", { name: "Hari" }).click();
  await page.getByRole("option", { name: namaHari, exact: true }).click();
  const outlet = dialog.getByRole("combobox", { name: "Outlet 1" });
  await outlet.click();
  await page.getByRole("option", { name: /Outlet Uji Satu/ }).click();
  await dialog.getByRole("textbox", { name: "Jam tiba 1" }).fill("09:00");
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Outlet sudah ada dalam jadwal khusus tanggal " + tampil(hariIni) + ".");
  await outlet.click();
  await page.getByRole("option", { name: /Outlet Uji Dua/ }).click();
  await dialog.getByRole("textbox", { name: "Jam tiba 1" }).fill("16:00");
  await expect(dialog.getByRole("alert")).toHaveText("Jam sudah dipakai oleh jadwal khusus tanggal " + tampil(depan) + ".");
  await dialog.getByRole("textbox", { name: "Jam tiba 1" }).fill("09:00");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  const simpan = page.waitForRequest("**/rpc/hrd_simpan_rute");
  await dialog.getByRole("button", { name: "Simpan", exact: true }).click();
  expect((await simpan).postDataJSON().data).toMatchObject({ outlet: ["02"], tiba: ["09:00"] });
  await expect(page.getByText("Rute tersimpan.")).toBeVisible();
});
