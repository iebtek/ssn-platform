import { expect, test, type Page } from "@playwright/test";
import { storageUji } from "./local-auth.mjs";

const tanggal = "2026-12-22";
const sekarang = tanggal + "T01:45:00Z";
const checkpoint = "/head-office/checkpoint/";
const pengantaran = "/head-office/pengantaran-barang/";
const fotoUji = {
  name: "bukti.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64"),
};
const lokasiUji = [
  { id: "01", nama: "Outlet Uji 01", lintang: -6.2, bujur: 106.8, radius_meter: 100 },
  { id: "02", nama: "Outlet Uji 02", lintang: -6.21, bujur: 106.81, radius_meter: 100 },
];
const dokumenJalan = [
  {
    id: "dok-1",
    po_id: "dok-1",
    faktur_id: null,
    nomor: "PO-UJI-0001",
    outlet_id: "01",
    supplier: "Pemasok Satu",
    tanggal,
    status: "Dalam perjalanan",
    alasan_belum_serah: null,
    barang: [{ nama: "Tepung Uji", jumlah: 5, satuan: "kg" }],
  },
  {
    id: "dok-2",
    po_id: "dok-2",
    faktur_id: null,
    nomor: "PO-UJI-0002",
    outlet_id: "01",
    supplier: "Pemasok Dua",
    tanggal,
    status: "Dalam perjalanan",
    alasan_belum_serah: null,
    barang: [
      { nama: "Gula Uji", jumlah: 2, satuan: "kg" },
      { nama: "Garam Uji", jumlah: 1, satuan: "kg" },
    ],
  },
];

async function siapkanSesi(
  page: Page,
  origin: string,
  peran: "logistik" | "purchasing" | "owner",
  akunId: string,
  tanggapiRpc: (namaRpc: string, payload: Record<string, unknown> | undefined) => unknown,
  opsiGps?: { lintang: number; bujur: number; akurasi: number } | null,
) {
  const user = { id: akunId, user_metadata: { full_name: "Tim Uji" } };
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const klaim = Buffer.from(JSON.stringify({ exp, sub: user.id })).toString("base64url");
  const sesi = storageUji({
    user,
    access_token: "eyJhbGciOiJub25lIn0." + klaim + ".dWpp",
    refresh_token: "sesi-uji",
    expires_at: exp,
  }).origins[0].localStorage[0];
  await page.addInitScript(({ name, value, posisiAwal }) => {
    localStorage.setItem(name, value);
    localStorage.setItem("ssn-theme", "light");
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      get: () => sessionStorage.getItem("p139-offline") !== "ya",
    });
    navigator.geolocation.getCurrentPosition = (sukses, gagal) => {
      if (posisiAwal) {
        sukses({
          coords: {
            latitude: posisiAwal.lintang,
            longitude: posisiAwal.bujur,
            accuracy: posisiAwal.akurasi,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
            toJSON: () => ({}),
          },
          timestamp: Date.now(),
          toJSON: () => ({}),
        });
        return;
      }
      gagal?.({
        code: 1,
        message: "GPS uji tidak tersedia",
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
        toJSON: () => ({}),
      });
    };
  }, { name: sesi.name, value: sesi.value, posisiAwal: opsiGps === undefined ? { lintang: -6.2, bujur: 106.8, akurasi: 10 } : opsiGps });

  await page.route(/^https?:\/\//, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "OPTIONS") {
      return route.fulfill({
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "POST, GET, OPTIONS",
          "access-control-allow-headers": request.headers()["access-control-request-headers"] ?? "",
        },
      });
    }
    if (url.pathname.startsWith("/storage/v1/object/")) {
      return route.fulfill({ json: { Key: "hrd-logistik/uji.jpg" }, headers: { "access-control-allow-origin": "*" } });
    }
    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      const namaRpc = url.pathname.split("/").at(-1) ?? "";
      const body = request.postDataJSON() as Record<string, unknown> | null;
      if (namaRpc === "peran_saya") return route.fulfill({ json: peran, headers: { "access-control-allow-origin": "*" } });
      if (namaRpc === "hrd_team_outlet") return route.fulfill({ json: false, headers: { "access-control-allow-origin": "*" } });
      if (namaRpc === "hrd_pemberitahuan") return route.fulfill({ json: { pesan: [], belum: 0 }, headers: { "access-control-allow-origin": "*" } });
      const payload = (body?.data && typeof body.data === "object" && !Array.isArray(body.data) ? body.data : body) as Record<string, unknown> | null;
      const hasil = tanggapiRpc(namaRpc, payload ?? undefined);
      return route.fulfill({ json: hasil, headers: { "access-control-allow-origin": "*" } });
    }
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: user });
    if (url.origin === origin) return route.continue();
    return route.abort();
  });
}

