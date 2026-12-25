import { expect, test as dasar, type Browser, type Page, type TestInfo } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { portJalur } from "../scripts/lokal/port.mjs";
import { sesiUji, storageUji } from "./local-auth.mjs";

type PeranUji = "crew" | "owner" | "hrd" | "manager" | "finance" | "inventory";
type OpsiAkun = { outlet?: string; jabatan?: string; web?: boolean; taut?: boolean };
type IdentitasUji = { uid: string; id: string };
const nik = "NIK-CONTOH-1221";
const rekening = "REKENING-CONTOH-1222";
const ruteKompensasi = "/outlet/kompensasi/";
const ruteKaryawan = "/head-office/data-karyawan/";

function sql(perintah: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Fixture P122 hanya memakai Supabase lokal.");
  try {
    execFileSync("docker", ["exec","-i","supabase_db_" + jalur.id,"psql","-Xq","-U","postgres","-v","ON_ERROR_STOP=1"],
      { input: perintah, stdio: ["pipe","ignore","pipe"] });
  } catch {
    throw new Error("Database jalur lokal menolak fixture P122.");
  }
}

async function siapkanAkun(catat: (identitas: IdentitasUji) => void, peran: PeranUji, opsi: OpsiAkun = {}) {
  const kode = randomUUID();
  const sesi = await sesiUji("qa-p122-" + kode, "inventory", true);
  const uid = String(sesi.user.id);
  if (!/^[a-f\d-]{36}$/.test(uid)) throw new Error("Akun uji P122 tidak valid.");
  const id = "P122-" + kode.replaceAll("-", "");
  const nama = "Contoh Uji 0" + kode.slice(0, 8);
  catat({ uid, id });
  sql(`begin;
    update public.undangan u set peran='${peran}' from public.profil p where p.id='${uid}' and u.id=p.undangan_id;
    ${opsi.taut === false ? "" : `insert into hrd.karyawan(id,akun_id,outlet_id,nama_lengkap,jabatan,tampil_di_web,tanggal_tercatat)
      values('${id}','${uid}','${opsi.outlet ?? "03"}','${nama}','${opsi.jabatan ?? "Staff"}',${opsi.web !== false},(now() at time zone 'Asia/Jakarta')::date);
      insert into hrd.karyawan_rahasia(karyawan_id,nik,nomor_rekening) values('${id}','${nik}','${rekening}');`}
    commit;`);
  return { sesi, id, nama };
}

const test = dasar.extend<{ akun: (peran: PeranUji, opsi?: OpsiAkun) => ReturnType<typeof siapkanAkun> }>({
  akun: async ({}, pakai) => {
    const fixture: IdentitasUji[] = [];
    try {
      await pakai((peran, opsi) => siapkanAkun((identitas) => fixture.push(identitas), peran, opsi));
    } finally {
      if (fixture.length > 0) {
        const karyawan = fixture.map(({ id }) => `'${id}'`).join(",");
        const pengguna = fixture.map(({ uid }) => `'${uid}'`).join(",");
        sql(`begin;
          create temporary table p122_undangan on commit drop as
            select undangan_id from public.profil where id in (${pengguna});
          delete from hrd.pengajuan_riwayat where pengajuan_id in (
            select id from hrd.pengajuan where pengaju in (${karyawan}));
          delete from hrd.pengajuan_kompensasi where id in (
            select id from hrd.pengajuan where pengaju in (${karyawan}));
          delete from hrd.pengajuan where pengaju in (${karyawan});
          delete from hrd.karyawan_riwayat where karyawan_id in (${karyawan});
          delete from hrd.karyawan where id in (${karyawan});
          delete from auth.users where id in (${pengguna});
          delete from public.undangan where id in (select undangan_id from p122_undangan);
          commit;`);
      }
    }
  },
});

function pengaturan(info: TestInfo) {
  const lebar = info.project.use.viewport?.width ?? 360;
  return { width: lebar, height: lebar === 360 ? 800 : 720 };
}

