import { formatNamaOrang } from "../packages/domain/src/hrd/nama";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { expect, test as dasar, type Locator, type Page, type TestInfo } from "@playwright/test";
import { areaPeran, menuItems } from "../apps/web/app/gaya/workspaces";
import { hitungBayarFreelance } from "../packages/domain/src/hrd/freelance";
import { portJalur } from "../scripts/lokal/port.mjs";
import { alamatUji, sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { contohPagination } from "./p21f-fixture-pagination";
import { periksaStatusKanan } from "./status-kanan";

const alamat = "/outlet/freelance/";
const jalur = portJalur();
const opsiContext = (info: TestInfo) => ({
  baseURL: info.project.use.baseURL, viewport: info.project.use.viewport, isMobile: info.project.use.isMobile,
  hasTouch: info.project.use.hasTouch, reducedMotion: "reduce" as const, colorScheme: "light" as const,
});

function argumenPsql() {
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Tes P51 memerlukan Supabase lokal.");
  }
  return ["exec", "-i", "supabase_db_" + jalur.id, "psql", "-XqAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"];
}

function sql(query: string) {
  return execFileSync("docker", argumenPsql(), { input: query, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

function prosesPsql() {
  const proses = spawn("docker", argumenPsql(), { stdio: ["pipe", "pipe", "pipe"] });
  let keluaran = "", galat = "";
  proses.stdout.setEncoding("utf8").on("data", (bagian: string) => { keluaran += bagian; });
  proses.stderr.setEncoding("utf8").on("data", (bagian: string) => { galat += bagian; });
  const selesai = new Promise<{ kode: number | null; galat: string }>((resolve, reject) => {
    proses.once("error", reject);
    proses.once("close", (kode) => resolve({ kode, galat }));
  });
  return {
    kirim: (query: string) => proses.stdin.write(query + "\n"),
    akhiri: (query = "") => proses.stdin.end(query + "\n"),
    tutup: () => { if (!proses.stdin.writableEnded) proses.stdin.end("rollback;\n"); },
    keluaran: () => keluaran,
    selesai,
  };
}

type RegistriUji = {
  akunId: string;
  outletId: string;
  penyaring: string;
  namaPertama: string;
  namaBaru: string;
  namaOutlet: string;
  wa: string;
  waBaru: string;
  rekening: string;
  rekeningBaru: string;
  storageState: ReturnType<typeof storageUji>;
};

const test = dasar.extend<{ registri: RegistriUji }>({
  registri: async ({}, pakai) => {
    const kode = randomUUID().slice(0, 8);
    const huruf = formatNamaOrang(kode.replace(/[0-9]/g, (digit) => String.fromCharCode(71 + Number(digit))));
    const emailUji = alamatUji("qa-p51-" + kode);
    const crew = "P51-" + kode;
    const pelakuLain = crew + "-li";
    const outlet = "F" + kode.slice(0, 5);
    const outletLain = outlet + "X";
    const namaOutlet = "Outlet Lain untuk Pendaftaran Uji";
    const penyaring = huruf;
    const uid = randomUUID(), sesi = randomUUID();
    const token = randomBytes(6).toString("hex");
    const angka = randomInt(10_000, 100_000);
    const wa = "08" + "0".repeat(5) + angka;
    const rekening = "0".repeat(8) + angka;

    sql(`begin;
      insert into hrd.outlet(id,nama) values('${outlet}','Outlet Crew ${kode}'),('${outletLain}','${namaOutlet} ${kode}');
      insert into hrd.jam_kerja_outlet(outlet_id,berlaku_mulai,jam_masuk,jam_pulang,toleransi_telat_menit,
        batas_pulang_cepat_menit,mode_lembur,nominal_lembur)
      values('${outlet}','1900-01-01','09:45','22:00',5,30,'per_hari',0);
      insert into public.undangan(alamat,peran) values('${emailUji}','crew');
      insert into auth.users(id,email,instance_id,aud,role,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data,
        confirmation_token,recovery_token,email_change,email_change_token_new)
      values('${uid}','${emailUji}','00000000-0000-0000-0000-000000000000','authenticated','authenticated',now(),now(),now(),
        '{"provider":"google","providers":["google"]}','{"full_name":"Crew Uji P51"}','','','','');
      insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      values('${crew}','${uid}','${outlet}','Crew Uji P51','Staff',true),
        ('${pelakuLain}',null,'${outletLain}','Crew Outlet Lain','Staff',true);
      insert into hrd.freelance(nama,outlet_daftar_id,pelaku_daftar_id,nomor_whatsapp,bank,nomor_rekening,atas_nama)
      select 'Pekerja '||chr(64+i)||' ${penyaring}','${outletLain}','${pelakuLain}','${wa}'||lpad(i::text,2,'0'),
        'Bank Fiktif','${rekening}'||lpad(i::text,2,'0'),'Pemilik Fiktif' from generate_series(1,26) i;
      insert into auth.sessions(id,user_id,aal,created_at,updated_at) values('${sesi}','${uid}','aal1',now(),now());
      insert into auth.refresh_tokens(instance_id,token,user_id,session_id,revoked,created_at,updated_at)
      values('00000000-0000-0000-0000-000000000000','${token}','${uid}','${sesi}',false,now(),now());
      commit;`);
    try {
      const respons = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST", headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: token }),
      });
      if (!respons.ok) {
        const galat = await respons.json();
        throw new Error("Sesi Crew P51 lokal gagal dibuat (" + respons.status + ", " + galat.error_code + ").");
      }
      const session = await respons.json();
      session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
      await pakai({
        akunId: uid, outletId: outlet,
        penyaring, namaPertama: "Pekerja A " + penyaring, namaBaru: "Pendaftar Uji " + huruf, namaOutlet,
        wa: wa + "01", waBaru: wa + "27", rekening: rekening + "01", rekeningBaru: rekening + "27",
        storageState: storageUji(session),
      });
    } finally {
      sql(`begin;
        delete from hrd.freelance_absen where shift_id in (
          select s.id from hrd.freelance_shift s join hrd.freelance f on f.id=s.freelance_id
          where f.pelaku_daftar_id in ('${crew}','${pelakuLain}'));
        delete from hrd.freelance_shift where freelance_id in (select id from hrd.freelance
          where pelaku_daftar_id in ('${crew}','${pelakuLain}'));
        delete from hrd.freelance where pelaku_daftar_id in ('${crew}','${pelakuLain}');
        delete from hrd.karyawan where id in ('${crew}','${pelakuLain}');
        delete from auth.users where id='${uid}';
        delete from public.undangan where alamat='${emailUji}';
        delete from hrd.jam_kerja_outlet where outlet_id='${outlet}';
        delete from hrd.outlet where id in ('${outlet}','${outletLain}');
        commit;`);
    }
  },
});

async function bukti(page: Page, info: TestInfo, layar: string) {
  const lebar = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (!info.project.name.startsWith("chromium")) return;
  if (process.env.P127_GAMBAR && ["fl1", "fl1b", "p127-pilih-teman", "p127-pilihan", "p127-ganda"].includes(layar)) {
    const folder = process.env.P127_GAMBAR;
    await mkdir(folder, { recursive: true });
    for (const gelap of [false, true]) {
      await page.locator("html").evaluate((el, nilai) => el.classList.toggle("dark", nilai), gelap);
      const mask = layar === "p127-ganda" ? [page.locator('input[name="nomor_whatsapp"], input[name="nomor_rekening"]')] : [];
      await page.screenshot({ path: folder + "/freelance-" + layar + "-" + lebar + (gelap ? "-gelap.png" : "-terang.png"),
        animations: "disabled", mask, maskColor: "#888" });
    }
    await page.locator("html").evaluate((el) => el.classList.remove("dark"));
  }
  if (!process.env.P51_BUKTI) return;
  const folder = "docs/modul/hrd/qa-screenshot/p51";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: folder + "/" + layar + "-" + lebar + ".png", animations: "disabled" });
}