test("P139 · centang dokumen di popup Catat tiba dan wajib alasan belum diserahkan", async ({ page, baseURL }) => {
  await page.clock.setFixedTime(new Date(sekarang));
  let kiriman: Record<string, unknown> | undefined;
  await siapkanSesi(page, baseURL!, "logistik", "11111111-1111-4111-8111-111111111111", (namaRpc, payload) => {
    if (namaRpc === "hrd_checkpoint_hari") {
      return {
        sekarang,
        tanggal,
        boleh_catat: true,
        jadwal_berikutnya: null,
        alasan_jadwal: null,
        rute: { outlet: ["01", "02"], tiba: ["09:30", "12:30"] },
        lokasi: lokasiUji,
        catatan: [],
        dokumen_jalan: dokumenJalan,
      };
    }
    if (namaRpc === "hrd_catat_checkpoint") {
      kiriman = payload;
      return { id: "cp-1", status: "Dalam waktu", dokumen_ditolak: [] };
    }
    return [];
  });

  await page.goto(checkpoint);
  await page.getByRole("list", { name: "Rute hari ini", exact: true })
    .getByRole("button", { name: "01-Outlet Uji 01", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Catat tiba", exact: true });
  await expect(popup.getByText("Dokumen Dalam perjalanan · 2", { exact: true })).toBeVisible();
  await popup.getByRole("button", { name: "Centang semua", exact: true }).click();
  await expect(popup.getByText("2 dari 2 dicentang", { exact: true })).toBeVisible();
  await popup.getByRole("button", { name: "Hapus centang", exact: true }).click();
  await expect(popup.getByText("0 dari 2 dicentang", { exact: true })).toBeVisible();

  await popup.getByLabel("Foto tiba", { exact: true }).setInputFiles(fotoUji);
  await popup.getByRole("group", { name: "PO-UJI-0001", exact: true }).getByRole("checkbox").check();
  const tombolCatat = popup.getByRole("button", { name: "Catat tiba", exact: true });
  await expect(tombolCatat).toBeDisabled();

  await popup.getByRole("combobox", { name: "Alasan belum diserahkan PO-UJI-0002", exact: true }).click();
  await page.getByRole("option", { name: "Tertinggal di kendaraan", exact: true }).click();
  await expect(tombolCatat).toBeEnabled();
  await tombolCatat.click();

  await expect(popup).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "CheckPoint tersimpan · 1 dokumen Diserahkan." })).toBeVisible();
  expect(kiriman).toMatchObject({
    outlet_id: "01",
    offline: false,
    dokumen: [
      { id: "dok-1", diserahkan: true },
      { id: "dok-2", diserahkan: false, alasan: "Tertinggal di kendaraan" },
    ],
  });
});

