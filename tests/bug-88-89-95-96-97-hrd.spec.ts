import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

test.skip(process.env.SSN_QA_BUG_HRD !== "1", "Perlu build sintetis jalur 5. Lihat QA-BUG-88-89-95-96-97.");

const bulan = "2026-12-01";
const api = "http://127.0.0.1:60701";
const bukti = process.env.BUG_HRD_BUKTI;
type Jawaban = { json: unknown; status?: number };
type Rpc = (isi: Record<string, unknown>) => Jawaban | Promise<Jawaban>;

async function siapkan(page: Page, tema: string, peran: string, rpc: Record<string, Rpc>, tertaut = true) {
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === "http://127.0.0.1:4271") return route.continue();
    if (url.origin !== api) return route.abort();
    const aksi = url.pathname.split("/").at(-1)!;
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" };
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const respons = rpc[aksi] ? await rpc[aksi](route.request().postDataJSON() ?? {}) :
      { json: ({ peran_saya: peran, hrd_team_outlet: tertaut, hrd_boleh_ajukan_kompensasi: false, hrd_pemberitahuan: { pesan: [], belum: 0 } } as Record<string, unknown>)[aksi] ?? [] };
    return route.fulfill({ headers, ...respons });
  });
  await page.addInitScript(({ tema }) => {
    localStorage.setItem("ssn-theme", tema);
    const user = { id: "akun-sintetis", user_metadata: { full_name: "Akun Uji HRD" }, app_metadata: {} };
    localStorage.setItem("sb-127-auth-token", JSON.stringify({
      access_token: "fixture-only", refresh_token: "fixture-only", expires_at: 2_147_483_647, user,
    }));
  }, { tema });
}

async function foto(page: Page, nama: string, tema: string) {
  await expect(page.locator("html")).toHaveClass(tema === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b).*$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (bukti && test.info().project.name.startsWith("chromium")) {
    await page.screenshot({ path: `${bukti}/${nama}-${page.viewportSize()!.width}-${tema}.png`, animations: "disabled" });
  }
}

const tombol = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const outlet = [{ id: "01", nama: "Outlet Uji", dapat: true, bonus: true, aplikasi: "GoFood" }];

function dataBerkah(hari: string, hasil: unknown[] = []) {
  return { aktif: bulan, hari, bulan_tersedia: [bulan], outlet_diatur: true,
    pengaturan: { bulan, nominal: 20000, jumlah_voucher: 1, revisi: 1 }, outlet, audit: [], hasil,
    voucher: [{ voucher: 1, tanggal: "2026-12-11", mulai: "2026-11-27", nominal: 20000 }] };
}