async function buka(browser: Browser, info: TestInfo, pengguna: Awaited<ReturnType<typeof siapkanAkun>>, tema = "light") {
  const context = await browser.newContext({ ...info.project.use, viewport: pengaturan(info), storageState: storageUji(pengguna.sesi) });
  const page = await context.newPage();
  await page.addInitScript((pilihan) => localStorage.setItem("ssn-theme", pilihan), tema);
  return { page, context };
}

async function bukti(page: Page, info: TestInfo, nama: string) {
  if (!process.env.P122_GAMBAR || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p122";
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: `${folder}/${nama}-${page.viewportSize()?.width}.png`, animations: "disabled",
    maskColor: "#777", mask: nama.includes("-terbuka-") ? [page.locator('[data-nilai-sensitif="email_login"]')] : [] });
}

async function isiKompensasi(page: Page, nama: string) {
  await page.getByRole("combobox", { name: "Yang tidak masuk" }).click();
  await page.getByRole("option", { name: nama, exact: true }).click();
  await page.getByLabel("Alasan").fill("Kekurangan tim sintetis");
}

async function cekBilah(page: Page, info: TestInfo, nama: string) {
  const kirim = page.getByRole("button", { name: "Kirim kompensasi" });
  const batal = page.getByRole("button", { name: "Batal", exact: true });
  const lebar = page.viewportSize()!.width;
  for (const mentok of [false, true]) {
    const ukuran = await page.locator("[data-bilah-aksi]").evaluate((bilah, mentok) => {
      const popup = bilah.closest('[data-slot="dialog-content"]');
      let gulir: Element | null = popup ? popup.querySelector(".overflow-y-auto") : bilah.parentElement;
      if (!popup) {
        while (gulir && !/auto|scroll/.test(getComputedStyle(gulir).overflowY)) gulir = gulir.parentElement;
      }
      if (!gulir) throw new Error("Wadah gulir formulir hilang.");
      gulir.scrollTop = mentok ? gulir.scrollHeight : 0;
      const batas = (popup ?? gulir).getBoundingClientRect().bottom;
      return { bawah: bilah.getBoundingClientRect().bottom, batas,
        tinggi: innerHeight, posisi: gulir.scrollTop, kiri: bilah.getBoundingClientRect().left,
        kanan: bilah.getBoundingClientRect().right, lebar: innerWidth };
    }, mentok);
    expect(Math.abs(ukuran.bawah - ukuran.batas)).toBeLessThanOrEqual(2);
    expect(ukuran.bawah).toBeLessThanOrEqual(ukuran.tinggi + 1);
    expect(ukuran.kiri).toBeGreaterThanOrEqual(-1);
    expect(ukuran.kanan).toBeLessThanOrEqual(ukuran.lebar + 1);
    await expect(kirim).toBeInViewport();
    await expect(batal).toBeInViewport();
    const [kiri, kanan] = await Promise.all([batal.boundingBox(), kirim.boundingBox()]);
    expect(kiri!.x + kiri!.width).toBeLessThan(kanan!.x);
    if (lebar >= 768) expect(kanan!.x - kiri!.x - kiri!.width).toBeGreaterThan(150);
    info.annotations.push({ type: "Ukuran bilah", description: `${nama} ${lebar}px ${mentok ? "akhir" : "awal"} ${JSON.stringify(ukuran)}` });
  }
}

