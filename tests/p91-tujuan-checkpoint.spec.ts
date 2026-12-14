import { buktiVisualP91 } from "./p91-bukti-visual";
import { expect, test } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });

test("ketuk tujuan memilih outlet aktif, membuka rincian, dan menawarkan luar jadwal secara eksplisit", async ({ page }, info) => {
  const lokasi = [
    { id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 },
    { id: "02", nama: "Outlet Uji Dua", lintang: 0, bujur: 0, radius_meter: 100 },
    { id: "03", nama: "Outlet Uji Tambahan", lintang: 0, bujur: 0, radius_meter: 100 },
  ];
  const catatan = lokasi.slice(0, 2).map((l, i) => ({ id: "catatan-" + i, outlet_id: l.id, jenis: "Tiba",
    waktu: "2026-12-15T01:00:00.000Z", batas: i === 0 ? "09:30" : "12:30", status: "Tepat", status_waktu: "Tepat", urutan: i + 1 }));
  let lengkap = false;
  await page.route("**/rpc/hrd_checkpoint_hari", (rute) => rute.fulfill({ json: {
    sekarang: "2026-12-15T01:00:00.000Z", tanggal: "2026-12-15", boleh_catat: true,
    rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] }, lokasi, catatan: lengkap ? catatan : [],
  } }));
  await page.route("**/rpc/hrd_detail_checkpoint", (rute) => rute.fulfill({ json: {
    ...catatan[1], foto: "foto-uji", alasan_lokasi: "Izin GPS ditolak", keterangan: "Bukti sintetis",
  } }));
  await page.goto("/head-office/checkpoint/");
  const tabel = page.getByRole("table", { name: "Rute hari ini", exact: true });
  const nama = "02-Outlet Uji Dua";
  const tujuan = tabel.getByRole("button", { name: nama, exact: true });
  await tujuan.click({ timeout: 7000 });
  await expect(tujuan).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toContainText(nama);
  await expect(page.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
  lengkap = true;
  await page.reload();
  await expect(page.getByRole("heading", { name: "Semua outlet sudah dicatat" })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-semua-tercatat");
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toHaveCount(0);
  await tujuan.click();
  const rincian = page.getByRole("dialog", { name: nama, exact: true });
  await expect(rincian.getByText("Bukti sintetis")).toBeVisible();
  await expect(rincian.getByRole("button", { name: "Siapkan foto bukti" })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-rincian", rincian);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Catat di luar jadwal", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Outlet tujuan" })).toContainText("03-Outlet Uji Tambahan");
  await page.getByRole("tab", { name: "Pantau" }).click();
  await tujuan.click();
  await expect(rincian).toBeVisible();
});

test("tujuan dalam antrean tetap tertunda dan hanya menampilkan bukti perangkat", async ({ page }, info) => {
  const akun = await storagePeran("owner");
  const sesi = JSON.parse(akun.origins[0].localStorage[0].value);
  const waktu = "2026-12-15T01:00:00.000Z";
  await page.route("**/rpc/hrd_checkpoint_hari", (rute) => rute.fulfill({ json: {
    sekarang: waktu, tanggal: "2026-12-15", boleh_catat: true,
    rute: { outlet: ["01"], tiba: ["09:30"] }, catatan: [],
    lokasi: [{ id: "01", nama: "Outlet Uji Satu", lintang: 0, bujur: 0, radius_meter: 100 }],
  } }));
  await page.addInitScript(() => Object.defineProperty(navigator, "onLine", { configurable: true, value: false }));
  const url = "/head-office/checkpoint/";
  await page.goto(url);
  await expect(page.getByRole("heading", { name: "Catat tiba" })).toBeVisible();
  await page.evaluate(({ akun, waktu }) => new Promise<void>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
    buka.onupgradeneeded = () => buka.result.createObjectStore("checkpoint", { keyPath: ["akun", "id"] }).createIndex("akun", "akun");
    buka.onerror = () => reject(buka.error);
    buka.onsuccess = () => {
      const db = buka.result;
      const simpan = db.transaction("checkpoint", "readwrite");
      simpan.objectStore("checkpoint").put({ akun, waktuHP: Date.parse(waktu), id: "antrean-uji", jenis: "Tiba",
        outlet_id: "01", offline: true, foto: new Uint8Array([255, 216, 255, 217]).buffer,
        alasan_lokasi: "", penyebab_telat: "", keterangan: "Bukti lokal", lintang: null, bujur: null, akurasi: null });
      simpan.oncomplete = () => { db.close(); resolve(); };
      simpan.onerror = () => { db.close(); reject(simpan.error); };
    };
  }), { akun: sesi.user.id, waktu });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Menunggu antrean" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Semua outlet sudah dicatat" })).toHaveCount(0);
  await page.getByRole("table", { name: "Rute hari ini" }).getByRole("button", { name: "01-Outlet Uji Satu" }).click();
  const detail = page.getByRole("dialog", { name: "01-Outlet Uji Satu" });
  await expect(detail.getByText("Dalam antrean", { exact: true })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-rincian-antrean", detail);
  await detail.getByRole("button", { name: "Siapkan foto bukti" }).click();
  await expect(detail.getByRole("link", { name: "Buka foto bukti" })).toHaveAttribute("href", /^blob:/);
});

