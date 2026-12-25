import { mkdir, writeFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storageUji } from "./local-auth.mjs";

const hari = "2026-12-22";
const kontrol = ["Baris per halaman", "Halaman pertama", "Halaman sebelumnya", "Halaman berikutnya", "Halaman terakhir"];
const nomor = (i: number) => "PO-UJI-" + String(i).padStart(6, "0");

async function ukur(tabel: Locator) {
  return tabel.evaluate((el) => {
    function kotak(node: Element) {
      const { left, top, right, bottom } = node.getBoundingClientRect();
      return { left, top, right, bottom };
    }
    const viewport = { left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight };
    function batas(node: Element) {
      const wadah = [];
      const terlihat = { ...viewport };
      for (let p = node.parentElement; p; p = p.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(p);
        const potongX = /^(auto|scroll|hidden|clip|overlay)$/.test(overflowX);
        const potongY = /^(auto|scroll|hidden|clip|overlay)$/.test(overflowY);
        if (!potongX && !potongY) continue;
        const r = kotak(p);
        const left = r.left + p.clientLeft, top = r.top + p.clientTop;
        const right = left + p.clientWidth, bottom = top + p.clientHeight;
        wadah.push({ nama: p.dataset.slot ?? p.tagName, overflowX, overflowY, left, top, right, bottom,
          gulir: p.scrollTop, sisaGulir: p.scrollHeight - p.clientHeight - p.scrollTop });
        if (potongX) {
          terlihat.left = Math.max(terlihat.left, left);
          terlihat.right = Math.min(terlihat.right, right);
        }
        if (potongY) {
          terlihat.top = Math.max(terlihat.top, top);
          terlihat.bottom = Math.min(terlihat.bottom, bottom);
        }
      }
      return { wadah, terlihat };
    }
    const nav = el.closest("section")!.querySelector<HTMLElement>('nav[aria-label="Pagination tabel"]');
    const baris = Array.from(el.querySelectorAll("tbody tr"));
    const terakhir = baris.at(-1)!;
    const batasBaris = batas(terakhir);
    const posisiBaris = kotak(terakhir);
    // Baris tabel memang lebih lebar dari HP. Periksa rentang vertikal dan sel Dokumen yang beku.
    const dokumen = kotak(terakhir.firstElementChild!);
    const posisiNav = nav ? kotak(nav) : null;
    const batasNav = nav ? batas(nav) : null;
    const wadahTabel = el.closest('[data-slot="table-container"]')!.parentElement!;
    const posisiWadah = kotak(wadahTabel);
    const batasWadah = batas(wadahTabel);
    const jendela = document.querySelector('[role="listbox"]');
    const batasPilihan = jendela ? batas(jendela) : null;
    const opsi = jendela && batasPilihan ? Array.from(jendela.querySelectorAll('[role="option"]')).map((o) => {
      const r = kotak(o);
      const b = batasPilihan.terlihat;
      return { nilai: o.textContent, posisi: r,
        potong: Math.max(b.left - r.left, r.right - b.right, b.top - r.top, r.bottom - b.bottom, 0) };
    }) : [];
    const titik = document.elementFromPoint(
      (Math.max(dokumen.left, batasBaris.terlihat.left) + Math.min(dokumen.right, batasBaris.terlihat.right)) / 2,
      posisiBaris.bottom - 2,
    );
    const batasBarisBawah = Math.min(batasBaris.terlihat.bottom, posisiNav?.top ?? viewport.bottom);
    return {
      viewport, gulirDokumen: window.scrollY, posisiNav, batasNav,
      posisiHalaman: nav?.querySelector("[title]")?.textContent ?? null,
      posisiWadah, batasWadah, jarakWadahKeBawah: batasWadah.terlihat.bottom - posisiWadah.bottom,
      pilihan: jendela ? { posisi: kotak(jendela), batas: batasPilihan, opsi } : null,
      jarakBawah: posisiNav && batasNav ? batasNav.terlihat.bottom - posisiNav.bottom : null,
      kontrol: nav && batasNav ? Array.from(nav.querySelectorAll<HTMLButtonElement>("button")).map((t) => {
        const r = kotak(t);
        const b = batasNav.terlihat;
        const tengah = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
        return { nama: t.getAttribute("aria-label"), posisi: r, mati: t.disabled,
          diBawah: r.top >= b.bottom, terjangkau: t.disabled || t.contains(tengah),
          potong: Math.max(b.left - r.left, r.right - b.right, b.top - r.top, r.bottom - b.bottom, 0) };
      }) : [],
      jumlahBaris: baris.length, terakhir: terakhir.firstElementChild?.textContent,
      barisTerakhir: { posisi: posisiBaris, batas: batasBaris, terlihat:
        posisiBaris.top >= batasBaris.terlihat.top - 1 && posisiBaris.bottom <= batasBarisBawah + 1
        && terakhir.contains(titik), jarakKePagination: posisiNav ? posisiNav.top - posisiBaris.bottom : null },
    };
  });
}

