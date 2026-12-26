import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { areaPeran, menuItems } from "../apps/web/app/gaya/workspaces";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

const tugas = "/head-office/tugas-maintenance/";
const foto = { name: "hasil-uji.png", mimeType: "image/png", buffer:
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };

function sql(input: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Tes Tugas maintenance P91 memerlukan Supabase lokal.");
  }
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
    { input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

test("Owner masuk dari tautan tugas, simpan draf, kirim hasil foto, dan tercatat sebagai Owner", async ({ browser }, info) => {
  const id = randomUUID();
  const kode = id.slice(0, 8);
  const [owner, manager] = await Promise.all([
    sesiUji("qa-p91-tugas-owner-" + kode, "owner", true),
    sesiUji("qa-p91-tugas-manager-" + kode, "manager", true),
  ]);
  sql(`insert into hrd.kerusakan(id,nomor,outlet_id,lokasi,aset,deskripsi,dibuat,validasi,tingkat,pelaksana,jatuh_tempo,nominal)
    values('${id}','KR-1201-${parseInt(kode.slice(0, 7), 16)}','03','Outlet','Aset tugas P91','Laporan sintetis',now()-interval '1 day','Valid','Ringan','Sendiri',now()+interval '2 days',25000);`);
  const pemeriksa = await browser.newPage({ ...info.project.use, storageState: storageUji(manager) });
  const pelaksana = await browser.newPage({ ...info.project.use, storageState: storageUji(owner) });
  try {
    const tautan = tugas + "?laporan=" + id;
    await pemeriksa.goto(tautan);
    await expect(pemeriksa.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    await pelaksana.goto(tautan);
    await expect(pelaksana.getByRole("heading", { name: "Tugas maintenance", exact: true })).toBeVisible({ timeout: 10_000 });
    expect(areaPeran("owner").flatMap((area) => menuItems(area).map((item) => item.name))).toEqual(expect.arrayContaining(["Maintenance", "Tugas maintenance"]));
    expect(areaPeran("manager").flatMap((area) => menuItems(area).map((item) => item.name))).not.toContain("Tugas maintenance");
    await pelaksana.getByLabel("Catatan pengerjaan").fill("Perbaikan sintetis Owner");
    await pelaksana.getByLabel("Pilih foto", { exact: true }).setInputFiles(foto);
    const [draf] = await Promise.all([pelaksana.waitForResponse("**/rpc/hrd_ubah_maintenance"),
      pelaksana.getByRole("button", { name: "Simpan draf", exact: true }).click()]);
    expect(draf.ok()).toBe(true);
    await expect(pelaksana.getByText("Draf pengerjaan tersimpan.", { exact: true })).toBeVisible();
    await pelaksana.goto(tautan);
    await pelaksana.getByRole("region", { name: "Foto hasil pengerjaan" }).getByRole("button", { name: "Foto 1" }).click();
    const bukti = pelaksana.getByRole("dialog", { name: "Foto hasil pengerjaan" }).getByRole("img", { name: "Foto hasil pengerjaan", exact: true });
    await expect.poll(() => bukti.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await pelaksana.keyboard.press("Escape");
    const [selesai] = await Promise.all([pelaksana.waitForResponse("**/rpc/hrd_ubah_maintenance"),
      pelaksana.getByRole("button", { name: "Selesai", exact: true }).click()]);
    expect(selesai.ok()).toBe(true);
    await expect(pelaksana.getByText("Pengerjaan selesai dan menunggu verifikasi.", { exact: true })).toBeVisible();
    await pelaksana.goto(tautan);
    await expect(pelaksana.getByText("Perlu verifikasi", { exact: true })).toBeVisible();
    await expect(pelaksana.getByRole("button", { name: "Simpan draf", exact: true })).toHaveCount(0);
    expect(sql(`select count(*) from hrd.kerusakan_riwayat where laporan='${id}'
      and pelaku='${owner.user.id}' and aksi in ('Simpan draf','Selesai');`)).toBe("2");
  } finally {
    await Promise.all([pelaksana.context().close(), pemeriksa.context().close()]);
  }
});