test("nama tujuan yang panjang menyisakan ruang untuk Status tanpa menggeser tabel", async ({ page }, info) => {
  const awalan = "Outlet Uji Kecamatan dengan Nama Panjang di Persimpangan";
  const nama = awalan + " Utara";
  const namaKedua = awalan + " Selatan";
  await page.route("**/rpc/hrd_checkpoint_hari", (rute) => rute.fulfill({ json: {
    sekarang: "2026-12-15T01:00:00.000Z", tanggal: "2026-12-15", boleh_catat: true, catatan: [],
    rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] },
    lokasi: [nama, namaKedua].map((namaOutlet, i) => ({ id: "0" + (i + 1), nama: namaOutlet,
      lintang: 0, bujur: 0, radius_meter: 100 })),
  } }));
  await page.goto("/head-office/checkpoint/");
  const tabel = page.getByRole("table", { name: "Rute hari ini", exact: true });
  const tombol = tabel.getByRole("button", { name: "01-" + nama, exact: true });
  await expect(tombol).toBeVisible();
  const status = tabel.getByRole("row").filter({
    has: page.getByRole("button", { name: "01-" + nama, exact: true }),
  }).getByText("Belum dicatat", { exact: true });
  await expect(status).toBeVisible();
  const ukuran = await status.evaluate((elemen) => {
    const wilayah = elemen.closest<HTMLElement>('[role="region"]')!;
    const namaOutlet = elemen.closest("tr")!.querySelector("button")!;
    const batas = wilayah.getBoundingClientRect();
    const pil = elemen.getBoundingClientRect();
    const css = getComputedStyle(namaOutlet);
    return {
      scrollKiri: wilayah.scrollLeft, statusKanan: pil.right, batasKanan: Math.min(batas.left + wilayah.clientWidth, innerWidth),
      statusKiri: pil.left, batasKiri: batas.left + wilayah.clientLeft, lebarNama: namaOutlet.clientWidth,
      lebarTeks: namaOutlet.scrollWidth, ellipsis: css.textOverflow, spasi: css.whiteSpace,
    };
  });
  const batasLayar = await page.getByRole("combobox", { name: "Outlet tujuan" }).evaluate((elemen) => ({
    pemilihKanan: elemen.getBoundingClientRect().right,
    kartuKanan: elemen.closest("section")!.getBoundingClientRect().right,
    viewport: innerWidth,
  }));
  expect(batasLayar.pemilihKanan).toBeLessThanOrEqual(batasLayar.kartuKanan);
  expect(batasLayar.kartuKanan).toBeLessThanOrEqual(batasLayar.viewport);
  expect(ukuran.scrollKiri).toBe(0);
  expect(ukuran.statusKanan).toBeLessThanOrEqual(ukuran.batasKanan);
  expect(ukuran.statusKiri).toBeGreaterThanOrEqual(ukuran.batasKiri);
  await expect(tabel.getByRole("columnheader").nth(1)).toHaveText("Status");
  expect(ukuran.lebarNama).toBeLessThan(ukuran.lebarTeks);
  expect(ukuran.ellipsis).toBe("ellipsis");
  expect(ukuran.spasi).toBe("nowrap");
  await info.attach("ukuran Checkpoint", { body: JSON.stringify({ ...ukuran, ...batasLayar }), contentType: "application/json" });
  await buktiVisualP91(page, info, "checkpoint-nama-panjang");
  const pemilih = page.getByRole("combobox", { name: "Outlet tujuan" });
  const keterangan = page.getByRole("textbox", { name: "Keterangan (tidak wajib)" });
  const kedua = tabel.getByRole("button", { name: "02-" + namaKedua, exact: true });
  async function lihatNama(label: string) {
    const popup = page.getByRole("tooltip", { name: label, exact: true });
    await expect(popup).toBeVisible();
    const ukuranNama = await popup.evaluate((el) => {
      const isi = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
      const kata = document.createRange();
      kata.selectNode(isi);
      const batas = el.getBoundingClientRect();
      const teks = [...kata.getClientRects()];
      return teks.length > 0 && getComputedStyle(el).textOverflow !== "ellipsis" && teks.every((r) =>
        r.left >= Math.max(0, batas.left) - 0.5 && r.right <= Math.min(innerWidth, batas.right) + 0.5 &&
        r.top >= Math.max(0, batas.top) - 0.5 && r.bottom <= Math.min(innerHeight, batas.bottom) + 0.5);
    }, undefined, { timeout: 5000 });
    expect(ukuranNama).toBe(true);
  }
  const ketuk = (target: typeof tombol) => page.viewportSize()!.width === 360
    ? target.tap({ timeout: 5000 }) : target.click({ timeout: 5000 });
  await ketuk(kedua);
  await expect(kedua).toHaveAttribute("aria-current", "true");
  await expect(pemilih).toContainText(namaKedua);
  await expect(page.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
  await lihatNama("02-" + namaKedua);
  await keterangan.fill("Isi tetap ada saat tujuan aktif diketuk ulang.");
  await ketuk(kedua);
  await lihatNama("02-" + namaKedua);
  await expect(keterangan).toHaveValue("Isi tetap ada saat tujuan aktif diketuk ulang.");
  await buktiVisualP91(page, info, "checkpoint-nama-lengkap");
  await ketuk(tombol);
  await lihatNama("01-" + nama);
  await expect(page.getByRole("tooltip", { name: "02-" + namaKedua, exact: true })).toHaveCount(0);
  await expect(pemilih).toContainText(nama);
  await expect(tombol).toHaveAttribute("aria-current", "true");
  await expect(keterangan).toHaveValue("");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip", { name: "01-" + nama, exact: true })).toHaveCount(0);
});