for (const tema of ["light", "dark"]) {
  test("P122 · Staff " + tema + " mengirim dari menu dan melihat pesan duplikat aman", async ({ browser, akun }, info) => {
    const outlet = tema === "light" ? "03" : "00";
    const [staff, rekan, pengajuLain] = [await akun("crew", { outlet }), await akun("crew", { outlet }), await akun("crew", { outlet })];
    const { page, context } = await buka(browser, info, staff, tema);
    const lain = await buka(browser, info, pengajuLain, tema);
    try {
      await page.goto("/outlet/pengajuan-saya/");
      const pemicu = page.getByRole("button", { name: "Buka atau tutup menu" });
      await expect(pemicu).toHaveAttribute("aria-expanded", /true|false/);
      if (await pemicu.getAttribute("aria-expanded") === "false") await pemicu.click();
      const menu = page.getByRole("navigation", { name: "Menu Crew", exact: true });
      await expect(menu.getByRole("link", { name: "Kompensasi", exact: true })).toHaveCount(0);
      await bukti(page, info, "menu-" + tema);
      if (page.viewportSize()!.width < 768) {
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
      }
      await page.getByRole("button", { name: "Buat pengajuan" }).click();
      await page.getByRole("menuitem", { name: "Kompensasi", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Kompensasi", exact: true })).toBeVisible();
      await expect(page.getByText(/Rp\s*\d|per orang/)).toHaveCount(0);
      await cekBilah(page, info, "kosong");
      await bukti(page, info, "form-kosong-" + tema);
      await page.getByRole("button", { name: "Kirim kompensasi" }).click();
      await expect(page.getByText("Isi alasan pengajuan.")).toBeInViewport();
      await page.getByRole("button", { name: "Batal", exact: true }).click();
      await page.getByRole("button", { name: "Buat pengajuan" }).click();
      await bukti(page, info, "buat-pengajuan-" + tema);
      await page.getByRole("menuitem", { name: "Kompensasi", exact: true }).click();
      await isiKompensasi(page, rekan.nama);
      await bukti(page, info, "form-terisi-" + tema);
      await page.getByLabel("Alasan").fill(Array.from({ length: 18 }, (_, i) => "Baris uji " + (i + 1)).join("\n"));
      await cekBilah(page, info, "terisi");
      await bukti(page, info, "form-gulir-" + tema);
      if (info.project.name.startsWith("chromium")) {
        const viewport = page.viewportSize()!;
        await page.setViewportSize(viewport.width === 360 ? { width: 1280, height: 720 } : { width: 360, height: 800 });
        await cekBilah(page, info, "ubah ukuran");
        await page.setViewportSize(viewport);
      }
      await page.getByRole("button", { name: "Kirim kompensasi" }).click();
      const hasil = page.getByRole("row").filter({ hasText: "Menunggu HRD" });
      await expect(hasil).toHaveCount(1);
      const nomor = (await hasil.getByRole("cell").first().innerText()).trim();
      expect(nomor).toMatch(/^KP-/);
      await bukti(page, info, "daftar-pribadi-" + tema);
      for (const [halaman, pesan] of [[page, `Kompensasi sudah pernah diajukan (${nomor}).`],
        [lain.page, "Kompensasi sudah pernah diajukan."]] as const) {
        await halaman.goto(ruteKompensasi);
        await isiKompensasi(halaman, rekan.nama);
        const respons = halaman.waitForResponse((r) => r.url().endsWith("/rpc/hrd_m2_ajukan"));
        await halaman.getByRole("button", { name: "Kirim kompensasi" }).click();
        const json = await (await respons).json();
        expect(json).toMatchObject({ message: pesan, details: null, hint: null });
        await expect(halaman.getByText(pesan, { exact: true })).toBeVisible();
      }
    } finally { await Promise.all([context.close(), lain.context.close()]); }
  });
}

for (const peran of ["owner", "manager", "finance", "inventory"] as const) {
  test("P122 · cakupan pengajuan pribadi " + peran, async ({ browser, akun }, info) => {
    const [pengguna, rekan] = [await akun(peran), await akun("crew")];
    const { page, context } = await buka(browser, info, pengguna);
    try {
      await page.goto("/outlet/pengajuan-saya/");
      await page.getByRole("button", { name: "Buat pengajuan" }).click();
      const hanyaKompensasi = peran === "finance" || peran === "inventory";
      await expect(page.getByRole("menuitem")).toHaveCount(hanyaKompensasi ? 1 : 3);
      await page.getByRole("menuitem", { name: "Kompensasi", exact: true }).click();
      await isiKompensasi(page, rekan.nama);
      await page.getByRole("button", { name: "Kirim kompensasi" }).click();
      await expect(page.getByRole("row").filter({ hasText: "Menunggu HRD" })).toHaveCount(1);
      if (hanyaKompensasi) {
        await page.goto("/outlet/perizinan/");
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      }
    } finally { await context.close(); }
  });
}

test("P122 · akun aktif yang Tampil di Web mati dan akun tanpa tautan ditolak", async ({ browser, akun }, info) => {
  for (const pengguna of [await akun("manager", { web: false }), await akun("inventory", { taut: false })]) {
    const { page, context } = await buka(browser, info, pengguna);
    try {
      for (const rute of [ruteKompensasi, "/outlet/pengajuan-saya/"]) {
        await page.goto(rute);
        await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
      }
    } finally { await context.close(); }
  }
});

async function detail(page: Page, id: string, nama: string) {
  const tabel = page.getByRole("table", { name: "Data Karyawan", exact: true });
  await expect(tabel.getByRole("button", { name: /^(Aksi|Lihat detail) / }).first()).toBeVisible();
  const cari = page.getByRole("textbox", { name: "Cari nama atau ID" });
  await cari.fill(id);
  await expect(cari).toHaveValue(id);
  const baris = tabel.getByRole("row").filter({ hasText: id });
  await expect(baris).toBeVisible();
  const menu = baris.getByRole("button", { name: "Aksi " + nama, exact: true });
  const langsung = baris.getByRole("button", { name: "Lihat detail " + nama, exact: true });
  await expect(menu.or(langsung)).toBeVisible();
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole("menuitem", { name: "Lihat detail", exact: true }).click();
  } else await langsung.click();
  await expect(page.getByRole("heading", { name: nama, exact: true })).toBeVisible();
}

function panel(page: Page) {
  const bagian = page.locator('[aria-label="Data sensitif"]');
  return { bagian, nilai: bagian.locator("[data-nilai-sensitif]"),
    buka: bagian.getByRole("button", { name: "Tampilkan data sensitif" }),
    tutup: bagian.getByRole("button", { name: "Samarkan data sensitif" }) };
}

async function ubahVisibilitas(page: Page, tersembunyi: boolean) {
  await page.evaluate((value) => {
    Object.defineProperty(document, "hidden", { configurable: true, value });
    document.dispatchEvent(new Event("visibilitychange"));
  }, tersembunyi);
}

for (const tema of ["light", "dark"]) {
  test("P122 · Crew menyamarkan data sendiri " + tema, async ({ browser, akun }, info) => {
    const pengguna = await akun("crew");
    const { page, context } = await buka(browser, info, pengguna, tema);
    try {
      await page.clock.install();
      await page.goto("/outlet/data-diri/");
      const lihat = panel(page);
      await expect(lihat.nilai.first()).toHaveText("•••• 1221");
      await lihat.buka.scrollIntoViewIfNeeded();
      await bukti(page, info, "crew-tersamar-" + tema);
      await lihat.buka.focus();
      await page.keyboard.press("Enter");
      await expect(lihat.nilai.first()).toHaveText(nik);
      await bukti(page, info, "crew-terbuka-" + tema);
      await page.clock.fastForward(120_000);
      await expect(lihat.nilai.first()).toHaveText("•••• 1221");
      await lihat.buka.click();
      await expect(lihat.nilai.first()).toHaveText(nik);
      await ubahVisibilitas(page, true);
      await expect(lihat.nilai.first()).toHaveText("•••• 1221");
      await bukti(page, info, "crew-tersamar-lagi-" + tema);
      await page.goto("/outlet/");
      await page.goto("/outlet/data-diri/");
      await expect(lihat.nilai.first()).toHaveText("•••• 1221");
      await page.goto(ruteKaryawan + "?id=" + pengguna.id);
      await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu" })).toBeVisible();
    } finally { await context.close(); }
  });
}

for (const peran of ["owner", "hrd", "manager"] as const) {
  for (const tema of ["light", "dark"]) {
    test("P122 · detail " + peran + " " + tema + " membatasi panel dan mencatat pembukaan", async ({ browser, akun }, info) => {
      const [petugas, subjek, berikutnya] = [await akun(peran), await akun("crew"), await akun("crew")];
      const { page, context } = await buka(browser, info, petugas, tema);
      try {
        if (peran !== "manager") await page.clock.install();
        await page.goto(ruteKaryawan);
        await detail(page, subjek.id, subjek.nama);
        await expect(page.getByRole("heading", { name: "Akun & akses" })).toBeVisible();
        const lihat = panel(page);
        if (peran === "manager") {
          await expect(lihat.bagian).toHaveCount(0);
          await expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
          await bukti(page, info, "manager-" + tema);
          await page.goto(ruteKaryawan + "?id=" + subjek.id);
          await expect(page.getByRole("heading", { name: subjek.nama, exact: true })).toBeVisible();
          await expect(lihat.bagian).toHaveCount(0);
          return;
        }
        await expect(lihat.nilai.first()).toHaveText("•••• 1221");
        await lihat.buka.scrollIntoViewIfNeeded();
        await bukti(page, info, peran + "-tersamar-" + tema);
        let lanjut!: () => void;
        const tunggu = new Promise<void>((selesai) => { lanjut = selesai; });
        await page.route("**/rpc/hrd_buka_rahasia", async (r) => {
          await tunggu;
          await r.fulfill({ json: { nik: "NIK-LAMBAT", nomor_rekening: null, email_login: null } });
        }, { times: 1 });
        const permintaan = page.waitForRequest("**/rpc/hrd_buka_rahasia");
        await lihat.buka.click();
        await permintaan;
        await lihat.tutup.click();
        lanjut();
        await expect(lihat.nilai.first()).toHaveText("•••• 1221");
        await page.route("**/rpc/hrd_buka_rahasia", (r) => r.fulfill({ status: 400,
          json: { code: "P0001", message: "Audit uji gagal" } }), { times: 1 });
        await lihat.buka.click();
        await expect(lihat.bagian.getByText("Data sensitif belum bisa dibuka. Coba lagi.")).toBeVisible();
        await expect(lihat.nilai.first()).toHaveText("•••• 1221");
        await lihat.buka.click();
        await expect(lihat.nilai.first()).toHaveText(nik);
        await expect(lihat.nilai.nth(1)).toHaveText(rekening);
        await expect(lihat.bagian.getByText(/Terakhir dilihat oleh (Owner|HRD).*WIB/)).toBeVisible();
        await lihat.buka.or(lihat.tutup).scrollIntoViewIfNeeded();
        await bukti(page, info, peran + "-terbuka-" + tema);
        await page.clock.fastForward(120_000);
        await expect(lihat.nilai.first()).toHaveText("•••• 1221");
        await lihat.buka.click();
        const riwayat = page.getByRole("table", { name: "Riwayat" });
        await expect(riwayat.getByText("Buka data sensitif", { exact: true })).toHaveCount(2);
        await riwayat.scrollIntoViewIfNeeded();
        await bukti(page, info, peran + "-riwayat-" + tema);
        await ubahVisibilitas(page, true);
        await expect(lihat.nilai.first()).toHaveText("•••• 1221");
        await ubahVisibilitas(page, false);
        await page.getByRole("link", { name: "Kembali ke Data Karyawan" }).click();
        await detail(page, berikutnya.id, berikutnya.nama);
        await expect(lihat.nilai.first()).toHaveText("•••• 1221");
        await expect(lihat.bagian.getByText("Terakhir dilihat oleh —")).toBeVisible();
      } finally { await context.close(); }
    });
  }
}