test("P139 · penolakan parsial dokumen tampil di peringatan tanpa membatalkan Checkpoint", async ({ page, baseURL }) => {
  await page.clock.setFixedTime(new Date(sekarang));
  await siapkanSesi(page, baseURL!, "logistik", "11111111-1111-4111-8111-111111111112", (namaRpc) => {
    if (namaRpc === "hrd_checkpoint_hari") {
      return {
        sekarang,
        tanggal,
        boleh_catat: true,
        jadwal_berikutnya: null,
        alasan_jadwal: null,
        rute: { outlet: ["01"], tiba: ["09:30"] },
        lokasi: [lokasiUji[0]],
        catatan: [],
        dokumen_jalan: [dokumenJalan[0]],
      };
    }
    if (namaRpc === "hrd_catat_checkpoint") {
      return {
        id: "cp-parsial",
        status: "Dalam waktu",
        dokumen_ditolak: [{ id: "dok-1", nomor: "PO-UJI-0001", alasan: "Status dokumen sudah berubah." }],
      };
    }
    return [];
  });

  await page.goto(checkpoint);
  await page.getByRole("list", { name: "Rute hari ini", exact: true })
    .getByRole("button", { name: "01-Outlet Uji 01", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Catat tiba", exact: true });
  await popup.getByLabel("Foto tiba", { exact: true }).setInputFiles(fotoUji);
  await popup.getByRole("group", { name: "PO-UJI-0001", exact: true }).getByRole("checkbox").check();
  await popup.getByRole("button", { name: "Catat tiba", exact: true }).click();

  await expect(popup).toBeHidden();
  const peringatan = page.getByRole("alert").filter({ hasText: "CheckPoint tersimpan, tetapi sebagian dokumen belum diperbarui:" });
  await expect(peringatan).toBeVisible();
  await expect(peringatan).toContainText("PO-UJI-0001");
});

test("P139 · serah manual lewat popup rincian, filter Jenis & Ambil di, dan warna status popup", async ({ page, baseURL }) => {
  let kirimanSerah: Record<string, unknown> | undefined;
  const daftarTugas = [
    {
      id: "tugas-serah",
      po_id: "tugas-serah",
      nomor: "PO-UJI-SERAH",
      jenis: "Supplier",
      tanggal,
      supplier: "Pemasok Alpha",
      barang: [{ nama: "Tepung Uji", jumlah: 3, satuan: "kg" }],
      tujuan: "00",
      antar_ke: "CK",
      status: "Dalam perjalanan",
      status_sistem: "Dalam perjalanan",
      boleh_lapor: false,
      boleh_serah: true,
      versi_alur: 2,
      riwayat: [],
    },
    {
      id: "tugas-gagal",
      po_id: "tugas-gagal",
      nomor: "PO-UJI-GAGAL",
      jenis: "Supplier",
      tanggal,
      supplier: "Pemasok Beta",
      barang: [{ nama: "Gula Uji", jumlah: 2, satuan: "kg" }],
      tujuan: "01",
      antar_ke: "Outlet 01",
      status: "Menunggu konfirmasi",
      status_sistem: "Menunggu konfirmasi",
      hasil: "Tidak bisa diambil",
      dilaporkan_oleh: "akun-lain",
      dilaporkan_pada: "2026-12-22T01:00:00Z",
      nama_lapor: "Tim Logistik",
      peran_lapor: "logistik",
      alasan: "Supplier tutup",
      boleh_lapor: false,
      boleh_serah: false,
      versi_alur: 2,
      riwayat: [],
    },
  ];
  await siapkanSesi(page, baseURL!, "logistik", "22222222-2222-4222-8222-222222222222", (namaRpc, payload) => {
    if (namaRpc === "hrd_daftar_ambil") {
      return {
        hari_ini: tanggal,
        akun_id: "22222222-2222-4222-8222-222222222222",
        koreksi: false,
        lapor: true,
        konfirmasi: false,
        daftar: daftarTugas,
      };
    }
    if (namaRpc === "hrd_serah_ambil") {
      kirimanSerah = payload;
      return "Diserahkan";
    }
    return [];
  }, null);

  await page.goto(pengantaran);
  await expect(page.getByRole("button", { name: "Filter Jenis", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Filter Ambil di", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Filter Status", exact: true }).click();
  const opsiPerjalanan = page.getByRole("option", { name: /Dalam perjalanan/ });
  const opsiMenunggu = page.getByRole("option", { name: /Menunggu konfirmasi/ });
  await expect(opsiPerjalanan.locator("span").filter({ hasText: "Dalam perjalanan" }).first()).toHaveClass(/bg-blue-100/);
  await expect(opsiMenunggu.locator("span").filter({ hasText: "Menunggu konfirmasi" }).first()).toHaveClass(/bg-warning/);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Filter Ambil di", exact: true }).click();
  await page.getByRole("option", { name: /Pemasok Alpha/ }).click();
  await page.keyboard.press("Escape");
  const tabel = page.getByRole("table", { name: "Tugas pengantaran terbuka", exact: true });
  await expect(tabel.locator("tbody tr")).toHaveCount(1);

  await page.getByRole("button", { name: "Aksi PO-UJI-SERAH", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Sudah diambil", exact: true })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Tidak bisa diambil", exact: true })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Sudah diserahkan", exact: true })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();

  const rincian = page.getByRole("dialog", { name: "Rincian · PO-UJI-SERAH", exact: true });
  await rincian.getByRole("button", { name: "Sudah diserahkan", exact: true }).click();
  const serah = page.getByRole("dialog", { name: "Sudah diserahkan · PO-UJI-SERAH", exact: true });
  await serah.getByLabel("Keterangan", { exact: true }).fill("Diterima petugas CK");
  await serah.getByLabel("Foto serah", { exact: true }).setInputFiles(fotoUji);
  await serah.getByRole("button", { name: "Simpan", exact: true }).click();

  await expect(serah.getByText(/Lokasi tidak terbaca\./)).toBeVisible();
  await serah.getByLabel("Alasan lokasi (wajib)", { exact: true }).fill("GPS dalam gudang");
  await serah.getByRole("button", { name: "Simpan", exact: true }).click();

  await expect(serah).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "PO-UJI-SERAH sudah Diserahkan." })).toBeVisible();
  expect(kirimanSerah).toMatchObject({
    id: "tugas-serah",
    dari_po: true,
    keterangan: "Diterima petugas CK",
    lintang: null,
    bujur: null,
    alasan_lokasi: "GPS dalam gudang",
  });
  expect(kirimanSerah?.foto_id).toBeTruthy();
});

