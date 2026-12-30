import { mkdir } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

type MockOutlet = {
  kode: string;
  nama: string;
  aktif: boolean;
  status: "Buka" | "Tutup" | "Belum lengkap";
  telepon: string;
  whatsapp: string;
  email: string;
  provinsi: string;
  kota: string;
  alamat: string;
  lintang: number | null;
  bujur: number | null;
  radius_meter: number;
  lokasi_terisi: boolean;
  jam_terisi: boolean;
  wallet_terisi: boolean;
  karyawan_aktif: number;
  dipakai: boolean;
  riwayat: {
    id: number;
    waktu: string;
    pelaku: string | null;
    pelaku_peran: "owner" | "manager" | null;
    aksi: "tambah" | "ubah" | "hapus";
    sebelum: Record<string, unknown> | null;
    sesudah: Record<string, unknown> | null;
  }[];
};

function buatOutletAwal(): MockOutlet[] {
  return [
    {
      kode: "01",
      nama: "Loceret",
      aktif: true,
      status: "Buka",
      telepon: "0800-0000-0001",
      whatsapp: "0800-0000-1001",
      email: "outlet01@contoh.test",
      provinsi: "Jawa Timur",
      kota: "Nganjuk",
      alamat: "Jl. Contoh No. 1",
      lintang: -7.6494831,
      bujur: 111.898932,
      radius_meter: 100,
      lokasi_terisi: true,
      jam_terisi: true,
      wallet_terisi: true,
      karyawan_aktif: 3,
      dipakai: true,
      riwayat: [
        {
          id: 1,
          waktu: "2026-12-01T02:00:00.000Z",
          pelaku: null,
          pelaku_peran: "owner",
          aksi: "tambah",
          sebelum: null,
          sesudah: { kode: "01", nama: "Loceret", status: "Buka", radius_meter: 100, jam_terisi: true, wallet_terisi: true },
        },
      ],
    },
    {
      kode: "02",
      nama: "Warujayeng",
      aktif: true,
      status: "Buka",
      telepon: "0800-0000-0002",
      whatsapp: "0800-0000-1002",
      email: "outlet02@contoh.test",
      provinsi: "Jawa Timur",
      kota: "Nganjuk",
      alamat: "Jl. Contoh No. 2",
      lintang: -7.6174056,
      bujur: 112.0205937,
      radius_meter: 100,
      lokasi_terisi: true,
      jam_terisi: true,
      wallet_terisi: true,
      karyawan_aktif: 2,
      dipakai: true,
      riwayat: [],
    },
    {
      kode: "03",
      nama: "Kaliombo",
      aktif: true,
      status: "Belum lengkap",
      telepon: "0800-0000-0003",
      whatsapp: "0800-0000-1003",
      email: "outlet03@contoh.test",
      provinsi: "Jawa Timur",
      kota: "Kediri",
      alamat: "Jl. Contoh No. 3",
      lintang: -7.8322731,
      bujur: 112.0164797,
      radius_meter: 100,
      lokasi_terisi: true,
      jam_terisi: true,
      wallet_terisi: false,
      karyawan_aktif: 0,
      dipakai: true,
      riwayat: [],
    },
  ];
}

