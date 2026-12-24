import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { buktiVisualP91 } from "./p91-bukti-visual";
import { storagePeran } from "./local-auth.mjs";

const checkpoint = "/head-office/checkpoint/";
const waktuServer = "2026-12-14T01:46:00.000Z";
const tanggal = "2026-12-14";
const lokasi = [
  { id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 },
  { id: "02", nama: "Outlet Uji Dua", lintang: 0, bujur: 0, radius_meter: 100 },
  { id: "03", nama: "Outlet Uji Tiga", lintang: 0, bujur: 0, radius_meter: 100 },
  { id: "04", nama: "Outlet Uji Empat", lintang: 0, bujur: 0, radius_meter: 100 },
];
const catatanServer = [
  { id: "00000000-0000-4000-8000-000000000001", outlet_id: "01", jenis: "Tiba", waktu: waktuServer, batas: "09:30", status: "Tepat" },
  { id: "00000000-0000-4000-8000-000000000003", outlet_id: "03", jenis: "Tiba", waktu: waktuServer, batas: null, status: "Perlu dicek" },
];

function dataServer(ubah: Record<string, unknown> = {}) {
  return {
    sekarang: waktuServer, tanggal, boleh_catat: true,
    rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" },
    alasan_jadwal: "Kendaraan diperiksa", jadwal_berikutnya: { tanggal: "2026-12-16", jumlah: 2 },
    lokasi, catatan: [], ...ubah,
  };
}

async function pasangServer(page: Page, data: () => object) {
  await page.route("**/rpc/hrd_checkpoint_hari", (route) => route.fulfill({ json: data() }));
}

async function ubahOnline(page: Page, nyala: boolean) {
  await page.evaluate((aktif) => {
    localStorage.setItem("qa-online", aktif ? "ya" : "tidak");
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => aktif });
    window.dispatchEvent(new Event(aktif ? "online" : "offline"));
  }, nyala);
}