for (const tema of ["light", "dark"]) {
  test("BUG-88 pilihan dan jadwal · " + tema, async ({ page, browser }) => {
    let hari = "2026-12-08";
    await siapkan(page, tema, "owner", { hrd_berkah_baca: () => ({ json: dataBerkah(hari) }) });
    await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
    await tombol(page, "Pengaturan").click();
    const satu = page.getByRole("radio", { name: "1 voucher" });
    const dua = page.getByRole("radio", { name: "2 voucher" });
    await expect(satu).toBeChecked();
    await expect(page.getByText("Jumat ke-2", { exact: true })).toBeVisible();
    await dua.click();
    await expect(dua).toBeChecked();
    await expect(page.getByText("Jumat ke-2 dan ke-4", { exact: true })).toBeVisible();
    await foto(page, "88-pilihan", tema);
    const mockup = await browser.newPage({ viewport: page.viewportSize()! });
    await mockup.route(/^https?:/, (route) => route.abort());
    await mockup.goto(pathToFileURL(resolve("docs/modul/hrd/referensi-mockup/p101/komponen-gaji.html")).href
      + "?tampilan=pengaturan&tema=" + (tema === "dark" ? "gelap" : "terang"));
    const segmen = mockup.getByRole("group", { name: "Voucher per bulan" });
    await expect(segmen).toHaveCSS("width", /^(?:[1-9]|[1-9]\d)(?:\.\d+)?px$/);
    await segmen.getByRole("button", { name: "1", exact: true }).click();
    await expect(mockup.locator("[data-voucher-note]")).toHaveText("Jumat ke-2");
    await mockup.close();
    hari = "2026-12-25";
    await page.reload();
    await tombol(page, "Pengaturan").click();
    await expect(dua).toBeDisabled();
    await foto(page, "88-nonaktif", tema);
  });

  test("BUG-89 tanggal tunggal, simpan gagal, klik ganda dan muat ulang · " + tema, async ({ page }) => {
    const tanggal = ["2026-12-02", "2026-12-03"];
    const dasar = { id: 1, voucher: 1, karyawan_id: "qa-alpa", outlet_id: "01", nama: "Crew Uji Alpa",
      dompet: "GoPay", status: "alpa", dibayar_pada: null, tujuan_lengkap: true, review: null };
    const kiriman: unknown[] = [];
    let batal = "";
    await siapkan(page, tema, "owner", {
      hrd_berkah_baca: () => {
        const kejadian = tanggal.map((t) => ({ tanggal: t, jendela: "ini", status: t === batal ? "dibatalkan" : "alpa" }));
        return { json: dataBerkah("2026-12-11", [
          { ...dasar, kejadian }, { ...dasar, kejadian, karyawan_id: "qa-outlet", nama: "Crew Uji Outlet", status: "outlet" },
        ]) };
      },
      hrd_berkah_putus_alpa: async (isi) => {
        kiriman.push(isi.p_tanggal);
        await new Promise((r) => setTimeout(r, 400));
        if (kiriman.length === 1) return { status: 400, json: { code: "P0001", message: "Simpan uji gagal." } };
        batal = String(isi.p_tanggal);
        return { json: null };
      },
    });
    await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
    const tabel = page.getByRole("table", { name: "Seblak Berkah" });
    const tanpaAksi = tabel.getByRole("row").filter({ hasText: "Crew Uji Outlet" });
    await expect(tanpaAksi).toBeVisible();
    await expect(tanpaAksi.getByRole("button", { name: /Batalkan alpa|Periksa alpa|Catat review/ })).toHaveCount(0);
    await tombol(page, "Batalkan alpa Crew Uji Alpa").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Sisa tanggal alpa: 02/12/2026")).toBeVisible();
    await dialog.getByRole("combobox", { name: "Kejadian alpa" }).click();
    await page.getByRole("option", { name: "02/12/2026" }).click();
    await expect(dialog.getByText("Sisa tanggal alpa: 03/12/2026")).toBeVisible();
    await foto(page, "89-alpa", tema);
    await dialog.getByRole("textbox", { name: "Alasan (wajib)" }).fill("Alasan sintetis");
    await dialog.locator("form").evaluate((form) => {
      (form as HTMLFormElement).requestSubmit();
      (form as HTMLFormElement).requestSubmit();
    });
    await expect(dialog.getByText("Simpan uji gagal.")).toBeVisible();
    expect(kiriman).toEqual([tanggal[0]]);
    await dialog.getByRole("button", { name: "Batalkan alpa", exact: true }).click();
    await expect(page.getByText("Alpa dibatalkan.", { exact: true })).toBeVisible();
    expect(kiriman).toEqual([tanggal[0], tanggal[0]]);
    await page.reload();
    await tombol(page, "Batalkan alpa Crew Uji Alpa").click();
    await expect(dialog.getByText("Alpa 03/12/2026", { exact: true })).toBeVisible();
    await expect(dialog.getByText(/02\/12\/2026/)).toHaveCount(0);
  });

  test("BUG-95 validasi, Batal, status usang dan verifikasi · " + tema, async ({ page }) => {
    const waktu = "2026-12-14T04:00:00Z";
    const awal = { id: "qa-validasi", nomor: "KR-UJI-95", aset: "Alat Uji", lokasi: "Outlet", outlet_id: "01",
      dibuat: waktu, status: "Perlu validasi", validasi: null, revisi: 1, nominal: null };
    const verifikasi = { ...awal, id: "qa-verif", nomor: "KR-UJI-VERIF", status: "Perlu verifikasi",
      validasi: "Valid", selesai: waktu, jatuh_tempo: waktu };
    let kiriman = 0;
    let tervalidasi = false;
    let terverifikasi = 0;
    await siapkan(page, tema, "manager", {
      hrd_daftar_maintenance: () => ({ json: { sekarang: waktu, aturan: { tarif: {} }, bulan: [], laporan: [tervalidasi ? { ...awal, status: "Dobel" } : awal,
        terverifikasi ? { ...verifikasi, status: "Terverifikasi" } : verifikasi] } }),
      hrd_detail_maintenance: (isi) => ({ json: isi.id === awal.id ? awal : verifikasi }),
      hrd_ubah_maintenance: async (isi) => {
        expect(isi.data).toMatchObject({ aksi: "validasi", revisi: 1 });
        kiriman++;
        await new Promise((r) => setTimeout(r, 400));
        if (kiriman === 1) return { status: 400, json: { code: "P0001", message: "Laporan sudah berubah. Muat ulang." } };
        tervalidasi = true;
        return { json: null };
      },
      hrd_verifikasi_maintenance: async (isi) => {
        expect(isi.data).toMatchObject({ ids: [verifikasi.id], verifikasi: "Sesuai" });
        terverifikasi++;
        await new Promise((r) => setTimeout(r, 400));
        return { json: null };
      },
    });
    await page.goto("/head-office/maintenance/");
    const aksi = page.getByRole("region", { name: "Aksi validasi" });
    await tombol(page, "Aksi " + awal.nomor).click();
    await page.getByRole("menuitem", { name: "Validasi", exact: true }).click();
    await expect(aksi.getByRole("button", { name: "Validasi", exact: true })).toBeDisabled();
    await foto(page, "95-validasi", tema);
    await aksi.getByRole("button", { name: "Batal", exact: true }).click();
    await page.goto("/head-office/maintenance/?laporan=" + awal.id);
    await page.getByRole("combobox", { name: "Validasi", exact: true }).click();
    await page.getByRole("option", { name: "Dobel", exact: true }).click();
    await page.locator("#validasi-maintenance").evaluate((form) => {
      (form as HTMLFormElement).requestSubmit();
      (form as HTMLFormElement).requestSubmit();
    });
    await expect(page.getByText("Laporan sudah berubah. Muat ulang.")).toBeVisible();
    expect(kiriman).toBe(1);
    await page.reload();
    await page.getByRole("combobox", { name: "Validasi", exact: true }).click();
    await page.getByRole("option", { name: "Dobel", exact: true }).click();
    await aksi.getByRole("button", { name: "Validasi", exact: true }).click();
    await expect(page.getByText("Validasi laporan tersimpan.")).toBeVisible();
    await page.goto("/head-office/maintenance/?laporan=" + verifikasi.id);
    const bilah = page.getByRole("region", { name: "Aksi maintenance" });
    await expect(bilah.getByRole("button")).toHaveText(["Belum sesuai", "Sesuai"]);
    await foto(page, "95-verifikasi", tema);
    await bilah.getByRole("button", { name: "Sesuai", exact: true }).click();
    const konfirmasi = page.getByRole("dialog").getByRole("button", { name: "Sesuai", exact: true });
    await konfirmasi.evaluate((el) => {
      (el as HTMLButtonElement).click();
      (el as HTMLButtonElement).click();
    });
    await expect(page.getByText("Verifikasi tersimpan.")).toBeVisible();
    expect(terverifikasi).toBe(1);
  });

  test("BUG-96/97 slip terpilih, periode lain dan PDF · " + tema, async ({ page }) => {
    const nominal = { tf1: 200000, tf2: 100000, total: 300000 };
    const isi = { id: "qa-slip", nama: "Crew Uji Slip", outlet_id: "01", outlet: "Outlet Uji", jabatan: "Staff",
      nominal, nominalTercatat: nominal, terlambat: [], bolehRinci: true,
      hasil: { skema: "normal", komponen: {
        hadir: 10, jamReguler: 50, hariLembur: 0, menitLemburCK: 0, gajiBruto: 200000, gajiPokokBersih: 200000,
        kejadianTelat: 0, dendaTelat: 0, kejadianAtribut: 0, dendaAtribut: 0, tf1: 200000,
        sisaGajiPokok: 0, transport: 30000, makan: 70000, tunjanganJabatan: 0, tunjanganLembur: 0,
        setorTunai: 0, rewardCheckpoint: 0, loyalitas: 0, bonus: 0, selisihStok: 0, potonganLain: 0,
        tf2: 100000, total: 300000,
      } } };
    const slip = { bulan, versi: 1, terbit_pada: "2027-01-15T05:00:00Z", isi };
    let daftar = [slip, { ...slip, bulan: "2026-11-01", versi: 2 }];
    let galat = false;
    await siapkan(page, tema, "crew", {
      hrd_p58_slip_saya: () => galat ? { status: 400, json: { message: "Galat sintetis" } } : { json: daftar },
      hrd_m2_konteks: () => ({ json: { ...isi, hari_ini: "2026-12-10", sakit: {}, rekan: [],
        banding: { tanggal: "2026-12-09", masuk: "09:45", pulang: null, bagian_kosong: "pulang",
          bisa_banding_telat: true, fase_banding: "normal", batas_banding: "2026-12-16T16:59:00Z", banding: [] } } }),
    });
    await page.addInitScript(() => {
      const teks: string[] = [];
      Object.assign(window, { qaPdf: teks });
      const gambar = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        teks.push(args[0]);
        return gambar.apply(this, args);
      };
    });
    await page.goto("/outlet/payslip-saya/");
    const kartu = page.getByRole("region", { name: "Format gaji" });
    await expect(kartu).toContainText("Desember 2026");
    await expect(tombol(page, "Kolom")).toHaveCount(0);
    await expect(page.getByRole("toolbar", { name: "Pencarian dan filter Payslip saya" })).toHaveCount(0);
    await tombol(page, "Lihat slip November 2026").click();
    await expect(kartu).toContainText("November 2026 · Revisi 1");
    await expect(kartu).toContainText("Crew Uji Slip");
    await expect(kartu).not.toContainText("Pengajuan › Banding");
    await foto(page, "96-daftar", tema);
    await kartu.scrollIntoViewIfNeeded();
    await foto(page, "96-slip", tema);
    await kartu.locator("footer").scrollIntoViewIfNeeded();
    await expect(kartu.locator("footer")).toContainText("Dicetak");
    await foto(page, "97-footer", tema);
    const unduh = page.waitForEvent("download");
    await tombol(page, "Unduh PDF").click();
    const pdf = await unduh;
    expect(pdf.suggestedFilename()).toBe("payslip-2026-11-revisi-1.pdf");
    expect((await readFile((await pdf.path())!)).subarray(0, 5).toString()).toBe("%PDF-");
    const teks = await page.evaluate(() => (window as unknown as { qaPdf: string[] }).qaPdf.join(" "));
    expect(teks).toContain("November 2026");
    expect(teks).toContain("Dicetak");
    expect(teks).toContain("TOTAL GAJI DITERIMA");
    expect(teks).not.toMatch(/pertanyaan soal slip|Pengajuan\s*›\s*Banding/i);
    if (bukti && tema === "light" && test.info().project.name === "chromium-1280") {
      await pdf.saveAs(bukti + "/97-payslip-sintetis.pdf");
    }
    daftar = [];
    await page.reload();
    await expect(page.getByText("Belum ada payslip", { exact: true })).toBeVisible();
    await expect(kartu).toHaveCount(0);
    await foto(page, "96-kosong", tema);
    galat = true;
    await page.reload();
    await expect(page.getByText("Payslip belum bisa dimuat.")).toBeVisible();
    await page.goto("/outlet/banding/?dari=riwayat&tanggal=2026-12-09&rincian=telat");
    await expect(page.getByRole("heading", { name: "Banding absensi", exact: true })).toBeVisible();
    await expect(tombol(page, "Kirim banding")).toBeEnabled();
    await foto(page, "97-form-banding", tema);
  });
}