async function mockSesiDanRpc(
  page: Page,
  peran: "owner" | "manager" | "purchasing" | "finance" | "hrd" | "crew",
  tema: "light" | "dark" = "light",
) {
  const data = buatOutletAwal();
  let seq = 10;
  const teamOutlet = peran === "crew";

  await page.addInitScript((t) => {
    localStorage.setItem("ssn-theme", t);
    if (!sessionStorage.getItem("__p146_init")) {
      sessionStorage.setItem("__p146_init", "1");
      localStorage.removeItem("ssn-outlet-aktif");
    }
  }, tema);

  await page.route("**/rpc/peran_saya", (route) => route.fulfill({ json: peran }));
  await page.route("**/rpc/hrd_team_outlet", (route) => route.fulfill({ json: teamOutlet }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (route) => route.fulfill({ json: false }));
  await page.route("**/rpc/hrd_pengumuman_jumlah", (route) => route.fulfill({ json: 0 }));
  await page.route("**/rpc/hrd_pengumuman", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_data_diri", (route) =>
    route.fulfill({ json: { id: "P146-UJI", nama_lengkap: "Pengguna Contoh", outlet_id: "02", outlet: "Warujayeng" } }),
  );
  await page.route("**/rpc/hrd_onboarding_saya", (route) => route.fulfill({ json: null }));
  await page.route("**/rpc/hrd_tim_hari_ini", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_m2_daftar", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_absen_hari", (route) =>
    route.fulfill({
      json: {
        sekarang: "2026-12-25T03:00:00Z",
        tanggal: "2026-12-25",
        id: "P146-UJI",
        nama: "Pengguna Contoh",
        outlet: "Warujayeng",
        outlet_id: "02",
        jam_kerja: null,
        titik: null,
        libur: false,
        masuk: null,
        pulang: null,
        pengumuman: 0,
        tahan_pulang: null,
        teman: [],
      },
    }),
  );

  await page.route("**/rpc/outlet_pilihan", (route) => {
    if (peran === "hrd") {
      return route.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    if (peran === "crew") {
      const o = data.find((x) => x.kode === "02")!;
      return route.fulfill({
        json: {
          mode: "terkunci",
          outlet_id: "02",
          pilihan: [{ id: o.kode, nama: o.nama, aktif: o.aktif, status: o.status }],
        },
      });
    }
    return route.fulfill({
      json: {
        mode: "semua",
        outlet_id: null,
        pilihan: data.map((o) => ({ id: o.kode, nama: o.nama, aktif: o.aktif, status: o.status })),
      },
    });
  });

  await page.route("**/rpc/outlet_rekap_stok", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/outlet_daftar_bahan", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/outlet_daftar", (route) => {
    if (peran !== "owner" && peran !== "manager") {
      return route.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    return route.fulfill({ json: data });
  });

  await page.route("**/rpc/outlet_simpan", async (route) => {
    if (peran !== "owner" && peran !== "manager") {
      return route.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    const body = route.request().postDataJSON() as { data: Record<string, unknown> };
    const d = body.data;
    const idLama = typeof d.id_lama === "string" ? d.id_lama : "";
    const kode = String(d.kode ?? "").trim();
    const nama = String(d.nama ?? "").trim();
    const titik = d.titik as { lintang: number; bujur: number } | undefined;
    const radius = typeof d.radius_meter === "number" ? d.radius_meter : 100;

    if (!idLama) {
      const baru: MockOutlet = {
        kode,
        nama,
        aktif: false,
        status: "Belum lengkap",
        telepon: String(d.telepon ?? ""),
        whatsapp: String(d.whatsapp ?? ""),
        email: String(d.email ?? ""),
        provinsi: String(d.provinsi ?? ""),
        kota: String(d.kota ?? ""),
        alamat: String(d.alamat ?? ""),
        lintang: titik?.lintang ?? null,
        bujur: titik?.bujur ?? null,
        radius_meter: radius,
        lokasi_terisi: !!titik,
        jam_terisi: false,
        wallet_terisi: false,
        karyawan_aktif: 0,
        dipakai: false,
        riwayat: [
          {
            id: ++seq,
            waktu: new Date().toISOString(),
            pelaku: null,
            pelaku_peran: peran,
            aksi: "tambah",
            sebelum: null,
            sesudah: { kode, nama, status: "Belum lengkap", radius_meter: radius, jam_terisi: false, wallet_terisi: false },
          },
        ],
      };
      data.push(baru);
      return route.fulfill({ json: baru });
    }

    const lama = data.find((o) => o.kode === idLama);
    if (!lama) return route.fulfill({ status: 400, json: { code: "P0001", message: "Outlet tidak ditemukan." } });
    const lengkap = lama.lokasi_terisi && lama.jam_terisi && lama.wallet_terisi;
    if (d.status === "Tutup" && !lama.aktif && !lengkap) {
      return route.fulfill({
        status: 400,
        json: { code: "P0001", message: "Outlet yang belum lengkap dan belum pernah Buka tidak bisa ditutup." },
      });
    }
    const sebelum = { ...lama, riwayat: undefined };
    lama.kode = kode;
    lama.nama = nama;
    if (d.status === "Tutup") lama.aktif = false;
    if (d.status === "Buka" && lama.lokasi_terisi && lama.jam_terisi && lama.wallet_terisi) lama.aktif = true;
    lama.telepon = String(d.telepon ?? lama.telepon);
    lama.whatsapp = String(d.whatsapp ?? lama.whatsapp);
    lama.email = String(d.email ?? lama.email);
    lama.provinsi = String(d.provinsi ?? lama.provinsi);
    lama.kota = String(d.kota ?? lama.kota);
    lama.alamat = String(d.alamat ?? lama.alamat);
    if (titik) {
      lama.lintang = titik.lintang;
      lama.bujur = titik.bujur;
      lama.lokasi_terisi = true;
    }
    lama.radius_meter = radius;
    lama.status = lama.lokasi_terisi && lama.jam_terisi && lama.wallet_terisi ? (lama.aktif ? "Buka" : "Tutup") : "Belum lengkap";
    lama.riwayat.unshift({
      id: ++seq,
      waktu: new Date().toISOString(),
      pelaku: null,
      pelaku_peran: peran,
      aksi: "ubah",
      sebelum,
      sesudah: { ...lama, riwayat: undefined },
    });
    return route.fulfill({ json: lama });
  });

  await page.route("**/rpc/outlet_hapus", (route) => {
    if (peran !== "owner" && peran !== "manager") {
      return route.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    const body = route.request().postDataJSON() as { data: { kode: string } };
    const idx = data.findIndex((o) => o.kode === body.data.kode);
    if (idx === -1) return route.fulfill({ status: 400, json: { code: "P0001", message: "Outlet tidak ditemukan." } });
    if (data[idx]!.dipakai) {
      return route.fulfill({
        status: 400,
        json: { code: "P0001", message: "Outlet sudah dipakai sehingga tidak bisa dihapus. Ubah status menjadi Tutup." },
      });
    }
    data.splice(idx, 1);
    return route.fulfill({ status: 204, body: "" });
  });

  return { data };
}

async function cekLebarDanAksesibilitas(page: Page) {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => ({ id: v.id, nodes: v.nodes.length }))).toEqual([]);
}

async function simpanBukti(page: Page, nama: string) {
  const dir = process.env.P146_BUKTI;
  if (!dir) return;
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: `${dir}/${nama}-${page.viewportSize()!.width}.png`, animations: "disabled" });
}

test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });

