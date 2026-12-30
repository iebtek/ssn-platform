import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { storagePeran } from "./local-auth.mjs";
import { portJalur } from "../scripts/lokal/port.mjs";
import { TANGGA_AWAL } from "../packages/domain/src/hrd/kebutuhan-jadwal";

const beranda = "/head-office/dashboard-hrd/";
const jadwal = "/head-office/jadwal/";
const rpc = (nama: string) => "**/rest/v1/rpc/" + nama;
const lebarAsli = (page: Page) => page.viewportSize()!.width;
const fixture = { id: "UJI-P86-ANGGOTA", nama: "Crew Contoh A", outlet_asal: "01",
  tampil: true, jabatan: "Staff", jenis_kelamin: "Perempuan", pola: "0110000" };
const outletDraf = [{ id: "01", nama: "Outlet Contoh A" }, { id: "02", nama: "Outlet Contoh B" }];

async function tangkap(page: Page, nama: string) {
  const folder = process.env.P86_GAMBAR;
  if (!folder || page.context().browser()?.browserType().name() !== "chromium") return;
  await mkdir(folder, { recursive: true });
  for (const tema of ["terang", "gelap"] as const) {
    await page.evaluate((gelap) => document.documentElement.classList.toggle("dark", gelap), tema === "gelap");
    await page.screenshot({ path: folder + "/" + nama + "-" + lebarAsli(page) + "-" + tema + ".png",
      animations: "disabled", fullPage: true });
  }
  await page.evaluate(() => document.documentElement.classList.remove("dark"));
}