async function gulirMentok(tabel: Locator) {
  await tabel.evaluate((el) => {
    for (let wadah = el.parentElement; wadah; wadah = wadah.parentElement) {
      if (/^(auto|scroll)$/.test(getComputedStyle(wadah).overflowY)) wadah.scrollTop = wadah.scrollHeight;
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
}

async function fixture(page: Page, origin: string, peran: "owner" | "logistik", jumlah: number) {
  // Sesi peramban fiktif. Semua permintaan Supabase dicegat, termasuk autentikasi.
  const user = { id: "8438e9e3-f54a-4d63-912b-108a0e783aa7", user_metadata: { full_name: "Tim Uji" } };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const klaim = Buffer.from(JSON.stringify({ exp, sub: user.id })).toString("base64url");
  const sesi = storageUji({ user, access_token: "eyJhbGciOiJub25lIn0." + klaim + ".dWpp",
    refresh_token: "sesi-uji", expires_at: exp }).origins[0].localStorage[0];
  await page.addInitScript(({ name, value }) => {
    localStorage.setItem(name, value);
    localStorage.setItem("ssn-theme", "light");
  }, sesi);
  const daftar = Array.from({ length: jumlah }, (_, i) => ({
    id: String(i + 1), po_id: String(i + 1), nomor: nomor(i + 1), jenis: "Supplier",
    tanggal: i % 2 ? "2026-12-21" : hari, supplier: "Pemasok Uji",
    barang: [{ nama: "Bahan Uji", jumlah: 2, satuan: "kg" }], tujuan: "00", antar_ke: "CK",
    status: i % 2 ? "Terlewat" : "Tertunda", tertunda_dari: i % 2 ? null : "2026-12-21",
    boleh_lapor: true, boleh_jadwal_ulang: peran === "owner" && i % 2 === 1, riwayat: [],
  }));
  const peringkat = (t: (typeof daftar)[number]) =>
    t.status === "Tertunda" ? 0 : (t.tanggal === hari || t.status === "Dalam perjalanan" ? 1 : 2);
  const urut = [...daftar].sort((a, b) => peringkat(a) - peringkat(b) || b.tanggal.localeCompare(a.tanggal));
  await page.route(/^https?:\/\//, async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "POST, GET, OPTIONS",
        "access-control-allow-headers": route.request().headers()["access-control-request-headers"] ?? "",
      } });
    }
    const rpc = url.pathname.split("/").at(-1);
    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      const json = rpc === "peran_saya" ? peran : rpc === "hrd_team_outlet" ? false :
        rpc === "hrd_pemberitahuan" ? { pesan: [], belum: 0 } :
        rpc === "hrd_daftar_ambil" ? { hari_ini: hari, akun_id: user.id, koreksi: peran === "owner", lapor: true, konfirmasi: peran === "owner", daftar } : [];
      return route.fulfill({ json, headers: { "access-control-allow-origin": "*" } });
    }
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: user });
    if (url.origin === origin) return route.continue();
    return route.abort();
  });
  return urut;
}