test("P139 · konfirmasi laporan Tidak bisa diambil menolak pelapor sendiri (2B) dan menerima akun lain", async ({ browser }, info) => {
  const tugasGagal = {
    id: "tugas-2b",
    po_id: "tugas-2b",
    nomor: "PO-UJI-2B",
    jenis: "Supplier",
    tanggal,
    supplier: "Pemasok Uji",
    barang: [{ nama: "Minyak Uji", jumlah: 4, satuan: "liter" }],
    tujuan: "00",
    antar_ke: "CK",
    status: "Menunggu konfirmasi",
    status_sistem: "Menunggu konfirmasi",
    mode: "otomatis",
    hasil: "Tidak bisa diambil",
    dilaporkan_oleh: "akun-pelapor",
    dilaporkan_pada: "2026-12-22T01:05:00Z",
    nama_lapor: "Purchasing Satu",
    peran_lapor: "purchasing",
    alasan: "Toko tutup sementara",
    boleh_lapor: false,
    boleh_serah: false,
    versi_alur: 2,
    riwayat: [],
  };

  const halamanPelapor = await browser.newPage({ ...info.project.use });
  const halamanLain = await browser.newPage({ ...info.project.use });
  try {
    await siapkanSesi(halamanPelapor, info.project.use.baseURL!, "purchasing", "akun-pelapor", (namaRpc) => {
      if (namaRpc === "hrd_daftar_ambil") {
        return { hari_ini: tanggal, akun_id: "akun-pelapor", koreksi: false, lapor: true, konfirmasi: true, daftar: [tugasGagal] };
      }
      return [];
    });
    await halamanPelapor.goto(pengantaran);
    await halamanPelapor.getByRole("button", { name: "Aksi PO-UJI-2B", exact: true }).click();
    await halamanPelapor.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    const rincianSendiri = halamanPelapor.getByRole("dialog", { name: "Rincian · PO-UJI-2B", exact: true });
    await expect(rincianSendiri.getByRole("button", { name: "Konfirmasi (laporanmu sendiri)", exact: true })).toBeDisabled();

    let kirimanKonfirmasi: Record<string, unknown> | undefined;
    await siapkanSesi(halamanLain, info.project.use.baseURL!, "purchasing", "akun-lain", (namaRpc, payload) => {
      if (namaRpc === "hrd_daftar_ambil") {
        return { hari_ini: tanggal, akun_id: "akun-lain", koreksi: false, lapor: true, konfirmasi: true, daftar: [tugasGagal] };
      }
      if (namaRpc === "hrd_konfirmasi_ambil") {
        kirimanKonfirmasi = payload;
        return "Tertunda";
      }
      return [];
    });
    await halamanLain.goto(pengantaran);
    await halamanLain.getByRole("button", { name: "Aksi PO-UJI-2B", exact: true }).click();
    await halamanLain.getByRole("menuitem", { name: "Lihat rincian", exact: true }).click();
    const rincianLain = halamanLain.getByRole("dialog", { name: "Rincian · PO-UJI-2B", exact: true });
    await rincianLain.getByRole("button", { name: "Konfirmasi Tidak bisa diambil", exact: true }).click();
    const konfirmasi = halamanLain.getByRole("dialog", { name: "Konfirmasi Tidak bisa diambil · PO-UJI-2B", exact: true });
    await konfirmasi.getByRole("button", { name: "Tolak", exact: true }).click();

    await expect(konfirmasi).toBeHidden();
    await expect(halamanLain.getByRole("status").filter({ hasText: "Laporan PO-UJI-2B ditolak." })).toBeVisible();
    expect(kirimanKonfirmasi).toMatchObject({
      id: "tugas-2b",
      dari_po: true,
      keputusan: "Tolak",
      dilaporkan_pada: "2026-12-22T01:05:00Z",
    });
  } finally {
    await Promise.all([halamanPelapor.context().close(), halamanLain.context().close()]);
  }
});