function sql(perintah: string) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api) {
    throw new Error("Data uji P86 hanya boleh dibuat di Supabase lokal.");
  }
  return execFileSync("docker", ["exec", "-i", "supabase_db_" + jalur.id,
    "psql", "-XAtq", "-v", "ON_ERROR_STOP=1", "-U", "postgres"],
  { input: perintah, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

async function tanggal(page: Page, label: string) {
  await page.getByLabel("Berlaku mulai").click();
  await page.getByRole("button", { name: label, exact: true }).click();
}

test.describe("P86 Beranda dan Jadwal", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

  test("Beranda menampilkan enam kondisi dan mendahulukan kendala lokasi saat semua libur", async ({ page }) => {
    const width = lebarAsli(page);
    await page.setViewportSize({ width, height: width === 360 ? 800 : 720 });
    const dasar = { versi: 2, berikutnya: null, anggota_jadwal: 2, terjadwal: 2, masuk: 2, telat: 1,
      belum: 0, lokasi: 0, belum_jam_masuk: false, jam_masuk: "07:00:00", jam_pulang: "15:00:00" };
    const rows = [
      { id: "00", nama: "Central Kitchen" },
      { id: "01", nama: "Outlet Contoh A", versi: null, anggota_jadwal: 0, terjadwal: 0, masuk: 0, telat: 0 },
      { id: "02", nama: "Outlet Contoh B", terjadwal: 0, masuk: 0, telat: 0 },
      { id: "03", nama: "Outlet Contoh C", belum: 2, masuk: 0, telat: 0, belum_jam_masuk: true },
      { id: "04", nama: "Outlet Contoh D", belum: 1, masuk: 1, telat: 0 },
      { id: "05", nama: "Outlet Contoh E", terjadwal: 0, masuk: 0, telat: 0, lokasi: 1 },
    ].map((o) => ({ ...dasar, ...o }));
    await page.route(rpc("hrd_p86_beranda"), (route) => route.fulfill({ json: {
      hari: "2026-12-13", dimuat: "2026-12-13T04:30:00Z", outlet: rows, foto: { jumlah: 5, sejak: "2026-12-10" },
      pengajuan: { izin: 2, kompensasi: 1, banding: 2 }, freelance: 1, aktif: 10, pengganti: 2,
      onboarding: { berjalan: 3, menunggu_hrd: 1 }, gaji: { bulan: "2026-12-01", ditutup: false, temuan: 2, tf1: 4, tf2: 0 },
      celah: [{ outlet: "01", mulai: "2026-12-12", sampai: "2026-12-16" }],
      rincian: {
        foto: [{ outlet_id: "05", nama: "Outlet Contoh E", jumlah: 1 }],
        batas_banding: "2027-01-02T16:59:00Z",
        pengganti: [{ outlet_id: "04", nama: "Outlet Contoh D", jumlah: 2 }],
        gaji: [{ outlet_id: "04", nama: "Outlet Contoh D", jumlah: 2 }],
        onboarding: [{ outlet_id: "01", nama: "Outlet Contoh A", langkah: 4, jumlah: 3 }],
      },
    } }));
    await page.route(rpc("hrd_baca_bulan_jadwal"), (route) => route.fulfill({ json: {
      omzet: [{ tanggal: "2026-11-29", omzet: 1_800_000, outlet_id: "04" }], abaikan: [], tanggal_merah: [],
    } }));
    await page.route(rpc("hrd_baca_pengaturan_jadwal"), (route) => route.fulfill({
      json: { kebutuhan: { aturan: { tangga: TANGGA_AWAL, pengali_merah: 1 } } },
    }));
    await page.goto(beranda);
    await expect(page.getByRole("heading", { name: "Beranda HRD", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Perlu tindakan hari ini" })).toBeVisible();
    await expect(page.getByText(/diperbarui.*11.30.*WIB/)).toBeVisible();
    const tabel = page.getByRole("table", { name: "Absensi hari ini per Outlet" });
    await expect(tabel.locator("tbody tr")).toHaveCount(6);
    for (const [i, label] of ["Lengkap", "Belum ada jadwal", "Semua libur", "Belum waktunya", "Menunggu", "Perlu dicek"].entries()) {
      await expect(tabel.locator("tbody tr").nth(i).getByRole("cell").nth(-2)).toHaveText(label);
    }
    await expect(tabel.locator("tbody tr").last()).toContainText("Semua libur");
    await expect(tabel.locator("tbody tr").last().getByRole("cell").nth(1)).toHaveText("0");
    await expect(page.getByRole("link", { name: "Lihat riwayat versi" })).toHaveAttribute("href", jadwal + "?outlet=01&riwayat=1");
    await expect(page.getByRole("link", { name: "Banding", exact: true })).toHaveAttribute("href", /status=menunggu&jenis=banding/);
    await expect(page.getByRole("link", { name: /^Verifikasi .*11/ })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: /Cari Outlet/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Kolom", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Rekap gaji" })).toBeVisible();
    await expect(page.getByText("Desember 2026 · Anjuran tutup 16 Jan", { exact: true })).toBeVisible();
    const barisGaji = page.getByRole("link", { name: "Rekap Outlet Contoh D" }).locator("xpath=ancestor::li");
    await expect(barisGaji).toContainText("Anjuran tutup 16 Jan");
    await expect(barisGaji).toContainText("2 temuan");
    await expect(barisGaji).not.toContainText(/WIB|terlambat/i);
    await expect(page.getByRole("link", { name: "Periksa foto", exact: true }).locator("xpath=ancestor::li"))
      .toContainText("4 foto rutin · Outlet Contoh E · 1 kendala lokasi");
    await expect(page.getByRole("link", { name: "Tanda tangan SPK" })).toBeVisible();
    const tautan = page.getByRole("link", { name: /Buka temuan gaji/ });
    for (const gelap of [false, true]) {
      const warna = await tautan.evaluate((el, mode) => {
        document.documentElement.classList.toggle("dark", mode);
        const kanvas = document.createElement("canvas").getContext("2d")!;
        const rgb = (warna: string) => {
          kanvas.clearRect(0, 0, 1, 1);
          kanvas.fillStyle = warna;
          kanvas.fillRect(0, 0, 1, 1);
          return Array.from(kanvas.getImageData(0, 0, 1, 1).data).slice(0, 3);
        };
        const luminans = (nilai: number[]) => nilai.map((v) => {
          const n = v / 255;
          return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
        }).reduce((total, n, i) => total + n * [0.2126, 0.7152, 0.0722][i]!, 0);
        const tema = getComputedStyle(document.documentElement);
        const tinta = rgb(getComputedStyle(el).color);
        const latar = rgb(tema.getPropertyValue("--card"));
        const [terang, redup] = [luminans(tinta), luminans(latar)].sort((a, b) => b - a);
        return { tinta, latar, utama: rgb(tema.getPropertyValue("--primary")), kontras: (terang! + 0.05) / (redup! + 0.05) };
      }, gelap);
      if (!gelap) expect(warna.tinta).toEqual(warna.utama);
      expect(warna.kontras).toBeGreaterThanOrEqual(4.5);
      console.log("P89 tautan Beranda", gelap ? "gelap" : "terang", warna);
    }
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    await expect(page.getByRole("heading", { name: "Onboarding" })).toBeVisible();
    await tangkap(page, "beranda");
    await page.getByRole("heading", { name: "Onboarding", exact: true }).scrollIntoViewIfNeeded();
    await tangkap(page, "beranda-panel");
    await tabel.scrollIntoViewIfNeeded();
    await tangkap(page, "beranda-absensi");
    await page.evaluate(() => localStorage.setItem("ssn:hrd:tab-ringkasan-karyawan", "pengganti"));
    await page.getByRole("link", { name: "Lihat tugas onboarding", exact: true }).click();
    await expect(page.getByRole("tab", { name: /Onboarding/ })).toHaveAttribute("aria-selected", "true");
  });

  test("Draf bertahan saat perubahan tanggal cepat dan angka baru muncul sampai Minggu", async ({ page }) => {
    let lepaskan!: () => void;
    let mulaiLambat!: () => void;
    const responsLambat = new Promise<void>((resolve) => { lepaskan = resolve; });
    const terimaLambat = new Promise<void>((resolve) => { mulaiLambat = resolve; });
    let simpan = 0;
    await page.route(rpc("hrd_jadwal_pengelola"), async (route) => {
      const hari = route.request().postDataJSON()?.p_tanggal ?? "2026-12-13";
      if (hari === "2026-12-15") {
        mulaiLambat();
        await responsLambat;
      }
      return route.fulfill({ json: {
        hari_ini: "2026-12-13", paling_cepat: "2026-12-13", versi: null,
        versi_berikutnya: hari === "2026-12-15" ? null : "2026-12-17", versi_berikutnya_id: 8, revisi: 8,
        boleh_ubah: true, outlet_id: "01", outlet: outletDraf, anggota: hari === "2026-12-13" ? [fixture] : [],
        calon: [fixture], jam: { jam_masuk: "10:00", jam_pulang: "22:00" },
      } });
    });
    await page.route(rpc("hrd_baca_pengaturan_jadwal"), (route) => route.fulfill({
      json: { kebutuhan: { aturan: { tangga: TANGGA_AWAL, pengali_merah: 1, libur_berurutan: true } } },
    }));
    await page.route(rpc("hrd_baca_bulan_jadwal"), (route) => route.fulfill({ json: { omzet:
      Array.from({ length: 7 }, (_, i) => ({ tanggal: "2026-11-" + (16 + i), omzet: i === 4 ? 0 : 1_300_000, outlet_id: "01" })),
      abaikan: [], tanggal_merah: [],
    } }));
    await page.route(rpc("hrd_jadwal_lintas"), (route) => route.fulfill({ json: [] }));
    await page.route(rpc("hrd_jadwal_simpan"), (route) => { simpan++; return route.fulfill({ json: 9 }); });

    await page.goto(jadwal);
    const tabel = page.getByRole("table", { name: "Pola kerja mingguan" });
    await expect(tabel.getByRole("columnheader", { name: "Min 13 Des" })).toBeVisible();
    const alasan = page.getByRole("textbox", { name: "Alasan" });
    await alasan.fill("Rotasi contoh");
    await tabel.getByRole("button", { name: "Crew Contoh A, Sen, Libur" }).click();
    await tanggal(page, "15 Desember 2026");
    try {
      await terimaLambat;
      await tanggal(page, "14 Desember 2026");
      await expect(tabel.getByRole("columnheader", { name: "Min 20 Des" })).toBeVisible();
      await expect(page.getByText(/Versi #8 berlaku mulai 17 Des 2026.*20 Des 2026 hanya simulasi/)).toHaveCount(1);
    } finally {
      lepaskan();
    }
    await expect(alasan).toHaveValue("Rotasi contoh");
    await expect(tabel.getByRole("button", { name: "Crew Contoh A, Sen, Masuk" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: /Cari (nama|anggota)/ })).toHaveCount(0);
    const analisa = page.getByRole("region", { name: "Analisa kebutuhan tim" });
    const buka = analisa.getByRole("button", { name: "Analisa kebutuhan tim", exact: true });
    await expect(buka).toHaveAttribute("aria-expanded", "false");
    await tangkap(page, "jadwal-analisa-tertutup");
    await buka.click();
    const rincian = analisa.getByRole("table", { name: "Kebutuhan tim" });
    await expect(rincian.locator("tbody tr")).toHaveCount(7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    const kebutuhan = tabel.getByRole("row", { name: /^Kebutuhan/ }).getByRole("cell");
    const terjadwal = tabel.getByRole("row", { name: /^Terjadwal/ }).getByRole("cell");
    for (const [i, hari] of ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].entries()) {
      const baris = rincian.getByRole("row", { name: new RegExp("^" + hari + " ") });
      await expect(terjadwal.nth(i + 1)).toHaveText(await baris.getByRole("cell").nth(3).innerText());
      await expect(kebutuhan.nth(i + 1)).toHaveText(await baris.getByRole("cell").nth(2).innerText());
    }
    await expect(rincian.getByRole("row", { name: /^Jum / })).toContainText("Omzet belum tersedia");
    await expect(rincian.getByRole("row", { name: /^Min / })).toContainText("Hanya simulasi");
    await expect(analisa).toContainText("6 dari 7 hari dibandingkan");
    const peringatan = page.getByRole("status").filter({ hasText: "Peringatan Outlet" });
    await expect(peringatan).toContainText("Jika disimpan");
    await expect(peringatan).toContainText("Hanya simulasi");
    await expect(peringatan).toContainText("Jumat tanpa karyawan perempuan");
    if (lebarAsli(page) === 360) {
      const ukur = await rincian.evaluate((el) => {
        const kontainer = el.closest<HTMLElement>('[role="region"][tabindex]')!;
        const nilai = el.querySelector("tbody td")!;
        const awal = nilai.getBoundingClientRect().x;
        kontainer.scrollLeft = kontainer.scrollWidth;
        const hasil = { gulir: kontainer.scrollLeft, geser: Math.abs(nilai.getBoundingClientRect().x - awal) };
        kontainer.scrollLeft = 0;
        return hasil;
      });
      expect(ukur.gulir).toBeGreaterThan(0);
      expect(ukur.geser).toBeLessThanOrEqual(1);
    }
    await tangkap(page, "jadwal-analisa-terbuka");
    await peringatan.scrollIntoViewIfNeeded();
    await tangkap(page, "jadwal-peringatan");
    const lebar = lebarAsli(page);
    for (const width of [360, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const bilah = page.getByRole("region", { name: "Simpan jadwal" });
      const kontrol = [
        bilah.getByLabel("Berlaku mulai"), bilah.getByRole("textbox", { name: "Alasan" }),
        bilah.getByRole("button", { name: "Batal" }), bilah.getByRole("button", { name: "Simpan versi" }),
      ];
      await expect(async () => {
        const [mulai, isian, batal, utama] = await Promise.all(kontrol.map((elemen) => elemen.boundingBox()));
        if (!mulai || !isian || !batal || !utama) throw new Error("Keempat kontrol bilah jadwal harus terlihat.");
        if (process.env.P86_GAMBAR) console.log("P86 ukuran", width, [mulai, isian, batal, utama].map((o) => [o.y, o.height]));
        expect(Math.abs(batal.y - utama.y)).toBeLessThanOrEqual(1);
        if (width >= 1024) {
          for (const k of ["y", "height"] as const) {
            const nilai = [mulai, isian, batal, utama].map((kotak) => kotak[k]);
            expect(Math.max(...nilai) - Math.min(...nilai)).toBeLessThanOrEqual(1);
          }
        } else {
          expect(batal.y).toBeGreaterThan(isian.y);
          if (width === 360) expect(isian.y).toBeGreaterThan(mulai.y);
          else expect(Math.abs(isian.y - mulai.y)).toBeLessThanOrEqual(1);
        }
      }).toPass({ timeout: 5000 });
    }
    await page.setViewportSize({ width: lebar, height: 900 });
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await page.getByRole("button", { name: "Buang", exact: true }).click();
    await expect(alasan).toHaveValue("");
    expect(simpan).toBe(0);
  });

  test("Riwayat lokal membatalkan rencana, menampilkan dua dampak dan menjaga snapshot", async ({ page }) => {
    const kode = randomUUID().slice(0, 7);
    const a = "P86A-" + kode;
    const b = "P86B-" + kode;
    const crew = "P86-Crew-" + kode;
    sql(`begin;
      insert into hrd.outlet(id,nama) values ('${a}','Outlet Uji ${a}'),('${b}','Outlet Uji ${b}');
      insert into hrd.karyawan(id,outlet_id,nama_lengkap,jabatan,tampil_di_web)
        values ('${crew}','${a}','Crew Arsip P86','Staff',true);
      insert into hrd.jadwal_outlet_versi(outlet_id,berlaku_mulai,alasan,peran_penyimpan)
        select o,hrd.hari_pengaturan_jadwal()+selisih,alasan,'hrd' from (values
          ('${a}',-3,'Pola arsip'),('${a}',0,'Pola sekarang'),('${a}',2,'Rencana tengah'),('${a}',5,'Rencana selanjutnya'),
          ('${b}',2,'Rencana pertama'),('${b}',5,'Rencana selanjutnya')) d(o,selisih,alasan);
      insert into hrd.jadwal_outlet_anggota(versi_id,posisi,karyawan_id,nama,jabatan,outlet_asal,tampil,pola)
        select id,1,'${crew}','Crew Arsip P86','Staff','${a}',true,'1000000'
        from hrd.jadwal_outlet_versi where outlet_id='${a}' and alasan='Pola arsip';
      commit;`);
    try {
      await page.goto(jadwal + "?outlet=" + a + "&riwayat=1");
      const tabel = page.getByRole("table", { name: "Riwayat versi" });
      const rencana = tabel.getByRole("row", { name: /Rencana tengah/ });
      await expect(rencana).toContainText("Direncanakan");
      await expect(page.getByRole("searchbox", { name: "Cari perubahan" })).toBeVisible();
      await tangkap(page, "riwayat");
      await rencana.getByRole("button", { name: /Batalkan rencana/ }).click();
      const popup = page.getByRole("alertdialog");
      await expect(popup).toContainText("melanjutkan jadwal");
      const konfirmasi = popup.getByRole("button", { name: "Batalkan rencana" });
      const alasan = popup.getByRole("textbox", { name: /Alasan pembatalan/ });
      await expect(konfirmasi).toBeDisabled();
      await alasan.fill("   ");
      await expect(konfirmasi).toBeDisabled();
      await tangkap(page, "batal-dengan-pendahulu");
      await popup.getByRole("button", { name: "Kembali" }).click();
      await expect(rencana).toContainText("Direncanakan");
      await rencana.getByRole("button", { name: /Batalkan rencana/ }).click();
      await alasan.fill("Rencana uji ditunda");
      for (const gelap of [false, true]) {
        await page.mouse.move(0, 0);
        await page.evaluate((mode) => document.documentElement.classList.toggle("dark", mode), gelap);
        await expect.poll(() => konfirmasi.evaluate((el) => {
          const contoh = document.createElement("span");
          contoh.style.backgroundColor = "var(--primary)";
          el.appendChild(contoh);
          const ukuran = getComputedStyle(el);
          const sama = ukuran.backgroundColor === getComputedStyle(contoh).backgroundColor;
          contoh.remove();
          return sama && ukuran.color === "rgb(255, 255, 255)";
        })).toBe(true);
        if (page.viewportSize()!.width > 360) {
          const awal = await konfirmasi.evaluate((el) => {
            const gaya = getComputedStyle(el);
            return { latar: gaya.backgroundColor, bayangan: gaya.boxShadow };
          });
          await konfirmasi.hover();
          await expect.poll(() => konfirmasi.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe(awal.bayangan);
          await expect(konfirmasi).toHaveCSS("background-color", awal.latar);
          await expect(konfirmasi).toHaveCSS("color", "rgb(255, 255, 255)");
        }
      }
      await page.evaluate(() => document.documentElement.classList.remove("dark"));
      await tangkap(page, "batal-tombol-aktif");
      await konfirmasi.click();
      await expect(rencana).toContainText("Dibatalkan");
      await expect(page.getByRole("status").filter({ hasText: /Rencana versi .* dibatalkan/ })).toHaveCount(1);
      await expect(rencana.getByRole("button", { name: /Batalkan rencana|Buat revisi|Salin/ })).toHaveCount(0);
      await rencana.getByRole("button", { name: /Lihat versi/ }).click();
      await expect(page.getByRole("dialog")).toContainText("Rencana uji ditunda");
      await page.keyboard.press("Escape");

      const tanggalServer = page.waitForResponse((respons) => respons.url().endsWith("/rpc/hrd_jadwal_pengelola") && respons.ok());
      await tabel.getByRole("row", { name: /Pola sekarang/ }).getByRole("button", { name: /Buat revisi/ }).click();
      const { hari_ini, paling_cepat } = await (await tanggalServer).json();
      await expect(page.getByText(/Draf dari versi/)).toBeVisible();
      await page.getByLabel("Berlaku mulai").click();
      const tanggalHariIni = new Date(hari_ini + "T12:00:00+07:00");
      if (hari_ini.slice(0, 7) !== paling_cepat.slice(0, 7)) {
        await page.getByRole("button", { name: "Bulan sebelumnya", exact: true }).click();
      }
      const hariIni = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" }).format(tanggalHariIni);
      const tombolHariIni = page.getByRole("button", { name: hariIni, exact: true });
      await expect(tombolHariIni).toBeVisible();
      await expect(tombolHariIni).toBeDisabled();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Riwayat versi", exact: true }).click();
      const arsip = tabel.getByRole("row", { name: /Pola arsip/ });
      await expect(arsip).toContainText("Berakhir");
      await arsip.getByRole("button", { name: /Salin sebagai versi baru/ }).click();
      const selDraf = page.getByRole("button", { name: "Crew Arsip P86, Sen, Masuk" });
      await expect(selDraf).toBeVisible();
      await selDraf.click();
      await expect(page.getByRole("button", { name: "Crew Arsip P86, Sen, Libur" })).toBeVisible();
      expect(sql(`select pola from hrd.jadwal_outlet_anggota where karyawan_id='${crew}'`)).toBe("1000000");

      await page.goto(jadwal + "?outlet=" + b + "&riwayat=1");
      const pertama = tabel.getByRole("row", { name: /Rencana pertama/ });
      await pertama.getByRole("button", { name: /Batalkan rencana/ }).click();
      await expect(popup).toContainText("Belum ada jadwal");
      await tangkap(page, "batal-tanpa-pendahulu");
      await alasan.fill("Rencana pembukaan ditunda");
      await konfirmasi.click();
      await expect(pertama).toContainText("Dibatalkan");
      await page.goto(beranda);
      await expect(page.locator('a[href="' + jadwal + '?outlet=' + b + '&riwayat=1"]')).toBeVisible();
      await tangkap(page, "beranda-celah");
      await page.locator('a[href="' + jadwal + '?outlet=' + b + '&riwayat=1"]').click();
      await expect(pertama).toContainText("Dibatalkan");
    } finally {
      sql(`begin;
        delete from hrd.jadwal_outlet_anggota where karyawan_id='${crew}';
        delete from hrd.jadwal_outlet_versi where outlet_id in ('${a}','${b}');
        delete from hrd.karyawan where id='${crew}';
        delete from hrd.outlet where id in ('${a}','${b}');
        commit;`);
    }
  });
});