async function isiAntrean(page: Page, akun: string, isi: object[]) {
  await page.evaluate(({ akun, isi }) => new Promise<void>((selesai, gagal) => {
    const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
    buka.onupgradeneeded = () => buka.result.createObjectStore("checkpoint", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
    buka.onerror = () => gagal(buka.error);
    buka.onsuccess = () => {
      const db = buka.result;
      const tx = db.transaction("checkpoint", "readwrite");
      for (const item of isi) tx.objectStore("checkpoint").put({ ...item, akun, foto: new Uint8Array([255, 216, 255, 217]).buffer });
      tx.oncomplete = () => { db.close(); selesai(); };
      tx.onerror = () => gagal(tx.error);
    };
  }), { akun, isi });
}

async function kartuLuar(page: Page) {
  const kartu = page.getByRole("region", { name: "Di luar jadwal hari ini", exact: true });
  await expect(kartu).toBeVisible();
  return kartu;
}

async function gambar(page: Page, info: Parameters<typeof buktiVisualP91>[1], nama: string) {
  await buktiVisualP91(page, info, nama);
}

test("hari tanpa jadwal menampilkan catatan server tanpa 0/0 dan aksi sesuai peran", async ({ browser }, info) => {
  const halaman = await Promise.all(["owner", "logistik", "manager"].map(async (peran) => ({
    peran, page: await browser.newPage({ ...info.project.use, storageState: await storagePeran(peran) }),
  })));
  try {
    for (const { peran, page } of halaman) {
      await pasangServer(page, () => dataServer({
        boleh_catat: peran !== "manager",
        catatan: [catatanServer[1]],
      }));
      await page.goto(checkpoint);
      const kartu = await kartuLuar(page);
      await expect(page.getByRole("heading", { name: "Tidak ada jadwal antar hari ini" })).toHaveCount(0);
      await expect(kartu).not.toContainText("0 dari 0");
      const baris = kartu.getByRole("list", { name: "Di luar jadwal hari ini", exact: true })
        .getByRole("button", { name: "03-Outlet Uji Tiga", exact: true });
      await expect(baris.locator("svg.lucide-check")).toHaveCount(1);
      await expect(baris.locator("svg.lucide-wifi-off")).toHaveCount(0);
      await expect(baris).toContainText("Dicatat 08.46 WIB");
      await expect(baris).toContainText("Perlu dicek");
      await expect(page.getByRole("main").getByRole("link", { name: "Atur rute", exact: true })).toHaveCount(
        peran === "owner" || peran === "manager" ? 1 : 0,
      );
      await expect(page.getByRole("button", { name: "Catat di luar jadwal", exact: true })).toHaveCount(
        peran === "owner" || peran === "logistik" ? 1 : 0,
      );
      if (peran === "owner") {
        await gambar(page, info, "luar-server-catat");
        await baris.click();
        const rincian = page.getByRole("dialog", { name: "03-Outlet Uji Tiga", exact: true });
        await expect(rincian.getByText("Di luar jadwal", { exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
        await page.getByRole("tab", { name: "Pantau", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Antar ke outlet hari ini", exact: true })).toBeVisible();
        const pantau = await kartuLuar(page);
        await expect(pantau.getByRole("button", { name: "03-Outlet Uji Tiga", exact: true })).toContainText("Dicatat 08.46 WIB");
        await expect(pantau.getByRole("button", { name: "Catat di luar jadwal", exact: true })).toHaveCount(0);
        await gambar(page, info, "luar-server-pantau");
      }
    }
  } finally {
    await Promise.all(halaman.map(({ page }) => page.context().close()));
  }
});

test("antrean saja dibedakan dari server, bergulir mengikuti jam perangkat, lalu sinkron saat tersambung", async ({ browser }, info) => {
  const akun = await storagePeran("owner");
  const sesi = JSON.parse(akun.origins[0].localStorage.find((item) => item.name.includes("auth-token"))!.value);
  const page = await browser.newPage({ ...info.project.use, storageState: akun });
  const id = randomUUID();
  let serverCatatan: object[] = [];
  const permintaan: { data?: Record<string, unknown> }[] = [];
  try {
    await page.addInitScript(() => {
      localStorage.setItem("ssn-theme", "light");
      if (!localStorage.getItem("qa-online")) localStorage.setItem("qa-online", "ya");
      Object.defineProperty(navigator, "onLine", {
        configurable: true, get: () => localStorage.getItem("qa-online") === "ya",
      });
    });
    await pasangServer(page, () => dataServer({ catatan: serverCatatan }));
    await page.route("**/storage/v1/object/**", (route) => route.fulfill({ status: 200, json: { Key: "uji" } }));
    await page.route("**/rpc/hrd_catat_checkpoint", async (route) => {
      permintaan.push(route.request().postDataJSON());
      serverCatatan = [{
        id, outlet_id: "01", jenis: "Tiba", waktu: waktuServer, batas: null, status: "Perlu dicek",
      }];
      await route.fulfill({ json: serverCatatan[0] });
    });
    await page.clock.setFixedTime(new Date("2026-12-14T14:15:00Z"));
    await page.goto(checkpoint);
    await expect(page.getByText("Senin, 14 Des 2026 · Jam server 08.46 WIB", { exact: true })).toBeVisible();
    await ubahOnline(page, false);
    await expect(page.getByText("Offline · catatan akan masuk antrean perangkat.", { exact: true })).toBeVisible();
    await expect(page.getByText("Senin, 14 Des 2026 · Jam perangkat 21.15 WIB", { exact: true })).toBeVisible();
    await isiAntrean(page, sesi.user.id, [{
      id, waktuHP: Date.parse("2026-12-14T14:15:00Z"), offline: true, jenis: "Tiba",
      outlet_id: "01", alasan_lokasi: "Izin GPS ditolak", penyebab_telat: "", keterangan: "Uji kunjungan di luar jadwal",
      lintang: null, bujur: null, akurasi: null,
    }]);
    await page.reload();
    const kartu = await kartuLuar(page);
    await expect(kartu).not.toContainText("0 dari 0");
    const lokal = kartu.getByRole("list", { name: "Di luar jadwal hari ini", exact: true })
      .getByRole("button", { name: "01-Outlet Uji Satu", exact: true });
    await expect(lokal.locator("svg.lucide-wifi-off")).toHaveCount(1);
    await expect(lokal.locator("svg.lucide-check")).toHaveCount(0);
    await expect(lokal).toContainText("Di perangkat 21.15 WIB");
    await expect(lokal).toContainText("Dalam antrean");
    await expect(page.getByText("Senin, 14 Des 2026 · Jam perangkat 21.15 WIB", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Antrean offline/ })).toBeVisible();
    await gambar(page, info, "luar-antrean");
    await ubahOnline(page, true);
    await expect.poll(() => permintaan.length).toBe(1);
    expect(permintaan[0].data).toMatchObject({
      id, outlet_id: "01", offline: true, alasan_lokasi: "Izin GPS ditolak", jam_hp: "2026-12-14T14:15:00.000Z",
    });
    const server = await kartuLuar(page);
    const tersinkron = server.getByRole("button", { name: "01-Outlet Uji Satu", exact: true });
    await expect(tersinkron.locator("svg.lucide-check")).toHaveCount(1);
    await expect(tersinkron.locator("svg.lucide-wifi-off")).toHaveCount(0);
    await expect(tersinkron).toContainText("Dicatat 08.46 WIB");
    await expect(page.getByRole("heading", { name: /Antrean offline/ })).toHaveCount(0);
    await expect(page.getByText("Senin, 14 Des 2026 · Jam server 08.46 WIB", { exact: true })).toBeVisible();
    await gambar(page, info, "luar-sinkron");
  } finally {
    await page.context().close();
  }
});

test("campuran terjadwal dan luar jadwal tetap memakai Rute hari ini", async ({ page }, info) => {
  await pasangServer(page, () => dataServer({
    rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] },
    catatan: catatanServer,
  }));
  await page.goto(checkpoint);
  const kartu = page.getByRole("region", { name: "Rute hari ini", exact: true });
  await expect(kartu).toBeVisible();
  await expect(kartu).toContainText("1 dari 2 outlet tercatat");
  const daftar = kartu.getByRole("list", { name: "Rute hari ini", exact: true });
  await expect(daftar.getByRole("listitem")).toHaveCount(3);
  await expect(daftar.getByRole("button", { name: "01-Outlet Uji Satu", exact: true })).toContainText("Tepat");
  await expect(daftar.getByRole("button", { name: "02-Outlet Uji Dua", exact: true })).toContainText("Belum dicatat");
  const luar = daftar.getByRole("button", { name: "03-Outlet Uji Tiga", exact: true });
  await expect(luar).toContainText("Di luar jadwal");
  await expect(luar).toContainText("Perlu dicek");
  await expect(luar.locator("svg.lucide-check")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Catat di luar jadwal", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Atur rute", exact: true })).toBeVisible();
  await gambar(page, info, "luar-campuran-catat");
  await page.getByRole("tab", { name: "Pantau", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Antar ke outlet hari ini", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Rute hari ini", exact: true })).toContainText("1 dari 2 outlet tercatat");
  await gambar(page, info, "luar-campuran-pantau");
});

