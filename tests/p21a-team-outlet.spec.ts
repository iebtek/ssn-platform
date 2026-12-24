import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { geserKeUjung } from "./status-kanan";

const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const jalur = portJalur();

function sql(query: string) {
  if (!jalur.id || base !== "http://127.0.0.1:" + jalur.api) throw new Error("Tes P21a hanya memakai Supabase lokal.");
  execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-Xq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: query, stdio: ["pipe", "pipe", "pipe"],
  });
}

test("P21a · akses Finance yang terhubung, lonceng, dan batas informasi pribadi", async ({ browser, baseURL, request }, info) => {
  const kode = randomUUID().slice(0, 8);
  const karyawan = "P21A-" + kode;
  const judul = "Pengumuman Uji " + kode;
  // Dua akun skenario akan dipindah ke Finance, jadi sisakan Owner aktif pada database kosong.
  await sesiUji("qa-p21a-owner", "owner", true);
  const akun = await Promise.all([sesiUji("qa-p21a-a-" + kode, "owner", true), sesiUji("qa-p21a-b-" + kode, "owner", true)]);
  const [terhubung, lepas] = akun;
  const [uid, uidLepas] = akun.map((sesi) => sesi.user.id as string);
  const sendiri = randomUUID();
  const dibaca = randomUUID();
  const orangLain = randomUUID();
  sql(`begin;
    update public.undangan u set peran='finance' from public.profil p
      where p.id in ('${uid}','${uidLepas}') and p.undangan_id=u.id;
    insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web,akun_id,status_onboarding) values
      ('${karyawan}','03','Karyawan Uji ${kode}','Staff',true,'${uid}','Belum selesai'),
      ('LAIN-${kode}','04','Karyawan Lain ${kode}','Staff',true,null,'Selesai');
    insert into hrd.onboarding_langkah(karyawan_id,langkah) values ('${karyawan}',4),('${karyawan}',5) on conflict do nothing;
    insert into hrd.broadcast(id,judul,isi,target,pengirim_peran,dikirim) values
      ('${sendiri}','${judul}','Isi pengumuman uji','semua','hrd',now()),
      ('${dibaca}','Sudah dibaca ${kode}','Isi pengumuman uji','semua','hrd',now()-interval '1 hour'),
      ('${orangLain}','Pengumuman akun lain ${kode}','Isi pengumuman uji','semua','hrd',now());
    update hrd.broadcast set wajib=true,batas=current_date+1 where id='${sendiri}';
    insert into hrd.broadcast_penerima(broadcast_id,karyawan_id,dibaca) values
      ('${sendiri}','${karyawan}',null),('${dibaca}','${karyawan}',now()),('${orangLain}','LAIN-${kode}',null);
    commit;`);

  const rpc = (token: string, nama: string, data?: object) => request.post(base + "/rest/v1/rpc/" + nama, {
    headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: "Bearer " + token },
    data: data === undefined ? {} : { data },
  });
  const token = terhubung.access_token;
  expect((await rpc(token, "hrd_team_outlet")).ok()).toBe(true);
  expect(await (await rpc(lepas.access_token, "hrd_team_outlet")).json()).toBe(false);
  expect(await (await rpc(token, "hrd_data_diri", { id: "LAIN-" + kode })).json()).toMatchObject({ id: karyawan });
  expect((await rpc(token, "hrd_detail_karyawan", { id: "LAIN-" + kode })).status()).toBe(403);
  expect((await rpc(lepas.access_token, "hrd_data_diri", {})).status()).toBe(403);
  expect(await (await rpc(token, "hrd_pengumuman", { id: orangLain })).json()).toEqual([]);
  expect((await rpc(token, "hrd_baca_broadcast", { id: orangLain })).status()).toBe(403);
  const rekeningSalah = await rpc(token, "hrd_ajukan_data", { jenis: "perubahan", isi: { bank: "Dompet 12" } });
  expect(await rekeningSalah.json()).toMatchObject({ code: "P15E1", details: "bank" });

  const konteks = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(terhubung) });
  const konteksLepas = await browser.newContext({ ...info.project.use, baseURL, storageState: storageUji(lepas) });
  try {
    const page = await konteks.newPage();
    await page.goto("/outlet/");
    const pengingat = page.getByRole("dialog", { name: judul });
    await expect(pengingat).toBeVisible();
    await pengingat.getByRole("button", { name: "Nanti" }).click();
    const lonceng = page.getByRole("button", { name: "Pengumuman, 1 belum dibaca" });
    await expect(lonceng).toBeVisible();
    await lonceng.click();
    const panel = page.getByRole("dialog", { name: "Pengumuman" });
    await expect(panel.getByText("1 belum dibaca", { exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: /Sudah dibaca/ })).toBeVisible();
    await expect(panel.getByRole("link", { name: /Pengumuman akun lain/ })).toHaveCount(0);
    await expect(panel.getByRole("link", { name: "Lihat semua" })).toHaveAttribute("href", "/outlet/pengumuman/");
    if (process.env.P21A_GAMBAR && info.project.name.startsWith("chromium")) {
      const folder = "docs/modul/hrd/qa-screenshot/p21a";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: folder + "/lonceng-" + page.viewportSize()!.width + ".png", animations: "disabled" });
    }
    await panel.getByRole("link", { name: "Lihat semua" }).click();
    const tabel = page.getByRole("table", { name: "Pengumuman" });
    const baris = tabel.getByRole("row").filter({ hasText: judul });
    const sel = baris.getByRole("cell");
    const baca = sel.last().getByRole("link", { name: judul, exact: true });
    const status = sel.nth(3).getByText("Belum konfirmasi", { exact: true });
    const wajib = baris.getByText(/^Wajib, batas /);
    await expect(tabel.getByRole("columnheader")).toHaveText(["Judul", "Pengirim", "Dikirim", "Status", "Aksi"]);
    await expect(baris.getByText("Belum dibaca", { exact: true })).toBeInViewport();
    if (page.viewportSize()!.width === 360) await geserKeUjung(tabel);
    await expect(status).toBeInViewport();
    const wadah = tabel.locator("..");
    const lebarGulir = await wadah.evaluate((el) => el.scrollWidth - el.clientWidth);
    const lebarLayar = page.viewportSize()!.width;
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebarLayar);
    if (lebarLayar === 360) {
      expect(lebarGulir).toBeGreaterThan(0);
      await expect(wadah).toHaveCSS("overflow-x", "auto");
      const kiri = sel.first();
      const kanan = sel.last();
      const posisi = async () => [(await kiri.boundingBox())!.x, (await kanan.boundingBox())!.x];
      const sebelum = await posisi();
      const lencana = (await status.boundingBox())!;
      const awal = (await kiri.boundingBox())!;
      expect(lencana.x).toBeGreaterThanOrEqual(awal.x + awal.width - 1);
      expect(lencana.x + lencana.width).toBeLessThanOrEqual(sebelum[1] + 1);

      const ujung = await wadah.evaluate((el) => el.scrollLeft);
      expect(ujung).toBeGreaterThan(0);
      const geser = await wajib.evaluate((el) => {
        const row = el.closest("tr")!;
        const container = row.closest<HTMLElement>("[data-slot=table-container]")!;
        container.scrollLeft += el.getBoundingClientRect().left - row.cells[0].getBoundingClientRect().right - 6;
        return container.scrollLeft;
      });
      expect(geser).toBeLessThan(ujung);
      const sesudah = await posisi();
      sesudah.forEach((x, i) => expect(Math.abs(x - sebelum[i])).toBeLessThanOrEqual(1));
      const batas = (await wajib.boundingBox())!;
      expect(batas.x).toBeGreaterThanOrEqual(awal.x + awal.width - 1);
      expect(batas.x + batas.width).toBeLessThanOrEqual(sesudah[1] + 1);
    } else {
      expect(lebarGulir).toBe(0);
    }
    await expect(wajib).toBeInViewport();
    await expect(baca).toBeInViewport();
    if (process.env.P21F_GAMBAR && info.project.name === "chromium-360") {
      const folder = "docs/modul/hrd/qa-screenshot/p21f";
      await mkdir(folder, { recursive: true });
      await page.screenshot({ path: folder + "/pengumuman-penerima-360.png", animations: "disabled" });
    }
    await baca.click();
    await expect(page.getByRole("heading", { name: judul })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pengumuman", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Saya sudah membaca" }).click();
    await expect(page.getByRole("status").filter({ hasText: "konfirmasi tercatat" })).toBeVisible();
    await page.getByRole("link", { name: "Kembali ke Pengumuman" }).click();
    if (page.viewportSize()!.width === 360) await geserKeUjung(tabel);
    await expect(baris.getByText("Sudah konfirmasi", { exact: true })).toBeInViewport();
    await expect(baris.getByText("Belum dibaca", { exact: true })).toHaveCount(0);
    await page.goto("/outlet/data-diri/");
    await page.getByRole("button", { name: "Ajukan perubahan" }).click();
    const nama = (await page.getByRole("textbox", { name: "Nama lengkap" }).boundingBox())!;
    const panggilan = (await page.getByRole("textbox", { name: "Nama panggilan" }).boundingBox())!;
    expect(nama.width).toBeCloseTo(panggilan.width, 0);
    if (page.viewportSize()!.width === 360) {
      expect(nama.x).toBe(panggilan.x);
      expect(nama.y).toBeLessThan(panggilan.y);
    } else {
      expect(nama.y).toBe(panggilan.y);
      expect(nama.x).toBeLessThan(panggilan.x);
    }
    await page.goto("/outlet/panduan/");
    await expect(page.getByRole("heading", { name: "Panduan", exact: true })).toBeVisible();
    await page.goto("/outlet/onboarding/");
    await expect(page).toHaveURL(/\/outlet\/$/);
    const progres = page.getByRole("region", { name: "Progres onboarding" });
    const tandaTangan = progres.getByRole("link", { name: /^Tanda tangan SPK/ });
    await expect(tandaTangan).toBeVisible();
    await expect(tandaTangan).toHaveAttribute("href", "/outlet/spk/");
    await page.goto("/head-office/");
    await expect(page.getByRole("heading", { name: "Beranda Head Office" })).toBeVisible();
    await page.goto("/head-office/pengguna/");
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();

    const tanpa = await konteksLepas.newPage();
    await tanpa.goto("/outlet/");
    await expect(tanpa.getByRole("heading", { name: /^Halo/ })).toBeVisible();
    await expect(tanpa.getByRole("button", { name: "Pengumuman", exact: true })).toBeVisible();
    await tanpa.goto("/outlet/pengumuman/");
    await tanpa.getByRole("searchbox", { name: "Cari pengumuman" }).fill(judul);
    const daftarBacaSaja = tanpa.getByRole("table", { name: "Pengumuman" });
    const infoBacaSaja = daftarBacaSaja.getByRole("row").filter({ hasText: judul });
    await expect(infoBacaSaja.getByText(/^Wajib, batas /)).toBeInViewport();
    await expect(infoBacaSaja.getByText(/Belum dibaca|Sudah konfirmasi|Belum konfirmasi/)).toHaveCount(0);
    await tanpa.getByRole("link", { name: judul, exact: true }).click();
    await expect(tanpa.getByRole("heading", { name: judul })).toBeVisible();
    await expect(tanpa.getByRole("button", { name: "Saya sudah membaca" })).toHaveCount(0);

  } finally {
    await konteks.close();
    await konteksLepas.close();
  }
});
