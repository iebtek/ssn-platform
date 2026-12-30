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
  const daftar = page.getByRole("list", { name: "Rute hari ini", exact: true });
  const nama = "02-Outlet Uji Dua";
  const tujuan = daftar.getByRole("button", { name: nama, exact: true });
  const kartu = page.getByRole("region", { name: "Rute hari ini", exact: true });
  await expect(kartu).toContainText("0 dari 2 outlet tercatat");
  await expect(kartu.getByRole("img", { name: /0 Tercatat, 2 Belum tercatat/ })).toBeVisible();
  await expect(kartu.getByRole("link", { name: "Atur rute" })).toBeVisible();
  await expect(daftar.getByRole("listitem")).toHaveCount(2);
  await expect(daftar.getByRole("listitem").nth(1).getByText("2", { exact: true })).toBeVisible();
  await buktiVisualP91(page, info, "rute-bernomor-catat");
  await tujuan.click({ timeout: 7000 });
  const popup = page.getByRole("dialog", { name: "Catat tiba", exact: true });
  await expect(popup.getByRole("button", { name: "Outlet tujuan" })).toContainText(nama);
  await expect(popup.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
  await popup.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(popup).toBeHidden();
  lengkap = true;
  await page.reload();
  await expect(kartu).toContainText("2 dari 2 outlet tercatat");
  await expect(daftar.locator("svg.lucide-check")).toHaveCount(2);
  await expect(daftar.getByText("Belum dicatat", { exact: true })).toHaveCount(0);
  await expect(daftar.getByText("Dalam antrean", { exact: true })).toHaveCount(0);
  await buktiVisualP91(page, info, "checkpoint-semua-tercatat");
  await expect(page.getByRole("button", { name: "Outlet tujuan" })
    .or(page.getByRole("combobox", { name: "Outlet tujuan" }))).toHaveCount(0);
  await tujuan.click();
  const rincian = page.getByRole("dialog", { name: nama, exact: true });
  await expect(rincian.getByText("Bukti sintetis")).toBeVisible();
  await expect(rincian.getByRole("button", { name: "Siapkan foto bukti" })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-rincian", rincian);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Catat di luar jadwal", exact: true }).click();
  const popupLuar = page.getByRole("dialog", { name: "Catat di luar jadwal", exact: true });
  await expect(popupLuar.getByRole("button", { name: "Outlet tujuan" })).toContainText("03-Outlet Uji Tambahan");
  await popupLuar.getByRole("button", { name: "Batal", exact: true }).click();
  await expect(popupLuar).toBeHidden();
  await page.getByRole("tab", { name: "Pantau" }).click();
  await expect(kartu).toContainText("2 dari 2 outlet tercatat");
  await expect(daftar.locator("svg.lucide-check")).toHaveCount(2);
  await expect(daftar.locator("[aria-current]")).toHaveCount(0);
  await buktiVisualP91(page, info, "rute-bernomor-pantau");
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
  await expect(page.getByRole("heading", { name: "Antar ke outlet" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Catat tiba" })).toHaveCount(0);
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
  const tombolAntrean = page.getByRole("list", { name: "Rute hari ini" }).getByRole("button", { name: "01-Outlet Uji Satu" });
  await expect(tombolAntrean).toContainText("Dalam antrean");
  await expect(tombolAntrean).toContainText("Di perangkat");
  await expect(tombolAntrean.locator("svg.lucide-wifi-off")).toHaveCount(1);
  await expect(tombolAntrean.locator("svg.lucide-check")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Rute hari ini", exact: true })).toContainText("0 dari 1 outlet tercatat");
  await tombolAntrean.click();
  const detail = page.getByRole("dialog", { name: "01-Outlet Uji Satu" });
  await expect(detail.getByText("Dalam antrean", { exact: true })).toBeVisible();
  await buktiVisualP91(page, info, "checkpoint-rincian-antrean", detail);
  await detail.getByRole("button", { name: "Siapkan foto bukti" }).click();
  await expect(detail.getByRole("link", { name: "Buka foto bukti" })).toHaveAttribute("href", /^blob:/);
});

test("nama lengkap dan Status muat di daftar tujuan saat berpindah atau mengetuk ulang", async ({ page }, info) => {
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
  const daftar = page.getByRole("list", { name: "Rute hari ini", exact: true });
  const tombol = daftar.getByRole("button", { name: "01-" + nama, exact: true });
  await expect(tombol).toBeVisible();
  const popup = page.getByRole("dialog", { name: "Catat tiba", exact: true });
  const pemilih = popup.getByRole("button", { name: "Outlet tujuan" });
  const keterangan = popup.getByRole("textbox", { name: "Keterangan (tidak wajib)" });
  const pastikanSelebar = async (namaTujuan: string) => {
    await expect(pemilih).toContainText(namaTujuan);
    const batas = await pemilih.evaluate((el) => {
      const kartu = el.closest("[role=dialog]")!;
      const a = el.getBoundingClientRect();
      const b = kartu.getBoundingClientRect();
      return { pemilihKanan: a.right, kartuKanan: b.right, viewport: innerWidth };
    });
    expect(batas.pemilihKanan).toBeLessThanOrEqual(batas.kartuKanan + 0.5);
    expect(batas.kartuKanan).toBeLessThanOrEqual(batas.viewport + 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(batas.viewport);
    await info.attach("ukuran pemilih " + namaTujuan, { body: JSON.stringify(batas), contentType: "application/json" });
  };
  const kedua = daftar.getByRole("button", { name: "02-" + namaKedua, exact: true });
  for (const [baris, label] of [[tombol, "01-" + nama], [kedua, "02-" + namaKedua]] as const) {
    const teks = baris.getByText(label, { exact: true });
    const status = baris.getByText("Belum dicatat", { exact: true });
    await expect(teks).toBeVisible();
    await expect(status).toBeVisible();
    const ukuran = await teks.evaluate((el) => {
      const baris = el.closest("button")!;
      const batas = baris.getBoundingClientRect();
      const pil = [...baris.querySelectorAll("span")].find((item) => item.textContent === "Belum dicatat" && item.querySelector("svg"))!;
      const status = pil.getBoundingClientRect();
      const rentang = document.createRange();
      rentang.selectNodeContents(el);
      return { statusKanan: status.right, batasKanan: Math.min(batas.right, innerWidth),
        teksKanan: Math.max(...Array.from(rentang.getClientRects(), (kotak) => kotak.right)), statusKiri: status.left };
    });
    expect(ukuran.statusKanan).toBeLessThanOrEqual(ukuran.batasKanan);
    expect(ukuran.teksKanan).toBeLessThanOrEqual(ukuran.statusKiri);
    await info.attach(label, { body: JSON.stringify(ukuran), contentType: "application/json" });
  }
  const ketuk = (target: typeof tombol) => page.viewportSize()!.width === 360
    ? target.tap({ timeout: 5000 }) : target.click({ timeout: 5000 });
  await ketuk(kedua);
  await pastikanSelebar("02-" + namaKedua);
  await expect(popup.getByText("Batas tiba 12.30 WIB", { exact: true })).toBeVisible();
  await keterangan.fill("Isi sementara di popup.");
  await buktiVisualP91(page, info, "checkpoint-nama-lengkap");
  await popup.getByRole("button", { name: "Batal", exact: true }).click();
  const konfirmasi = page.getByRole("alertdialog", { name: "Buang perubahan?" });
  await konfirmasi.getByRole("button", { name: "Buang", exact: true }).click();
  await expect(popup).toBeHidden();
  await ketuk(tombol);
  await pastikanSelebar("01-" + nama);
  await expect(keterangan).toHaveValue("");
});