async function ukuranDaftar(judul: Locator, cari: Locator, tabel: Locator, pagination: Locator) {
  await expect(judul).toBeVisible();
  await expect(pagination).toBeVisible();
  const dasar = await pagination.evaluate((nav) => {
    let kartu = nav.parentElement;
    while (kartu && getComputedStyle(kartu).overflowY !== "auto") kartu = kartu.parentElement;
    if (!kartu) throw new Error("Wadah gulir halaman tidak ditemukan.");
    return kartu.getBoundingClientRect().top + kartu.scrollHeight - kartu.scrollTop - nav.getBoundingClientRect().bottom;
  });
  return {
    judul: (await judul.boundingBox())!.x, cari: (await cari.boundingBox())!.x,
    tabel: (await tabel.boundingBox())!.x, lebarCari: (await cari.boundingBox())!.width, dasar,
  };
}

test("Crew membuka pintasan, mencari lintas Outlet, dan menggulir tabel", async ({ browser, registri }, info) => {
  const context = await browser.newContext({
    ...opsiContext(info), storageState: registri.storageState,
  });
  try {
    const page = await context.newPage();
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
    await page.goto("/outlet/absen/");
    await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click();
    const kartu = page.getByRole("link", { name: "Freelance", exact: true });
    await expect(kartu).toBeVisible();
    const pilihTeman = page.getByRole("table", { name: "Pilih teman" });
    expect((await kartu.boundingBox())!.y).toBeGreaterThan((await pilihTeman.boundingBox())!.y);
    await bukti(page, info, "p127-pilih-teman");
    await kartu.click();
    await expect(page).toHaveURL(/\/outlet\/freelance\/$/);
    await expect(page.getByRole("button", { name: "Belum pernah terdaftar", exact: true })).toBeVisible();
    await bukti(page, info, "p127-pilihan");
    await page.getByRole("button", { name: "Sudah pernah terdaftar", exact: true }).click();
    const tabel = page.getByRole("table", { name: "Freelance" });
    const cari = page.getByRole("searchbox", { name: "Cari nama freelance" });
    await expect(tabel.getByRole("cell", { name: registri.namaPertama, exact: true })).toBeVisible();
    await cari.fill(registri.penyaring.toUpperCase());
    const halaman = page.getByRole("navigation", { name: "Pagination tabel" });
    await expect(halaman).toBeVisible();
    await expect(tabel.getByRole("row")).toHaveCount(26);
    await expect(tabel.getByRole("columnheader")).toHaveText(["Nama", "Outlet terdaftar", "Tanggal daftar", "Aksi"]);
    await expect(tabel.getByRole("columnheader").last()).toHaveText("Aksi");
    await expect(tabel).toContainText(registri.namaOutlet);
    await expect(tabel).not.toContainText(registri.wa);
    await expect(tabel).not.toContainText(registri.rekening);
    await expect(tabel).not.toContainText("Pemilik Fiktif");
    await cari.blur();
    await bukti(page, info, "fl1");
    if (info.project.name.startsWith("chromium")) {
      const ukuran = await ukuranDaftar(page.getByRole("heading", { name: "Pilih freelance", exact: true }), cari, tabel, halaman);
      const konteksSupplier = await browser.newContext({ ...opsiContext(info), storageState: await storagePeran("inventory") });
      try {
        const supplier = await konteksSupplier.newPage();
        await supplier.setViewportSize(page.viewportSize()!);
        await contohPagination(supplier, "supplier");
        await supplier.goto("/central-kitchen/supplier/");
        const acuan = await ukuranDaftar(supplier.getByRole("heading", { name: "Supplier", exact: true }),
          supplier.getByRole("searchbox", { name: "Cari", exact: true }),
          supplier.getByRole("table", { name: "Supplier" }), supplier.getByRole("navigation", { name: "Pagination tabel" }));
        for (const kunci of Object.keys(ukuran) as (keyof typeof ukuran)[]) {
          expect(Math.abs(ukuran[kunci] - acuan[kunci]), kunci + " setara Supplier").toBeLessThanOrEqual(2);
        }
      } finally {
        await konteksSupplier.close();
      }
    }
    if (page.viewportSize()!.width === 360) {
      const gulir = tabel.locator("..");
      const beku = tabel.getByRole("columnheader", { name: "Nama", exact: true });
      const x = (await beku.boundingBox())!.x;
      await gulir.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
      await expect.poll(() => gulir.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
      await expect.poll(async () => (await beku.boundingBox())!.x).toBe(x);
    }
    await halaman.getByRole("button", { name: "Halaman berikutnya" }).click();
    await expect(tabel.getByRole("row")).toHaveCount(2);
    await cari.fill(registri.namaPertama);
    await expect(tabel.getByRole("row")).toHaveCount(2);
    await expect(halaman).toHaveCount(0);
    await cari.fill("P51 tanpa kecocokan");
    await expect(tabel).toContainText("Tidak ada hasil yang cocok");
  } finally {
    await context.close();
  }
});

test("HRD tidak membuka halaman registri Crew", async ({ browser }, info) => {
  const context = await browser.newContext({ ...opsiContext(info), storageState: await storagePeran("hrd") });
  try {
    const page = await context.newPage();
    const rpc: string[] = [];
    page.on("request", (req) => { if (req.url().includes("/rpc/hrd_cari_freelance")) rpc.push(req.url()); });
    await page.goto(alamat);
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    expect(rpc).toHaveLength(0);
  } finally {
    await context.close();
  }
});

for (const peran of ["crew", "owner"] as const) {
  test("P106 · " + peran + " mendaftarkan Freelance satu kata", async ({ browser, registri }, info) => {
    const owner = peran === "owner" ? await sesiUji("qa-p106-owner-" + randomUUID(), "owner", true) : undefined;
    const idOwner = owner ? "P106-" + owner.user.id.slice(0, 12) : undefined;
    if (owner) sql(`insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
      values('${idOwner}','${owner.user.id}','${registri.outletId}','Owner Uji P106','Staff',true)`);
    const context = await browser.newContext({
      ...opsiContext(info), storageState: owner ? storageUji(owner) : registri.storageState,
    });
    try {
      const page = await context.newPage();
      const width = page.viewportSize()!.width;
      await page.setViewportSize({ width, height: 720 });
      await page.addInitScript(() => localStorage.setItem("ssn-theme", "light"));
      await kameraTiruan(page);
      await page.goto("/outlet/absen/");
      await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click();
      await page.getByRole("link", { name: "Freelance", exact: true }).click();
      const tombol = page.getByRole("button", { name: "Belum pernah terdaftar", exact: true });
      await expect(tombol).toBeEnabled();
      await page.route("**/rest/v1/rpc/hrd_cari_freelance", (r) => r.fulfill({ json: [] }), { times: 1 });
      await page.reload();
      await page.getByRole("button", { name: "Sudah pernah terdaftar", exact: true }).click();
      await expect(page.getByText("Belum ada freelance", { exact: true })).toBeVisible();
      await expect(tombol).toHaveCount(1);
      await tombol.last().click();
      const nama = "Mononama" + registri.penyaring.toLowerCase();
      await page.getByRole("textbox", { name: "Nama lengkap", exact: true }).fill(nama);
      await page.getByRole("textbox", { name: "No. WhatsApp", exact: true }).fill(registri.waBaru);
      await page.getByRole("combobox", { name: "Bank / e-wallet", exact: true }).click();
      await page.getByRole("option", { name: "DANA", exact: true }).click();
      await page.getByRole("textbox", { name: "No. rekening / e-wallet", exact: true }).fill(registri.rekeningBaru);
      await page.getByRole("textbox", { name: "Atas nama", exact: true }).fill(nama);
      const respons = page.waitForResponse("**/rest/v1/rpc/hrd_daftar_freelance");
      await page.getByRole("button", { name: "Lanjut ke selfie" }).click();
      const hasil = await respons;
      expect(hasil.status()).toBe(200);
      expect(await hasil.json()).toMatchObject({ nama });
      await expect(page.getByRole("dialog").getByRole("heading", { name: new RegExp(nama, "i") })).toBeVisible();
      const pelaku = owner ? owner.user.id : registri.akunId;
      expect(sql(`select k.akun_id::text,f.outlet_daftar_id,count(s.id)
        from hrd.freelance f join hrd.karyawan k on k.id=f.pelaku_daftar_id
        left join hrd.freelance_shift s on s.freelance_id=f.id where f.nama='${nama}'
        group by k.akun_id,f.outlet_daftar_id`)).toBe([pelaku, registri.outletId, 0].join("|"));
      await page.goto(alamat);
      await page.getByRole("button", { name: "Sudah pernah terdaftar", exact: true }).click();
      await page.getByRole("searchbox", { name: "Cari nama freelance" }).fill(nama);
      const tabel = page.getByRole("table", { name: "Freelance", exact: true });
      await expect(tabel.getByRole("cell", { name: nama, exact: true })).toBeVisible();
      await expect(tabel.locator("tbody tr")).toHaveCount(1);
      await expect(page.getByRole("navigation", { name: "Pagination tabel" })).toHaveCount(0);
      if (process.env.P106_BUKTI && info.project.name.startsWith("chromium")) {
        const folder = process.env.P106_BUKTI;
        await mkdir(folder, { recursive: true });
        for (const tema of ["terang", "gelap"]) {
          await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
          await page.screenshot({ path: folder + "/freelance-" + peran + "-" + width + "-" + tema + ".png", animations: "disabled" });
        }
      }
    } finally {
      await context.close();
      if (owner) sql(`delete from hrd.freelance where pelaku_daftar_id='${idOwner}';
        delete from hrd.karyawan where id='${idOwner}'`);
    }
  });
}

test("Formulir menandai tiap duplikat dan membuka selfie untuk pendaftar baru", async ({ browser, registri }, info) => {
  const context = await browser.newContext({ ...opsiContext(info), storageState: registri.storageState });
  try {
    const page = await context.newPage();
    await kameraTiruan(page);
    const lebar = page.viewportSize()!.width;
    await page.setViewportSize({ width: lebar, height: lebar === 360 ? 800 : 720 });
    await page.goto(alamat);
    const daftarBaru = page.getByRole("button", { name: "Belum pernah terdaftar", exact: true });
    await daftarBaru.click();
    await expect(page.getByRole("heading", { name: "Daftar freelance baru" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Langkah" }).locator('[aria-current="step"]')).toContainText("Data diri");
    await bukti(page, info, "fl1b");

    const nama = page.getByRole("textbox", { name: "Nama lengkap", exact: true });
    const wa = page.getByRole("textbox", { name: "No. WhatsApp", exact: true });
    const rekening = page.getByRole("textbox", { name: "No. rekening / e-wallet", exact: true });
    const simpan = page.getByRole("button", { name: "Lanjut ke selfie" });
    const duplikat = "Nomor sudah terdaftar";
    const waInternasional = "+62 " + registri.wa.slice(1, 6) + "-" + registri.wa.slice(6);
    const rekeningBerformat = registri.rekening.slice(0, 5) + "." + registri.rekening.slice(5);
    await nama.fill(registri.namaBaru);
    await page.getByRole("textbox", { name: "Atas nama", exact: true }).fill("Pemilik Uji");
    await page.getByRole("combobox", { name: "Bank / e-wallet", exact: true }).click();
    await page.getByRole("option", { name: "Lainnya", exact: true }).click();
    await page.getByRole("textbox", { name: "Nama bank atau e-wallet", exact: true }).fill("Bank Uji");
    await rekening.fill(registri.rekeningBaru);
    await wa.fill("Bukan nomor");
    await simpan.click();
    await expect(wa).toHaveAccessibleDescription("Isi nomor WhatsApp yang valid.");

    await wa.fill(waInternasional);
    await simpan.click();
    await expect(wa).toHaveAccessibleDescription(duplikat);
    await expect(rekening).not.toHaveAttribute("aria-invalid", "true");
    await expect(wa).toBeFocused();

    await wa.fill(registri.waBaru);
    await rekening.fill(rekeningBerformat);
    await simpan.click();
    await expect(rekening).toHaveAccessibleDescription(duplikat);
    await expect(wa).not.toHaveAttribute("aria-invalid", "true");
    await expect(rekening).toBeFocused();

    await wa.fill(waInternasional);
    await expect(wa).toHaveValue(waInternasional);
    await simpan.click();
    await expect(wa).toHaveAccessibleDescription(duplikat);
    await expect(rekening).toHaveAccessibleDescription(duplikat);
    await expect(page.getByRole("alert").filter({ hasText: duplikat })).toHaveCount(2);
    await expect(nama).toHaveValue(registri.namaBaru);

    await nama.fill(registri.namaPertama);
    await rekening.fill(registri.rekeningBaru);
    await wa.fill(registri.waBaru);
    await simpan.click();
    await expect(nama).toHaveAccessibleDescription("Nama sudah terdaftar.");
    await expect(page.getByRole("alert").filter({ hasText: "Nama sudah terdaftar." })).toHaveCount(1);
    await expect(nama).toBeFocused();
    await bukti(page, info, "p127-ganda");
    await page.getByRole("button", { name: "Pilih dari daftar", exact: true }).click();
    const cari = page.getByRole("searchbox", { name: "Cari nama freelance" });
    await expect(cari).toHaveValue(registri.namaPertama);
    const tabel = page.getByRole("table", { name: "Freelance" });
    await expect(tabel.getByRole("cell", { name: registri.namaPertama, exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Kembali ke Absen freelance" }).click();
    await daftarBaru.click();
    const dompetLokal = registri.waBaru;
    await nama.fill(registri.namaBaru);
    await wa.fill(registri.waBaru);
    await rekening.fill("+62 " + dompetLokal.slice(1));
    await page.getByRole("textbox", { name: "Atas nama", exact: true }).fill("Pemilik Uji");
    await page.getByRole("combobox", { name: "Bank / e-wallet", exact: true }).click();
    await page.getByRole("option", { name: "DANA", exact: true }).click();
    const kiriman = page.waitForRequest((req) => req.url().endsWith("/rpc/hrd_daftar_freelance"));
    await simpan.click();
    expect((await kiriman).postDataJSON().data.nomor_rekening === dompetLokal).toBe(true);
    await selfie(page, registri.namaBaru);
    expect(sql(`select (nomor_rekening='${dompetLokal}')::text from hrd.freelance where nama='${registri.namaBaru}';`))
      .toBe("true");
    await page.getByRole("textbox", { name: /Alasan:/ }).fill("Lokasi fiktif");
    await page.getByRole("button", { name: "Kirim absen masuk" }).click();
    const hasil = page.getByRole("status").filter({ has: page.getByRole("heading", { name: /^Tercatat/ }) });
    await expect(hasil).toHaveCount(1);
    await expect(hasil).toContainText("Berjalan");
    await expect(hasil.getByText("Pulang", { exact: true })).toHaveCount(0);
    await bukti(page, info, "fl2");
    await page.getByRole("button", { name: "Ke daftar freelance" }).click();
    await cari.fill(registri.namaBaru);
    const baris = tabel.getByRole("row").filter({ hasText: registri.namaBaru });
    await expect(baris).toHaveCount(1);
    await expect(baris).not.toContainText(registri.waBaru);
    await expect(baris).not.toContainText(registri.rekeningBaru);
    await baris.getByRole("button", { name: "Absen pulang " + registri.namaBaru, exact: true }).click();
    await selfie(page, registri.namaBaru);
    await page.getByRole("textbox", { name: /Alasan:/ }).fill("Lokasi fiktif");
    await page.getByRole("button", { name: "Kirim absen pulang" }).click();
    await expect(hasil).toContainText("Menunggu HRD");
    await expect(hasil.getByText("Pulang", { exact: true })).toHaveCount(0);

  } finally {
    await context.close();
  }
});


test("Crew menyimpan selfie offline dan menyinkronkan shift setelah tersambung", async ({ browser, registri }, info) => {
  const context = await browser.newContext({ ...opsiContext(info), storageState: registri.storageState });
  try {
    const page = await context.newPage();
    await kameraTiruan(page);
    await page.goto(alamat);
    await page.getByRole("button", { name: "Sudah pernah terdaftar", exact: true }).click();
    await page.getByRole("searchbox", { name: "Cari nama freelance" }).fill(registri.namaPertama);
    const masuk = page.getByRole("button", { name: "Absen masuk " + registri.namaPertama, exact: true });
    await expect(masuk).toBeEnabled();
    await context.setOffline(true);
    await masuk.click();
    await selfie(page, registri.namaPertama);
    await page.getByRole("textbox", { name: /Alasan:/ }).fill("Lokasi fiktif");
    await page.getByRole("button", { name: "Kirim absen masuk" }).click();
    await expect(page.getByText("Absen tertunda sampai kiriman diterima server.")).toBeVisible();
    await page.getByRole("button", { name: "Absen pulang " + registri.namaPertama, exact: true }).click();
    await selfie(page, registri.namaPertama);
    await page.getByRole("textbox", { name: /Alasan:/ }).fill("Lokasi fiktif");
    await page.getByRole("button", { name: "Kirim absen pulang" }).click();
    await expect(page.getByText("Absen tertunda sampai kiriman diterima server.")).toBeVisible();
    await context.setOffline(false);
    const hasil = page.getByRole("status").filter({ has: page.getByRole("heading", { name: /^Tercatat/ }) });
    await expect(hasil).toContainText("Offline");
    await expect(hasil).toContainText("Menunggu HRD");
  } finally {
    await context.close();
  }
});

test("HRD menyaring shift, tertahan sebelum foto OK, dan menyimpan alasan penolakan", async ({ browser, registri }, info) => {
  const context = await browser.newContext({ ...opsiContext(info), storageState: await storagePeran("hrd") });
  try {
    sql(`insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk,pulang)
      select gen_random_uuid(),f.id,f.outlet_daftar_id,now()-interval '8 hours 5 minutes',now()
      from hrd.freelance f where f.nama='${registri.namaPertama}';`);
    const page = await context.newPage();
    await page.goto("/head-office/freelance/");
    const tabel = page.getByRole("table", { name: "Freelance" });
    const baris = tabel.getByRole("row").filter({ hasText: registri.namaPertama });
    await expect(baris).toContainText("Rp44.500");
    await periksaStatusKanan(tabel);
    await expect(tabel.getByRole("columnheader").last()).toHaveText("Aksi");
    const filter = page.getByRole("button", { name: /^Filter Status/ });
    await filter.click();
    await page.getByRole("option", { name: "Berjalan", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(baris).toHaveCount(0);
    await filter.click();
    await page.getByRole("option", { name: "Berjalan", exact: true }).click();
    await page.getByRole("option", { name: "Menunggu HRD", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(baris).toContainText("Menunggu HRD");
    await bukti(page, info, "freelance");

    await baris.getByRole("button", { name: "Setujui " + registri.namaPertama, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Setujui", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText("Foto masuk dan pulang harus sudah diperiksa");
    await dialog.getByRole("button", { name: "Batal", exact: true }).click();

    await baris.getByRole("button", { name: "Tolak " + registri.namaPertama, exact: true }).click();
    await expect(dialog.getByRole("button", { name: "Tolak", exact: true })).toBeDisabled();
    await dialog.getByRole("textbox", { name: "Alasan penolakan" }).fill("Bukti fiktif tidak sesuai");
    await dialog.getByRole("button", { name: "Tolak", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(baris).toHaveCount(0);
    await filter.click();
    await page.getByRole("option", { name: "Ditolak HRD", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(baris).toContainText("Ditolak HRD");
    await expect(baris).toContainText("Bukti fiktif tidak sesuai");
  } finally {
    await context.close();
  }
});

async function kameraTiruan(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: {
      getCurrentPosition: (_ok: unknown, gagal: (e: { code: number }) => void) => gagal({ code: 2 }),
    } });
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      async getUserMedia() {
        const kanvas = document.createElement("canvas");
        kanvas.width = 160;
        kanvas.height = 240;
        const gambar = kanvas.getContext("2d")!;
        let selangWarna = false;
        function lukis() {
          gambar.fillStyle = selangWarna ? "wheat" : "tan";
          gambar.fillRect(0, 0, kanvas.width, kanvas.height);
          selangWarna = !selangWarna;
        }
        // Isi kanvas sejak pembukaan pertama, lalu tangkap setiap perubahan lukisan.
        lukis();
        const aliran = kanvas.captureStream();
        function kirimFrame() {
          lukis();
          frame = requestAnimationFrame(kirimFrame);
        }
        let frame = requestAnimationFrame(kirimFrame);
        const [track] = aliran.getVideoTracks();
        const stop = track.stop.bind(track);
        track.stop = () => {
          cancelAnimationFrame(frame);
          stop();
        };
        return aliran;
      },
    } });
  });
}

async function selfie(page: Page, nama: string) {
  const kamera = page.getByRole("dialog");
  await expect(kamera.getByRole("heading", { name: new RegExp(nama, "i") })).toBeVisible();
  const potret = kamera.getByRole("button", { name: "Potret" });
  try {
    await expect(potret).toBeEnabled();
  } catch (error) {
    const keadaan = await kamera.locator("video").evaluate((video: HTMLVideoElement) => {
      const aliran = video.srcObject;
      const track = aliran instanceof MediaStream ? aliran.getVideoTracks()[0] : undefined;
      return {
        readyState: video.readyState,
        paused: video.paused,
        ukuran: [video.videoWidth, video.videoHeight],
        track: track && { readyState: track.readyState, muted: track.muted },
      };
    }, undefined, { timeout: 1000 }).catch(() => null);
    await test.info().attach("status-video-kamera", {
      body: JSON.stringify(keadaan),
      contentType: "application/json",
    });
    throw error;
  }
  await potret.click();
  await kamera.getByRole("button", { name: "Pakai foto" }).click();
  await expect(page.getByRole("heading", { name: "Ringkasan" })).toBeVisible();
}

for (const peran of ["hrd", "owner"] as const) {
  test(`P88 ${peran} mengisi pulang manual dan menolak shift berbeda dengan alasan`, async ({ browser, registri }, info) => {
    const context = await browser.newContext({ ...opsiContext(info), storageState: await storagePeran(peran) });
    try {
      const namaTolak = "Pekerja B " + registri.penyaring;
      sql(`insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
        select gen_random_uuid(),f.id,f.outlet_daftar_id,
          (((now() at time zone 'Asia/Jakarta')::date-1)+time '07:55') at time zone 'Asia/Jakarta'
        from hrd.freelance f where f.nama in ('${registri.namaPertama}','Pekerja B ${registri.penyaring}');`);
      const page = await context.newPage();
      await page.goto("/head-office/freelance/");
      const tabel = page.getByRole("table", { name: "Freelance" });
      const barisManual = tabel.getByRole("row").filter({ hasText: registri.namaPertama });
      const barisTolak = tabel.getByRole("row").filter({ hasText: namaTolak });
      await barisManual.getByRole("button", { name: "Isi jam pulang " + registri.namaPertama }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("heading", { name: "Isi jam pulang manual" })).toBeVisible();
      const simpan = dialog.getByRole("button", { name: "Simpan", exact: true });
      await expect(simpan).toBeDisabled();
      const jamPulang = dialog.getByLabel("Jam pulang (WIB)", { exact: true });
      await expect(jamPulang).toHaveCount(1);
      await expect(jamPulang).toBeEditable();
      await expect(dialog.getByRole("button", { name: "Pilih jam pulang (wib)", exact: true })).toBeVisible();
      await jamPulang.fill("07:50");
      await dialog.getByRole("textbox", { name: "Alasan pulang manual" }).fill("Crew lupa absen pulang");
      await simpan.click();
      await expect(dialog.getByRole("alert")).toContainText("Jam pulang harus setelah jam masuk");
      await jamPulang.fill("16:00");
      await simpan.click();
      await expect(dialog).toHaveCount(0);
      await expect(barisManual).toContainText("16.00 · Manual");
      await expect(barisManual).toContainText("Rp44.500");
      await expect(barisManual).toContainText("Pulang manual · Crew lupa absen pulang");
      if (page.viewportSize()!.width === 360)
        await expect(barisManual.getByText("Pulang manual", { exact: true })).toBeVisible();
      await expect(barisManual).toContainText("Menunggu HRD");
      await bukti(page, info, "freelance-manual");

      await barisTolak.getByRole("button", { name: "Tolak " + namaTolak, exact: true }).click();
      const tolak = dialog.getByRole("button", { name: "Tolak", exact: true });
      await expect(tolak).toBeDisabled();
      await dialog.getByRole("textbox", { name: "Alasan penolakan" }).fill("Shift fiktif tidak sah");
      await tolak.click();
      await expect(dialog).toHaveCount(0);
      await expect(barisTolak).toContainText("Ditolak HRD");
      await expect(barisTolak).toContainText("Shift fiktif tidak sah");
    } finally {
      await context.close();
    }
  });
}

test("SQL shift terbuka menahan dua kiriman bersamaan dan indeks menolak penyisipan kedua", async ({ registri }, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes memakai koneksi PostgreSQL langsung, tanpa browser.");
  const subjek = sql(`select id from hrd.freelance where nama='${registri.namaPertama}';`);
  expect(subjek).toMatch(/^[0-9a-f-]{36}$/);
  const idPertama = randomUUID(), idKedua = randomUUID(), idLangsung = randomUUID();
  const alias = "p51-race-" + idPertama.slice(0, 8);
  sql(`insert into storage.objects(bucket_id,name)
    select 'hrd-absensi','${registri.akunId}/freelance/'||id||'.jpg'
    from (values('${idPertama}'),('${idKedua}')) x(id);`);
  const pertama = prosesPsql(), kedua = prosesPsql(), langsung = prosesPsql();
  function kirim(id: string) {
    const data = JSON.stringify({ id, shift_id: id, freelance_id: subjek, jenis: "masuk", alasan_lokasi: "Lokasi fiktif" });
    return `set local role authenticated;
      set local request.jwt.claim.sub to '${registri.akunId}';
      select hrd_catat_freelance('${data}'::jsonb)->>'status';`;
  }
  try {
    pertama.kirim("begin;" + kirim(idPertama));
    await expect.poll(pertama.keluaran, { timeout: 10_000 }).toContain("berjalan");

    kedua.akhiri(`set application_name='${alias}-rpc'; set lock_timeout='15s'; begin;` + kirim(idKedua) + "commit;");
    langsung.akhiri(`set application_name='${alias}-indeks'; set lock_timeout='15s'; begin;
      insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
      values('${idLangsung}','${subjek}','${registri.outletId}',statement_timestamp());
      commit;`);
    await expect.poll(() => sql(`select count(*) from pg_stat_activity
      where application_name in ('${alias}-rpc','${alias}-indeks') and wait_event_type='Lock';`),
    { timeout: 10_000 }).toBe("2");

    pertama.akhiri("commit;");
    const [masuk, ulang, indeks] = await Promise.all([pertama.selesai, kedua.selesai, langsung.selesai]);
    expect(masuk.kode).toBe(0);
    expect(ulang.kode).not.toBe(0);
    expect(ulang.galat).toContain("Masih ada shift berjalan untuk freelance ini.");
    expect(indeks.kode).not.toBe(0);
    expect(indeks.galat).toContain("freelance_shift_terbuka");
    expect(sql(`select count(*) from hrd.freelance_shift where freelance_id='${subjek}' and pulang is null;`)).toBe("1");
  } finally {
    pertama.tutup();
    kedua.tutup();
    langsung.tutup();
    await Promise.allSettled([pertama.selesai, kedua.selesai, langsung.selesai]);
    sql(`begin;
      set local storage.allow_delete_query=true;
      delete from storage.objects where bucket_id='hrd-absensi'
      and name in ('${registri.akunId}/freelance/${idPertama}.jpg','${registri.akunId}/freelance/${idKedua}.jpg');
      commit;`);
  }
});

test("Nominal dan peringatan SQL sama dengan domain pada batas pembulatan dan 12 jam", async ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes memakai koneksi PostgreSQL langsung, tanpa browser.");
  const durasi = [1_799, 1_800, 43_200, 43_201, (16 * 60 - (7 * 60 + 55)) * 60];
  const hasil = JSON.parse(sql(`select jsonb_agg(jsonb_build_object(
    'detikDibayar',h.detik_dibayar,'nominal',h.nominal,'peringatan',h.peringatan
  ) order by i) from (values ${durasi.map((detik, i) => "(" + i + "," + detik + ")").join(",")}) uji(i,detik)
  cross join lateral hrd.hitung_shift_freelance(
    timestamptz '2026-12-05 07:55+07',timestamptz '2026-12-05 07:55+07'+make_interval(secs=>uji.detik)
  ) h;`));
  expect(hasil).toEqual(durasi.map(hitungBayarFreelance));
  expect(hasil.map(({ nominal }: { nominal: number }) => nominal)).toEqual([2500, 3000, 66000, 66000, 44500]);
});

test("SQL aksi HRD dan pulang Crew bersamaan hanya menutup shift sekali", async ({ registri }, info) => {
  test.skip(info.project.name !== "chromium-360", "Tes memakai koneksi PostgreSQL langsung, tanpa browser.");
  await storagePeran("hrd");
  const akunHrd = sql(`select md5('${alamatUji("qa-p3a-hrd")}')::uuid;`);
  const subjek = sql(`select id from hrd.freelance where right(nama,${registri.penyaring.length})='${registri.penyaring}'
    order by nama limit 3;`).split("\n");
  expect(subjek).toHaveLength(3);
  const skenario = [
    { dulu: "hrd", putusan: "manual", hasil: { manual: true, pulang: true, keputusan: null, bukti: 0 } },
    { dulu: "crew", putusan: "manual", hasil: { manual: false, pulang: true, keputusan: null, bukti: 1 } },
    { dulu: "hrd", putusan: "tolak", hasil: { manual: false, pulang: false, keputusan: "ditolak", bukti: 0 } },
  ] as const;

  for (const [indeks, kasus] of skenario.entries()) {
    await test.step(kasus.dulu + " lebih dulu · " + kasus.putusan, async () => {
      const shift = randomUUID(), kiriman = randomUUID();
      const alias = "p51-tutup-" + shift.slice(0, 8);
      const foto = registri.akunId + "/freelance/" + kiriman + ".jpg";
      sql(`begin;
        insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
        values('${shift}','${subjek[indeks]}','${registri.outletId}',statement_timestamp()-interval '2 hours');
        insert into storage.objects(bucket_id,name) values ('hrd-absensi','${foto}');
        commit;`);

      const isiCrew = JSON.stringify({
        id: kiriman, shift_id: shift, freelance_id: subjek[indeks], jenis: "pulang", alasan_lokasi: "Lokasi fiktif",
      });
      const tindakan = {
        crew: `select hrd_catat_freelance('${isiCrew}'::jsonb);`,
        hrd: kasus.putusan === "manual"
          ? `select hrd_isi_pulang_freelance('${shift}',statement_timestamp()-interval '30 minutes','Waktu fiktif');`
          : `select hrd_putus_shift_freelance('${shift}',false,'Bukti fiktif ditolak');`,
      };
      const akun = { crew: registri.akunId, hrd: akunHrd };
      const belakangan = kasus.dulu === "crew" ? "hrd" : "crew";
      function query(peran: "crew" | "hrd") {
        return `set application_name='${alias}-${peran}'; set lock_timeout='15s';
          begin; set local role authenticated;
          set local request.jwt.claim.sub to '${akun[peran]}';
          ${tindakan[peran]}`;
      }

      const pertama = prosesPsql(), kedua = prosesPsql();
      try {
        pertama.kirim(query(kasus.dulu) + "select 'aksi-selesai';");
        await expect.poll(pertama.keluaran, { timeout: 10_000 }).toContain("aksi-selesai");
        kedua.akhiri(query(belakangan) + "commit;");
        await expect.poll(() => sql(`select count(*) from pg_stat_activity
          where application_name='${alias}-${belakangan}' and wait_event_type='Lock';`),
        { timeout: 10_000 }).toBe("1");
        pertama.akhiri("commit;");
        const [hasilPertama, hasilKedua] = await Promise.all([pertama.selesai, kedua.selesai]);
        expect(hasilPertama.kode).toBe(0);
        expect(hasilKedua.kode).not.toBe(0);
        expect(hasilKedua.galat).toContain(belakangan === "crew"
          ? "Shift berjalan tidak ditemukan di Outlet ini." : "Shift sudah ditutup atau tidak ditemukan.");
        expect(JSON.parse(sql(`select jsonb_build_object(
          'manual',pulang_manual_pada is not null,'pulang',pulang is not null,'keputusan',keputusan,
          'bukti',(select count(*) from hrd.freelance_absen where shift_id=s.id and jenis='pulang'))
          from hrd.freelance_shift s where id='${shift}';`))).toEqual(kasus.hasil);
      } finally {
        pertama.tutup();
        kedua.tutup();
        await Promise.allSettled([pertama.selesai, kedua.selesai]);
        sql(`begin; set local storage.allow_delete_query=true;
          delete from storage.objects where bucket_id='hrd-absensi' and name='${foto}';
          commit;`);
      }
    });
  }
});

test("Menu gabungan menjaga akses Jadwal P49 dan Freelance P51 per peran", ({}, info) => {
  test.skip(info.project.name !== "chromium-360", "Menguji daftar rute yang dipakai semua browser.");
  const kasus = [
    ["crew", true, ["/outlet/jadwal/"], ["/outlet/freelance/"]],
    ["owner", true, ["/head-office/freelance/", "/head-office/jadwal/", "/outlet/jadwal/"], ["/outlet/freelance/"]],
    ["owner", false, ["/head-office/freelance/", "/head-office/jadwal/", "/outlet/jadwal/"], []],
    ["manager", true, ["/head-office/freelance/", "/head-office/jadwal/", "/outlet/jadwal/"], []],
    ["manager", false, ["/head-office/freelance/", "/head-office/jadwal/"], []],
    ["hrd", true, ["/head-office/freelance/", "/head-office/jadwal/", "/outlet/jadwal/"], []],
    ["hrd", false, ["/head-office/freelance/", "/head-office/jadwal/"], []],
    ["finance", true, [], []],
    ["inventory", true, [], []],
    ["logistik", true, [], []],
    ["purchasing", true, [], []],
  ] as const;
  for (const [peran, tertaut, menu, pintasan] of kasus) {
    const area = areaPeran(peran, tertaut);
    const label = peran + (tertaut ? " tertaut" : " tanpa tautan");
    const rute = (sertakanPintasan: boolean) => area
      .flatMap((ruang) => menuItems(ruang, sertakanPintasan).map(({ path }) => path))
      .filter((path) => /\/(jadwal|freelance)\/$/.test(path)).sort();
    expect(rute(false), label + " · menu").toEqual([...menu]);
    expect(rute(true), label + " · rute yang diizinkan").toEqual([...menu, ...pintasan].sort());
  }
});


test("P104 · Owner mencatat shift Freelance pada outlet tertaut", async ({ browser, registri }, info) => {
  const sesi = await sesiUji("qa-p104-owner-shift-" + randomUUID(), "owner", true);
  const idOwner = "P104-" + sesi.user.id.slice(0, 12);
  sql(`insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
    values('${idOwner}','${sesi.user.id}','${registri.outletId}','Owner Uji Shift','Staff',true);
    insert into hrd.freelance_shift(id,freelance_id,outlet_id,masuk)
    select gen_random_uuid(),id,outlet_daftar_id,now()-interval '1 hour'
    from hrd.freelance where outlet_daftar_id<>'${registri.outletId}' and nama like '% ${registri.penyaring}'
      and nama<>'${registri.namaPertama}' order by nama limit 1;`);
  const context = await browser.newContext({ ...opsiContext(info), storageState: storageUji(sesi) });
  try {
    const page = await context.newPage();
    await kameraTiruan(page);
    await page.goto("/outlet/");
    await page.getByRole("button", { name: "Absenkan teman / freelance", exact: true }).click();
    await page.getByRole("link", { name: "Freelance", exact: true }).click();
    await expect(page.getByRole("button", { name: "Belum pernah terdaftar", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Sudah pernah terdaftar", exact: true }).click();
    await expect(page.getByRole("table", { name: "Freelance" })).toBeVisible();
    const cari = page.getByRole("searchbox", { name: "Cari nama freelance" });
    const luar = sql(`select f.nama from hrd.freelance f join hrd.freelance_shift s on s.freelance_id=f.id
      where f.nama like '% ${registri.penyaring}' and s.outlet_id<>'${registri.outletId}' and s.pulang is null limit 1`);
    expect(luar).toBeTruthy();
    await cari.fill(luar);
    const barisLuar = page.getByRole("row").filter({ hasText: luar });
    await expect(barisLuar).toHaveCount(1);
    await expect(barisLuar.getByRole("button", { name: /Absen (masuk|pulang)/ })).toHaveCount(0);

    for (const jenis of ["masuk", "pulang"]) {
      await cari.fill(registri.namaPertama);
      await page.getByRole("button", { name: "Absen " + jenis + " " + registri.namaPertama, exact: true }).click();
      await selfie(page, registri.namaPertama);
      await page.getByRole("textbox", { name: /Alasan:/ }).fill("Lokasi uji");
      await page.getByRole("button", { name: "Kirim absen " + jenis }).click();
      await expect(page.getByRole("heading", { name: /^Tercatat / })).toBeVisible();
      if (jenis === "masuk") await page.getByRole("button", { name: "Ke daftar freelance", exact: true }).click();
    }
    expect(sql(`select string_agg(a.jenis,',' order by a.jenis)
      from hrd.freelance_absen a join hrd.freelance_shift s on s.id=a.shift_id
      join hrd.freelance f on f.id=s.freelance_id
      where f.nama='${registri.namaPertama}' and s.outlet_id='${registri.outletId}'
        and a.akun_pelaku='${sesi.user.id}' and a.pelaku_id='${idOwner}'`)).toBe("masuk,pulang");
  } finally {
    await context.close();
    sql(`delete from hrd.freelance_absen where pelaku_id='${idOwner}';
      delete from hrd.karyawan where id='${idOwner}' and akun_id='${sesi.user.id}';`);
  }
});