test("hari kosong tanpa catatan tetap menampilkan keadaan kosong", async ({ page }, info) => {
  await pasangServer(page, () => dataServer({ rute: { outlet: [], tiba: [], pengecualian: "Tidak jalan" } }));
  await page.goto(checkpoint);
  await expect(page.getByRole("heading", { name: "Tidak ada jadwal antar hari ini" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Di luar jadwal hari ini" })).toHaveCount(0);
  await expect(page.getByText("0 dari 0", { exact: false })).toHaveCount(0);
  await expect(page.getByRole("main").getByRole("link", { name: "Atur rute", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Catat di luar jadwal", exact: true })).toBeVisible();
  await gambar(page, info, "luar-hari-kosong");
});

for (const terjadwal of [false, true]) {
  test(`antrean dan server pada outlet sama tetap terpisah (${terjadwal ? "terjadwal" : "luar jadwal"})`, async ({ browser }, info) => {
    const akun = await storagePeran("owner");
    const sesi = JSON.parse(akun.origins[0].localStorage.find((item) => item.name.includes("auth-token"))!.value);
    const page = await browser.newPage({ ...info.project.use, storageState: akun });
    const judul = terjadwal ? "Rute hari ini" : "Di luar jadwal hari ini";
    const namaOutlet = terjadwal ? "01-Outlet Uji Satu" : "03-Outlet Uji Tiga";
    const server = catatanServer[terjadwal ? 0 : 1];
    try {
      await page.addInitScript(() => Object.defineProperty(navigator, "onLine", { configurable: true, value: false }));
      await pasangServer(page, () => dataServer({
        ...(terjadwal && { rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] } }),
        catatan: [server],
      }));
      await page.route("**/rpc/hrd_detail_checkpoint", (route) => {
        expect(route.request().postDataJSON().data.id).toBe(server.id);
        return route.fulfill({ json: { keterangan: "Bukti resmi pelaku lain", foto: null } });
      });
      await page.goto(checkpoint);
      const item = { waktuHP: Date.parse(waktuServer), offline: true, jenis: "Tiba", outlet_id: server.outlet_id,
        lintang: 0, bujur: 0, akurasi: 10, alasan_lokasi: "", penyebab_telat: "" };
      await isiAntrean(page, sesi.user.id, [
        { ...item, id: randomUUID(), keterangan: "Bukti lokal akun aktif" },
        { ...item, id: server.id, keterangan: "Salinan dengan ID sama" },
      ]);
      await isiAntrean(page, randomUUID(), [{ ...item, id: randomUUID(), keterangan: "Bukti lokal akun lain" }]);
      await page.reload();
      for (const tab of ["Catat", "Pantau"]) {
        await page.getByRole("tab", { name: tab, exact: true }).click();
        const kartu = page.getByRole("region", { name: judul, exact: true });
        const baris = kartu.getByRole("button", { name: namaOutlet, exact: true });
        await expect(baris).toHaveCount(2);
        if (terjadwal) {
          await expect(kartu).toContainText("1 dari 2 outlet tercatat");
          await expect(kartu.getByRole("listitem")).toHaveCount(2);
        }
        const resmi = baris.filter({ hasText: "Dicatat" });
        const lokal = baris.filter({ hasText: "Dalam antrean" });
        await expect(resmi.locator("svg.lucide-check")).toHaveCount(1);
        await expect(lokal.locator("svg.lucide-wifi-off")).toHaveCount(1);
        if (terjadwal) await expect(lokal).toContainText("Batas tiba 09.30");
        await gambar(page, info, `benturan-${terjadwal ? "terjadwal" : "luar"}-${tab.toLowerCase()}`);
        await lokal.click();
        const detail = page.getByRole("dialog", { name: namaOutlet, exact: true });
        await expect(detail.getByText("Bukti lokal akun aktif", { exact: true })).toBeVisible();
        await expect(detail.getByText(/Salinan dengan ID sama|Bukti lokal akun lain|Bukti resmi pelaku lain/)).toHaveCount(0);
        await detail.getByRole("button", { name: "Siapkan foto bukti" }).click();
        await expect(detail.getByRole("link", { name: "Buka foto bukti" })).toHaveAttribute("href", /^blob:/);
        await page.keyboard.press("Escape");
        await resmi.click();
        await expect(detail.getByText("Bukti resmi pelaku lain", { exact: true })).toBeVisible();
        await expect(detail.getByText("Bukti lokal akun aktif", { exact: true })).toHaveCount(0);
        await page.keyboard.press("Escape");
      }
      await page.reload();
      await expect(page.getByRole("heading", { name: "Antrean offline · 1", exact: true })).toBeVisible();
      const disimpan = await page.evaluate((akun) => new Promise<number>((selesai, gagal) => {
        const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
        buka.onerror = () => gagal(buka.error);
        buka.onsuccess = () => {
          const db = buka.result;
          const baca = db.transaction("checkpoint").objectStore("checkpoint").index("akun").count(akun);
          baca.onsuccess = () => { db.close(); selesai(baca.result); };
          baca.onerror = () => { db.close(); gagal(baca.error); };
        };
      }), sesi.user.id);
      expect(disimpan).toBe(2);
      await expect(page.getByRole("region", { name: judul, exact: true })
        .getByRole("button", { name: namaOutlet, exact: true })).toHaveCount(2);
    } finally {
      await page.context().close();
    }
  });
}

test("kartu Catat tanpa jadwal mengisi lebar area sampai formulir dibuka", async ({ page }, info) => {
  await pasangServer(page, () => dataServer({ catatan: [catatanServer[1]] }));
  await page.goto(checkpoint);
  const kartu = await kartuLuar(page);
  const ukuran = () => kartu.evaluate((el) => {
    const kartu = el.getBoundingClientRect(), wadah = el.parentElement!.getBoundingClientRect();
    return { kartu: kartu.width, wadah: wadah.width, selisih: wadah.right - kartu.right };
  });
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toHaveCount(0);
  const tertutup = await ukuran();
  expect(tertutup.selisih).toBeLessThanOrEqual(1);
  await expect(kartu.getByRole("link", { name: "Atur rute", exact: true })).toBeVisible();
  await gambar(page, info, "luar-form-tertutup");
  await page.getByRole("button", { name: "Catat di luar jadwal", exact: true }).click();
  const tujuan = page.getByRole("combobox", { name: "Outlet tujuan" });
  await expect(tujuan).toBeVisible();
  const terbuka = await ukuran();
  if (page.viewportSize()!.width >= 1024) expect(terbuka.kartu).toBeLessThan(terbuka.wadah * 0.55);
  else expect(terbuka.selisih).toBeLessThanOrEqual(1);
  const posisi = await tujuan.evaluate((el) => {
    const form = el.closest("section")!.getBoundingClientRect();
    const kartu = el.closest("section")!.parentElement!.querySelector('[aria-label="Di luar jadwal hari ini"]')!.getBoundingClientRect();
    return { formKanan: form.right, formAtas: form.top, formBawah: form.bottom, kartuKiri: kartu.left, kartuAtas: kartu.top };
  });
  if (page.viewportSize()!.width >= 1024) {
    expect(posisi.formKanan).toBeLessThan(posisi.kartuKiri);
    expect(posisi.formAtas).toBe(posisi.kartuAtas);
  } else expect(posisi.formBawah).toBeLessThan(posisi.kartuAtas);
  await info.attach("ukuran kartu", { body: JSON.stringify({ tertutup, terbuka, posisi }), contentType: "application/json" });
  await kartu.getByRole("link", { name: "Atur rute", exact: true }).waitFor();
  await gambar(page, info, "luar-form-terbuka");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(tujuan).toHaveCount(0);
  expect((await ukuran()).selisih).toBeLessThanOrEqual(1);
});