test("P139 · offline menyimpan centang dokumen di antrean lalu mengirim ulang saat online", async ({ page, baseURL }) => {
  await page.clock.setFixedTime(new Date(sekarang));
  let kirimanUlang: Record<string, unknown> | undefined;
  const akunId = "33333333-3333-4333-8333-333333333333";
  await siapkanSesi(page, baseURL!, "logistik", akunId, (namaRpc, payload) => {
    if (namaRpc === "hrd_checkpoint_hari") {
      return {
        sekarang,
        tanggal,
        boleh_catat: true,
        jadwal_berikutnya: null,
        alasan_jadwal: null,
        rute: { outlet: ["01"], tiba: ["09:30"] },
        lokasi: [lokasiUji[0]],
        catatan: [],
        dokumen_jalan: [dokumenJalan[0]],
      };
    }
    if (namaRpc === "hrd_catat_checkpoint") {
      kirimanUlang = payload;
      return { id: "cp-offline", status: "Dalam waktu", dokumen_ditolak: [] };
    }
    return [];
  });

  await page.goto(checkpoint);
  await page.evaluate(() => {
    sessionStorage.setItem("p139-offline", "ya");
    window.dispatchEvent(new Event("offline"));
  });
  await page.getByRole("list", { name: "Rute hari ini", exact: true })
    .getByRole("button", { name: "01-Outlet Uji 01", exact: true }).click();
  const popup = page.getByRole("dialog", { name: "Catat tiba", exact: true });
  await expect(popup.getByText("Offline · catatan dan centang masuk antrean perangkat, lalu terkirim bersama.", { exact: true })).toBeVisible();
  await popup.getByLabel("Foto tiba", { exact: true }).setInputFiles(fotoUji);
  await popup.getByRole("group", { name: "PO-UJI-0001", exact: true }).getByRole("checkbox").check();
  await popup.getByRole("button", { name: "Simpan di perangkat", exact: true }).click();

  await expect(popup).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "CheckPoint tersimpan di antrean perangkat." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Antrean offline · 1", exact: true })).toBeVisible();
  await expect(page.getByText(/1 dokumen/)).toBeVisible();

  const isiAntrean = await page.evaluate(() => new Promise<{ dokumen?: { id: string; diserahkan: boolean }[] }[]>((resolve, reject) => {
    const buka = indexedDB.open("ssn-antrean-checkpoint", 1);
    buka.onerror = () => reject(buka.error);
    buka.onsuccess = () => {
      const baca = buka.result.transaction("checkpoint", "readonly").objectStore("checkpoint").getAll();
      baca.onerror = () => reject(baca.error);
      baca.onsuccess = () => {
        buka.result.close();
        resolve(baca.result);
      };
    };
  }));
  expect(isiAntrean).toHaveLength(1);
  expect(isiAntrean[0].dokumen).toEqual([{ id: "dok-1", diserahkan: true }]);

  await page.evaluate(() => {
    sessionStorage.removeItem("p139-offline");
    window.dispatchEvent(new Event("online"));
  });
  await expect.poll(() => kirimanUlang).toMatchObject({
    outlet_id: "01",
    offline: true,
    dokumen: [{ id: "dok-1", diserahkan: true }],
  });
  await expect(page.getByRole("status").filter({ hasText: "1 CheckPoint terkirim." })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Antrean offline/ })).toHaveCount(0);
});