for (const peran of ["owner", "logistik"] as const)
  for (const tab of ["catat", "pantau"] as const)
    for (const jumlah of [25, 26, 117]) {
      test(`Pagination P98 · ${tab} · ${peran} · ${jumlah}`, async ({ page, baseURL }, info) => {
        const lebar = page.viewportSize()!.width;
        await page.setViewportSize({ width: lebar, height: 720 });
        const urut = await fixture(page, baseURL!, peran, jumlah);
        await page.goto("/head-office/pengantaran-barang/" + (tab === "pantau" ? "?tab=pantau" : ""));
        const tabel = page.getByRole("table", { name: tab === "catat" ? "Tugas pengantaran terbuka" : "Riwayat pengantaran", exact: true });
        const nav = page.getByRole("navigation", { name: "Pagination tabel", exact: true });
        const baris = tabel.locator("tbody tr");
        const pemilih = nav.getByRole("combobox", { name: "Baris per halaman" });
        await expect(baris).toHaveCount(25);
        await expect(baris.last()).toContainText(urut[24].nomor);
        await page.evaluate(() => document.fonts.ready.then(() => undefined));

        const rekam: Record<string, Awaited<ReturnType<typeof ukur>>> = {};
        const nama = `pagination-${tab}-${peran}-${jumlah}-${info.project.name}`;
        const folder = process.env.P98_PAGINATION_BUKTI;
        async function catat(tahap: string, hitung: number, mentok = false, foto = false) {
          const hasil = await ukur(tabel);
          rekam[tahap] = hasil;
          await info.attach(tahap, { body: JSON.stringify(hasil), contentType: "application/json" });
          if (folder && info.project.name.startsWith("chromium") && foto) {
            await mkdir(folder, { recursive: true });
            await page.screenshot({ path: folder + "/" + nama + "-" + tahap + ".png", animations: "disabled" });
          }
          expect(hasil.jumlahBaris, tahap).toBe(hitung);
          expect(hasil.kontrol.map((item) => item.nama), tahap).toEqual(jumlah === 25 ? [] : kontrol);
          if (jumlah > 25) {
            expect.soft(hasil.kontrol.filter((item) => item.potong > 1), tahap + " · kontrol terpotong").toEqual([]);
            expect.soft(Math.abs(hasil.jarakBawah! - 16), tahap + " · jarak bawah").toBeLessThanOrEqual(1);
            if (!hasil.pilihan) {
              expect.soft(hasil.kontrol.filter((item) => !item.terjangkau), tahap + " · kontrol tertutup").toEqual([]);
            }
          }
          const wadahGulir = hasil.barisTerakhir.batas.wadah.filter(({ overflowY }) => /^(auto|scroll)$/.test(overflowY));
          if (tahap === "awal") {
            expect.soft(hasil.gulirDokumen, tahap).toBe(0);
            expect.soft(wadahGulir.filter(({ gulir }) => gulir !== 0), tahap).toEqual([]);
          }
          if (mentok) {
            expect.soft(wadahGulir.filter(({ sisaGulir }) => sisaGulir > 1), tahap + " · belum mentok").toEqual([]);
            expect.soft(hasil.barisTerakhir.terlihat, tahap + " · baris terakhir").toBe(true);
            if (jumlah > 25) expect.soft(hasil.barisTerakhir.jarakKePagination!, tahap).toBeGreaterThanOrEqual(0);
          }
          return hasil;
        }

        try {
          await catat("awal", 25, false, jumlah === 117);
          await gulirMentok(tabel);
          await catat("mentok", 25, true, jumlah === 25);
          if (jumlah === 25) return;

          await nav.getByRole("button", { name: "Halaman terakhir" }).click();
          const sisa = jumlah % 25;
          await expect(nav).toContainText(Math.ceil(jumlah / 25) + " dari " + Math.ceil(jumlah / 25));
          await expect(baris).toHaveCount(sisa);
          await expect(baris.last()).toContainText(urut.at(-1)!.nomor);
          await catat("terakhir-25", sisa);
          await gulirMentok(tabel);
          await catat("terakhir-25-mentok", sisa, true);

          await pemilih.click();
          await expect(page.getByRole("option", { name: "50", exact: true })).toBeVisible();
          const daftarUkuran = await catat("pemilih-terbuka", sisa, false, lebar === 360 && jumlah === 117);
          expect(daftarUkuran.pilihan?.opsi.map((item) => item.nilai)).toEqual(["25", "50", "75", "100"]);
          expect(daftarUkuran.pilihan?.opsi.filter((item) => item.potong > 1)).toEqual([]);
          await page.getByRole("option", { name: "50", exact: true }).click();
          await expect(pemilih).toContainText("50");
          await expect(nav).toContainText("1 dari " + Math.ceil(jumlah / 50));
          await expect(baris).toHaveCount(Math.min(50, jumlah));
          await catat("ukuran-50", Math.min(50, jumlah));
          await gulirMentok(tabel);
          await catat("ukuran-50-mentok", Math.min(50, jumlah), true, lebar === 360 && jumlah === 117);
          if (jumlah > 50) await nav.getByRole("button", { name: "Halaman terakhir" }).click();
          const akhir = jumlah % 50;
          const halaman = Math.ceil(jumlah / 50);
          await expect(nav).toContainText(halaman + " dari " + halaman);
          await expect(baris).toHaveCount(akhir);
          await expect(baris.last()).toContainText(urut.at(-1)!.nomor);
          await catat("terakhir-50", akhir);
          await gulirMentok(tabel);
          await catat("terakhir-50-mentok", akhir, true, true);
        } finally {
          if (folder) {
            await mkdir(folder, { recursive: true });
            await writeFile(folder + "/" + nama + ".json", JSON.stringify(rekam, null, 2));
          }
        }
      });
    }