test("P146 · Manager mengelola Daftar Outlet dan pilihan outlet navbar bertahan", async ({ page }) => {
  await mockSesiDanRpc(page, "manager", "light");

  await page.goto("/outlet/inventori-stok/");
  const pilihOutlet = page.getByRole("button", { name: /^Pilih outlet(?::|$)/ });
  await expect(pilihOutlet).toContainText("Semua Outlet");
  await pilihOutlet.click();
  await page.getByRole("option", { name: "02 Warujayeng", exact: true }).click();
  await expect(pilihOutlet).toContainText("02 Warujayeng");

  // Bertahan saat pindah menu dalam workspace Outlet.
  await page.goto("/outlet/bahan-baku/");
  await expect(pilihOutlet).toContainText("02 Warujayeng");
  await simpanBukti(page, "navbar-manager-terang");

  await page.goto("/outlet/panduan/");
  await expect(page.getByRole("navigation", { name: "Jejak halaman" })).toContainText("Panduan");
  await expect(pilihOutlet).toHaveCount(0);

  // Daftar Outlet menyembunyikan pilihan outlet di navbar.
  await page.goto("/outlet/daftar-outlet/");
  await expect(page.getByRole("heading", { name: "Daftar Outlet", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pilih outlet(?::|$)/ })
    .or(page.getByRole("combobox", { name: "Pilih outlet", exact: true }))).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Daftar Outlet" })).toContainText("Loceret");
  await expect(page.getByRole("table", { name: "Daftar Outlet" })).not.toContainText("Central Kitchen");
  await expect(page.getByRole("table", { name: "Daftar Outlet" })).not.toContainText("Head Office");
  await cekLebarDanAksesibilitas(page);
  await simpanBukti(page, "daftar-outlet-terang");

  // Kode 'semua' ditolak di form.
  await page.getByRole("button", { name: "Buat outlet", exact: true }).click();
  await page.getByLabel("Kode", { exact: true }).fill("semua");
  await page.getByLabel("Nama outlet", { exact: true }).fill("Outlet Terlarang");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: 'Kode "semua" tidak bisa dipakai.' })).toBeVisible();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("button", { name: "Buang", exact: true }).click();

  // Tambah outlet 06 -> Belum lengkap.
  await page.getByRole("button", { name: "Buat outlet", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Buat Outlet", exact: true })).toBeVisible();
  const statusBaru = page.getByRole("combobox", { name: "Status", exact: true });
  await expect(statusBaru).toBeVisible();
  await statusBaru.click();
  await expect(page.getByRole("option", { name: "Buka", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByLabel("Kode", { exact: true }).fill("06");
  await page.getByLabel("Nama outlet", { exact: true }).fill("Outlet Contoh Enam");
  await page.getByLabel("Kota", { exact: true }).fill("Kota Contoh");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Outlet Outlet Contoh Enam berhasil dibuat.", { exact: true })).toBeVisible();
  const baris06 = page.getByRole("row").filter({ hasText: "Outlet Contoh Enam" });
  await expect(baris06).toContainText("Belum lengkap");

  // Ubah outlet 06: tautan pendek ditolak, tautan panjang terbaca.
  await page.getByRole("button", { name: "Ubah Outlet Contoh Enam", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ubah Outlet", exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Status", exact: true }).click();
  await expect(page.getByRole("option", { name: "Buka", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");
  await page.getByLabel("Tautan Google Maps", { exact: true }).fill("https://maps.app.goo.gl/pendek");
  await page.getByRole("button", { name: "Baca titik", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Titik tidak terbaca" })).toBeVisible();
  await page.getByLabel("Tautan Google Maps", { exact: true }).fill("https://www.google.com/maps/@-7.61,112.02,17z");
  await page.getByRole("button", { name: "Baca titik", exact: true }).click();
  await page.getByLabel("Titik sudah benar", { exact: true }).check();
  await simpanBukti(page, "form-outlet-terang");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Titik atau radius lokasi juga berlaku untuk absen dan CheckPoint");
  await page.getByRole("button", { name: "Ya, simpan", exact: true }).click();
  await expect(baris06).toContainText("100 m");
  await expect(baris06).toContainText("Belum lengkap");

  // Outlet aktif belum lengkap: dialog Tutup menyebut kekurangan dan tidak bisa dibuka lagi.
  await page.getByRole("button", { name: "Ubah Kaliombo", exact: true }).click();
  await page.getByRole("combobox", { name: "Status", exact: true }).click();
  await page.getByRole("option", { name: "Tutup", exact: true }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  const dialogTutupKurang = page.getByRole("alertdialog");
  await expect(dialogTutupKurang).toContainText("0 karyawan aktif terdampak");
  await expect(dialogTutupKurang).toContainText("Nonaktif sementara");
  await expect(dialogTutupKurang).toContainText("Transfer karyawan");
  await expect(dialogTutupKurang).toContainText("belum lengkap (akun wallet)");
  await expect(dialogTutupKurang).toContainText("tidak bisa dibuka lagi");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("button", { name: "Buang", exact: true }).click();

  // Outlet lengkap (Loceret): jalur Tutup lalu Buka.
  const baris01 = page.getByRole("row").filter({ hasText: "Loceret" });
  await page.getByRole("button", { name: "Ubah Loceret", exact: true }).click();
  await page.getByRole("combobox", { name: "Status", exact: true }).click();
  await page.getByRole("option", { name: "Tutup", exact: true }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  const dialogTutup01 = page.getByRole("alertdialog");
  await expect(dialogTutup01).toContainText("Tutup outlet Loceret?");
  await expect(dialogTutup01).toContainText("3 karyawan aktif terdampak");
  await expect(dialogTutup01).toContainText("Nonaktif sementara");
  await expect(dialogTutup01).toContainText("tidak bisa absen");
  await expect(dialogTutup01).toContainText("jadwal dan CheckPoint ikut berhenti");
  await expect(dialogTutup01).toContainText("Transfer karyawan");
  await page.getByRole("button", { name: "Ya, tutup", exact: true }).click();
  await expect(baris01).toContainText("Tutup");
  await page.getByRole("button", { name: "Ubah Loceret", exact: true }).click();
  await page.getByRole("combobox", { name: "Status", exact: true }).click();
  await page.getByRole("option", { name: "Buka", exact: true }).click();
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(baris01).toContainText("Buka");

  // Outlet terpakai: kode terkunci, ubah radius menampilkan peringatan, hapus tertolak.
  await page.getByRole("button", { name: "Ubah Loceret", exact: true }).click();
  await expect(page.getByLabel("Kode", { exact: true })).toBeDisabled();
  await page.getByLabel("Radius (meter)", { exact: true }).fill("150");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Perubahan titik atau radius juga berlaku untuk absen dan CheckPoint");
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  if (page.viewportSize()!.width < 640) {
    await page.getByRole("button", { name: "Lainnya", exact: true }).click();
    await page.getByRole("menuitem", { name: "Hapus", exact: true }).click();
  } else {
    await page.getByRole("button", { name: "Hapus", exact: true }).click();
  }
  await expect(page.getByRole("alertdialog")).toContainText("Outlet tidak bisa dihapus");
  await page.getByRole("alertdialog").locator("[data-slot=alert-dialog-cancel]").click();
  await page.getByRole("button", { name: "Batal", exact: true }).click();
  await page.getByRole("button", { name: "Buang", exact: true }).click();

  // Hapus outlet 06 yang belum dipakai.
  await page.getByRole("button", { name: "Hapus Outlet Contoh Enam", exact: true }).click();
  await page.getByRole("button", { name: "Ya, hapus", exact: true }).click();
  await expect(page.getByText("Outlet Contoh Enam dihapus.", { exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Daftar Outlet" })).not.toContainText("Outlet Contoh Enam");
});

test("P146 · Crew terkunci di outlet 02 dan tidak bisa membuka Daftar Outlet", async ({ page }) => {
  await mockSesiDanRpc(page, "crew", "light");
  await page.goto("/outlet/inventori-stok/");
  const terkunci = page.getByRole("combobox", { name: "Outlet 02 Warujayeng, tidak bisa diganti", exact: true });
  await expect(terkunci).toBeDisabled();
  await expect(terkunci).toContainText("02 Warujayeng");
  await simpanBukti(page, "navbar-crew-terkunci");

  await page.goto("/outlet/daftar-outlet/");
  await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
});

test("P146 · Status karyawan tampil Nonaktif sementara saat outlet ditutup", async ({ page }) => {
  await mockSesiDanRpc(page, "owner", "light");
  const outletList = [
    { id: "01", nama: "Loceret" },
    { id: "03", nama: "Kaliombo" },
  ];
  const karyawanTutup = {
    id: "K-TUTUP",
    nama_lengkap: "Budi Tutup",
    outlet_id: "01",
    outlet: "Loceret",
    outlet_ditutup: true,
    jabatan: "Staff",
    peran: "crew",
    akun: "Aktif",
    tampil_di_web: true,
    wajib_absen: true,
    tanggal_keluar: null,
    onboarding_jumlah: 7,
    onboarding_total: 7,
    onboarding_selesai: true,
  };
  const karyawanBelum = {
    id: "K-BELUM",
    nama_lengkap: "Sari Belum",
    outlet_id: "03",
    outlet: "Kaliombo",
    outlet_ditutup: false,
    jabatan: "Staff",
    peran: "crew",
    akun: "Aktif",
    tampil_di_web: true,
    wajib_absen: true,
    tanggal_keluar: null,
    onboarding_jumlah: 7,
    onboarding_total: 7,
    onboarding_selesai: true,
  };
  await page.route("**/rpc/hrd_outlet", (route) => route.fulfill({ json: outletList }));
  await page.route("**/rpc/hrd_daftar_karyawan", (route) =>
    route.fulfill({ json: { karyawan: [karyawanTutup, karyawanBelum], pengajuan: [], pengelola: [], sudah_impor: true } }),
  );
  await page.route("**/rpc/hrd_terakhir_masuk", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_ringkasan_onboarding", (route) =>
    route.fulfill({ json: { kelompok_tanpa_sop: [], berjalan: [] } }),
  );
  await page.route("**/rpc/hrd_perlu_pengganti", (route) => route.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_detail_karyawan", (route) =>
    route.fulfill({ json: { ...karyawanTutup, riwayat: [] } }),
  );
  await page.route("**/rpc/hrd_detail_onboarding", (route) => route.fulfill({ json: null }));

  await page.goto("/head-office/data-karyawan/");
  await expect(page.getByRole("row").filter({ hasText: "Budi Tutup" })).toContainText("Nonaktif");
  await expect(page.getByRole("row").filter({ hasText: "Sari Belum" })).toContainText("Aktif");

  await page.getByRole("button", { name: "Lihat detail Budi Tutup", exact: true }).click();
  await expect(page.getByText("Outlet sedang tutup. Status karyawan sementara Nonaktif", { exact: false })).toBeVisible();
  await expect(page.getByText("Karyawan sudah resign", { exact: false })).toHaveCount(0);
});

test("P146 · Purchasing ditolak Daftar Outlet tetapi mendapat pilihan semua outlet", async ({ page }) => {
  await mockSesiDanRpc(page, "purchasing", "dark");
  await page.goto("/outlet/bahan-baku/");
  await expect(page.getByRole("button", { name: /^Pilih outlet(?::|$)/ })).toContainText("Semua Outlet");
  await simpanBukti(page, "navbar-purchasing-gelap");

  await page.goto("/outlet/daftar-outlet/");
  await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
});

test("P146 · HRD tidak mendapat pilihan outlet maupun Daftar Outlet", async ({ page }) => {
  await mockSesiDanRpc(page, "hrd", "light");
  await page.goto("/outlet/");
  await expect(page.getByRole("combobox", { name: /outlet/i })
    .or(page.getByRole("button", { name: /^Pilih outlet(?::|$)/ }))).toHaveCount(0);
  await page.goto("/outlet/daftar-outlet/");
  await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
});