test("BUG-89/96 batas akses di layar dengan peran sintetis", async ({ page, browser }, info) => {
  const kasusAlpa = { voucher: 1, id: 1, karyawan_id: "qa-alpa", outlet_id: "01", nama: "Crew Uji Alpa",
    status: "alpa", kejadian: [{ tanggal: "2026-12-02", jendela: "ini", status: "alpa" }], dibayar_pada: null };
  await siapkan(page, "light", "manager", { hrd_berkah_baca: () => ({ json: dataBerkah("2026-12-11", [kasusAlpa]) }) });
  await page.goto("/head-office/komponen-gaji/?tab=seblak-berkah");
  await expect(page.getByText("Crew Uji Alpa", { exact: true })).toBeVisible();
  await expect(tombol(page, "Batalkan alpa Crew Uji Alpa")).toHaveCount(0);
  const owner = await browser.newPage(info.project.use);
  try {
    let baca = 0;
    await siapkan(owner, "light", "owner", { hrd_p58_slip_saya: () => { baca++; return { json: [] }; } }, false);
    await owner.goto("http://127.0.0.1:4271/outlet/payslip-saya/");
    await expect(owner.getByText("Akun ini belum tertaut ke data karyawan")).toBeVisible();
    expect(baca).toBe(0);
  } finally {
    await owner.close();
  }
});
