import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

const folderQA = "docs/modul/outlet/qa-screenshot/p146-1b";

const outletsAwal = [
  { id: "01", nama: "Loceret", aktif: true, status: "Buka" },
  { id: "02", nama: "Warujayeng", aktif: true, status: "Buka" },
  { id: "03", nama: "Kaliombo", aktif: true, status: "Buka" },
];

type MockBahan = {
  id: string;
  sku: string;
  nama: string;
  status: "aktif" | "nonaktif";
  monitor: boolean;
  min_stok: number;
  frekuensi_opname: Record<string, unknown> | null;
  sumber: "Supplier luar" | "CK";
  tautan_ck_jenis: "bahan" | "produk" | null;
  tautan_ck_item_id: string | null;
  tautan_ck: { jenis_item: "bahan" | "produk"; item_id: string; sku: string | null; nama: string | null; nama_varian: string | null; satuan: string | null; harga_jual: number | null } | null;
  satuan: { id?: string; urutan?: number; satuan: string; konversi_ke_dasar: number; sku: string | null; harga_beli: number | null; status: "aktif" | "nonaktif" }[];
  outlet: { outlet_id: string; outlet_nama: string; berlaku: boolean; min_stok: number | null; harga_modal_awal: number | null; saldo: number; harga_modal: number | null; punya_faktur: boolean }[];
};

const ckAwal = [
  { jenis_item: "bahan", item_id: "ck-1", sku: "CK-01", nama: "Bumbu Rica Uji", nama_varian: "Bumbu Rica Uji", satuan: "kg", harga_jual: 42000, dipakai_oleh_id: null, dipakai_oleh_nama: null, dipakai_oleh_status: null },
  { jenis_item: "bahan", item_id: "ck-2", sku: "CK-02", nama: "Minyak Bawang Uji", nama_varian: "Minyak Bawang Uji", satuan: "liter", harga_jual: 38000, dipakai_oleh_id: "bhn-2", dipakai_oleh_nama: "Minyak Nonaktif Uji", dipakai_oleh_status: "nonaktif" },
];

function buatBahanAwal(): MockBahan[] {
  return [
    {
      id: "bhn-1",
      sku: "OB-001",
      nama: "Tepung Outlet Uji",
      status: "aktif",
      monitor: true,
      min_stok: 1250,
      frekuensi_opname: { setiap: 1, periode: "minggu", hari: ["Senin"], urutan: "pertama", tanggal: 1, bulanan: "hari" },
      sumber: "Supplier luar",
      tautan_ck_jenis: null,
      tautan_ck_item_id: null,
      tautan_ck: null,
      satuan: [
        { id: "s1", urutan: 1, satuan: "gram", konversi_ke_dasar: 1, sku: null, harga_beli: null, status: "aktif" },
        { id: "s2", urutan: 2, satuan: "kg", konversi_ke_dasar: 1000, sku: "OB-001-KG", harga_beli: 15000, status: "aktif" },
      ],
      outlet: [
        { outlet_id: "01", outlet_nama: "Loceret", berlaku: false, min_stok: null, harga_modal_awal: null, saldo: 0, harga_modal: null, punya_faktur: false },
        { outlet_id: "02", outlet_nama: "Warujayeng", berlaku: true, min_stok: 2500, harga_modal_awal: 15, saldo: 3, harga_modal: 15, punya_faktur: false },
        { outlet_id: "03", outlet_nama: "Kaliombo", berlaku: true, min_stok: null, harga_modal_awal: 16, saldo: 20, harga_modal: 16, punya_faktur: false },
      ],
    },
    {
      id: "bhn-2",
      sku: "OB-002",
      nama: "Minyak Nonaktif Uji",
      status: "nonaktif",
      monitor: false,
      min_stok: 0,
      frekuensi_opname: null,
      sumber: "CK",
      tautan_ck_jenis: "bahan",
      tautan_ck_item_id: "ck-2",
      tautan_ck: { jenis_item: "bahan", item_id: "ck-2", sku: "CK-02", nama: "Minyak Bawang Uji", nama_varian: "Minyak Bawang Uji", satuan: "liter", harga_jual: 38000 },
      satuan: [
        { id: "s3", urutan: 1, satuan: "liter", konversi_ke_dasar: 1, sku: null, harga_beli: null, status: "aktif" },
      ],
      outlet: [
        { outlet_id: "01", outlet_nama: "Loceret", berlaku: true, min_stok: null, harga_modal_awal: 38000, saldo: 0, harga_modal: 38000, punya_faktur: false },
        { outlet_id: "02", outlet_nama: "Warujayeng", berlaku: true, min_stok: null, harga_modal_awal: 38000, saldo: -2, harga_modal: 38000, punya_faktur: false },
        { outlet_id: "03", outlet_nama: "Kaliombo", berlaku: true, min_stok: null, harga_modal_awal: 38000, saldo: 0, harga_modal: 38000, punya_faktur: false },
      ],
    },
  ];
}

function buatRekap(daftarBahan: MockBahan[], outletFilter: string | null) {
  return daftarBahan
    .filter((b) => b.status === "aktif")
    .flatMap((b) =>
      b.outlet
        .filter((o) => o.berlaku && (!outletFilter || o.outlet_id === outletFilter))
        .map((o) => {
          const min = b.monitor ? (o.min_stok ?? b.min_stok) : null;
          const status_stok = o.saldo < 0 ? "Minus" : (b.monitor && o.saldo < (min ?? 0) ? "Di bawah Min" : "Normal");
          return {
            id: `${o.outlet_id}:${b.id}`,
            outlet_id: o.outlet_id,
            outlet_nama: o.outlet_nama,
            bahan_id: b.id,
            sku: b.sku,
            nama: b.nama,
            satuan_dasar: b.satuan[0]?.satuan ?? "pcs",
            sumber: b.sumber,
            monitor: b.monitor,
            min_stok: min,
            awal: o.saldo,
            faktur: 0,
            terima_mutasi: 0,
            masuk: 0,
            terbuang: 0,
            kirim_mutasi: 0,
            keluar: 0,
            selisih_hitung: 0,
            telat_input: 0,
            selisih_opname: 0,
            saldo_akhir: o.saldo,
            status_stok,
          };
        }),
    );
}

async function simpanBukti(page: Page, nama: string) {
  const lebar = page.viewportSize()?.width ?? 1280;
  await mkdir(folderQA, { recursive: true });
  await page.screenshot({ path: `${folderQA}/${nama}-${lebar}.png`, fullPage: true });
}

async function pasangMock(
  page: Page,
  peran: "owner" | "manager" | "purchasing" | "finance" | "crew",
  tema: "light" | "dark" = "light",
  outletAwal = "semua",
) {
  const bahan = buatBahanAwal();
  await page.addInitScript(({ pilihan, outlet }) => {
    localStorage.setItem("ssn-theme", pilihan);
    if (!sessionStorage.getItem("__p146_1b_init")) {
      sessionStorage.setItem("__p146_1b_init", "1");
      localStorage.setItem("ssn-outlet-aktif", outlet);
    }
  }, { pilihan: tema, outlet: outletAwal });

  await page.route("**/rpc/hrd_pengumuman", (r) => r.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_team_outlet", (r) => r.fulfill({ json: peran === "crew" }));
  await page.route("**/rpc/hrd_boleh_ajukan_kompensasi", (r) => r.fulfill({ json: peran === "crew" }));
  if (peran === "crew") {
    await page.route("**/rpc/peran_saya", (r) => r.fulfill({ json: "crew" }));
    await page.route("**/rpc/hrd_data_diri", (r) => r.fulfill({ json: { id: "crew-02", nama_lengkap: "Crew Uji Dua", outlet_id: "02", outlet: "Warujayeng" } }));
  }

  await page.route("**/rpc/outlet_pilihan", (r) => r.fulfill({
    json: peran === "crew"
      ? { mode: "terkunci", outlet_id: "02", pilihan: [outletsAwal[1]] }
      : { mode: "semua", outlet_id: null, pilihan: outletsAwal },
  }));
  await page.route("**/rpc/outlet_daftar_bahan", (r) => {
    if (peran === "crew") return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    return r.fulfill({ json: bahan });
  });
  await page.route("**/rpc/outlet_pilihan_ck", (r) => {
    if (peran === "crew") return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    return r.fulfill({
      json: ckAwal.map((c) => {
        const pemakai = bahan.find((b) => b.tautan_ck_item_id === c.item_id);
        return {
          ...c,
          dipakai_oleh_id: pemakai?.id ?? null,
          dipakai_oleh_nama: pemakai?.nama ?? null,
          dipakai_oleh_status: pemakai?.status ?? null,
        };
      }),
    });
  });
  await page.route("**/rpc/outlet_simpan_bahan", (r) => {
    if (peran === "finance" || peran === "crew") {
      return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    const payload = (r.request().postDataJSON() as { data: Record<string, unknown> }).data;
    const id = typeof payload.id === "string" ? payload.id : `bhn-${bahan.length + 1}`;
    const ckItem = payload.sumber === "CK"
      ? ckAwal.find((c) => c.item_id === payload.tautan_ck_item_id) ?? null
      : null;
    const baru: MockBahan = {
      id,
      sku: String(payload.sku),
      nama: String(payload.nama),
      status: (payload.status as "aktif" | "nonaktif") ?? "aktif",
      monitor: Boolean(payload.monitor),
      min_stok: Number(payload.min_stok ?? 0),
      frekuensi_opname: (payload.frekuensi_opname as Record<string, unknown> | null) ?? null,
      sumber: payload.sumber === "CK" ? "CK" : "Supplier luar",
      tautan_ck_jenis: ckItem ? "bahan" : null,
      tautan_ck_item_id: ckItem ? ckItem.item_id : null,
      tautan_ck: ckItem ? { jenis_item: "bahan", item_id: ckItem.item_id, sku: ckItem.sku, nama: ckItem.nama, nama_varian: ckItem.nama_varian, satuan: ckItem.satuan, harga_jual: ckItem.harga_jual } : null,
      satuan: (payload.satuan as MockBahan["satuan"]) ?? [],
      outlet: outletsAwal.map((o) => {
        const masuk = (payload.outlet as { outlet_id: string; berlaku: boolean; min_stok: number | null; harga_modal_awal: number | null }[])
          .find((x) => x.outlet_id === o.id);
        return {
          outlet_id: o.id,
          outlet_nama: o.nama,
          berlaku: masuk?.berlaku ?? false,
          min_stok: masuk?.min_stok ?? null,
          harga_modal_awal: masuk?.harga_modal_awal ?? null,
          saldo: 0,
          harga_modal: masuk?.harga_modal_awal ?? null,
          punya_faktur: false,
        };
      }),
    };
    const idx = bahan.findIndex((b) => b.id === id);
    if (idx >= 0) bahan[idx] = { ...baru, outlet: baru.outlet.map((o) => ({ ...o, saldo: bahan[idx].outlet.find((x) => x.outlet_id === o.outlet_id)?.saldo ?? 0 })) };
    else bahan.unshift(baru);
    return r.fulfill({ json: baru });
  });
  await page.route("**/rpc/outlet_hapus_bahan", (r) => {
    if (peran !== "owner" && peran !== "manager") {
      return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    const { id } = (r.request().postDataJSON() as { data: { id: string } }).data;
    const idx = bahan.findIndex((b) => b.id === id);
    if (idx >= 0) bahan.splice(idx, 1);
    return r.fulfill({ json: null });
  });
  await page.route("**/rpc/outlet_rekap_stok", (r) => {
    const req = (r.request().postDataJSON() as { data?: { outlet_id?: string | null } }).data;
    if (peran === "crew" && req?.outlet_id && req.outlet_id !== "02") {
      return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    const filter = peran === "crew" ? "02" : (req?.outlet_id && req.outlet_id !== "semua" ? req.outlet_id : null);
    return r.fulfill({ json: buatRekap(bahan, filter) });
  });
  await page.route("**/rpc/outlet_detail_stok", (r) => {
    const req = (r.request().postDataJSON() as { data: { outlet_id: string; bahan_id: string } }).data;
    if (peran === "crew" && req.outlet_id !== "02") {
      return r.fulfill({ status: 403, json: { code: "42501", message: "AKSES_DITOLAK" } });
    }
    const b = bahan.find((x) => x.id === req.bahan_id)!;
    const o = b.outlet.find((x) => x.outlet_id === req.outlet_id)!;
    const min = b.monitor ? (o.min_stok ?? b.min_stok) : null;
    return r.fulfill({
      json: {
        outlet_id: o.outlet_id,
        outlet_nama: o.outlet_nama,
        bahan_id: b.id,
        sku: b.sku,
        nama: b.nama,
        satuan_dasar: b.satuan[0].satuan,
        sumber: b.sumber,
        monitor: b.monitor,
        min_stok: min,
        saldo: o.saldo,
        harga_modal: o.harga_modal,
        status_stok: o.saldo < 0 ? "Minus" : (b.monitor && o.saldo < (min ?? 0) ? "Di bawah Min" : "Normal"),
        terakhir_opname: null,
        satuan: b.satuan.map((s, i) => ({ satuan: s.satuan, konversi_ke_dasar: s.konversi_ke_dasar, urutan: i + 1 })),
        kartu_stok: [
          { urutan_simpan: 1, tanggal: "2026-12-01", jenis_mutasi: "awal", kolom_daftar: "Awal", perubahan: o.saldo, stok_setelah: o.saldo, jenis_dokumen: "SALDO", dokumen_id: "00000000-0000-0000-0000-000000000001", catatan: null, dibuat_pada: "2026-12-01T00:00:00Z" },
        ],
        riwayat_harga: [],
      },
    });
  });
}

test.describe("P146-1b · Purchasing", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("purchasing")) });
  test("harga modal satuan mengikuti outlet dan stok minimum memakai pemisah ribuan", async ({ page }) => {
    await pasangMock(page, "purchasing", "light", "semua");
    await page.goto("/outlet/bahan-baku/");
    await page.getByRole("button", { name: "Ubah Tepung Outlet Uji", exact: true }).click();
    const satuan = page.getByRole("table", { name: "Satuan bahan" });
    await expect(satuan.getByRole("columnheader", { name: "Harga modal (Rp)" })).toBeVisible();
    await expect(satuan.getByText("Beda per outlet", { exact: true })).toHaveCount(2);
    const pilih = page.getByRole("button", { name: /^Pilih outlet(?::|$)/ });
    await pilih.click();
    await page.getByRole("option", { name: "02 Warujayeng", exact: true }).click();
    await expect(satuan.getByRole("row").filter({ has: page.getByRole("textbox", { name: "Nama satuan 2" }) }).getByRole("cell").nth(4)).toHaveText(/Rp\s*15\.000/);
    await expect(page.getByLabel("Stok minimum (gram)")).toHaveValue("1.250");
    const pengaturan = page.getByRole("table", { name: "Pengaturan outlet" });
    await expect(pengaturan.getByRole("row").filter({ hasText: "02 Warujayeng" }).getByPlaceholder("1.250")).toHaveValue("2.500");
    await expect(pengaturan.getByRole("row").filter({ hasText: "03 Kaliombo" }).getByPlaceholder("1.250")).toHaveValue("");
    await page.getByRole("button", { name: "Batal", exact: true }).click();
    await pilih.click();
    await page.getByRole("option", { name: "Semua Outlet", exact: true }).click();
    await page.getByRole("button", { name: "Ubah Minyak Nonaktif Uji", exact: true }).click();
    await expect(satuan.getByRole("row").nth(1).getByRole("cell").nth(4)).toHaveText(/Rp\s*38\.000/);
  });

  test("menambah bahan, memilih barang CK, dan toggle Monitor", async ({ page }) => {
    await pasangMock(page, "purchasing", "light");
    await page.goto("/outlet/bahan-baku/");
    await expect(page.getByRole("heading", { name: "Bahan Baku", exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Bahan Baku" })).toContainText("Tepung Outlet Uji");
    await expect(page.getByRole("table", { name: "Bahan Baku" })).not.toContainText("Kategori");
    await expect(page.getByRole("button", { name: /Hapus/ })).toHaveCount(0);
    await page.getByRole("button", { name: /Outlet berlaku: 02 Warujayeng, 03 Kaliombo/ }).click();
    await expect(page.getByText("Berlaku di 2 outlet")).toBeVisible();
    await page.keyboard.press("Escape");
    await simpanBukti(page, "bahan-baku-terang");

    await page.getByRole("button", { name: "Buat bahan baku" }).click();
    await expect(page.getByRole("heading", { name: "Buat bahan baku" })).toBeVisible();
    await page.getByLabel("Nama bahan").fill("Bumbu Rica Outlet");
    await page.getByLabel("SKU bahan").fill("OB-RIC-01");
    await page.getByRole("textbox", { name: "Satuan dasar", exact: true }).fill("kg");
    await page.getByRole("switch", { name: "Monitor" }).click();
    await page.getByLabel("Stok minimum (kg)").fill("12");
    await expect(page.getByText("Frekuensi opname")).toBeVisible();
    await page.getByRole("switch", { name: "Monitor" }).click();
    await expect(page.getByLabel("Stok minimum (kg)")).toHaveCount(0);
    await expect(page.getByText("Frekuensi opname")).toHaveCount(0);
    await page.getByRole("switch", { name: "Monitor" }).click();
    await expect(page.getByLabel("Stok minimum (kg)")).toHaveValue("12");
    await page.getByRole("radio", { name: "Central Kitchen", exact: true }).click();
    await page.getByRole("button", { name: "Pilih barang CK" }).click();
    const popup = page.getByRole("dialog", { name: "Pilih barang CK" });
    await expect(popup).toContainText("Dipakai Minyak Nonaktif Uji (nonaktif)");
    await popup.getByText("Bumbu Rica Uji").click();
    await popup.getByRole("button", { name: "Terapkan" }).click();
    await expect(page.locator("#sumber-bahan")).toContainText("Bumbu Rica Uji");
    await simpanBukti(page, "form-bahan-ck-terang");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Bahan baku tersimpan.")).toBeVisible();
  });

  test("barang CK tidak lagi dijual tidak crash dan tetap bisa disimpan bila tautan tetap", async ({ page }) => {
    const daftar = buatBahanAwal();
    daftar[1] = {
      ...daftar[1],
      tautan_ck: { jenis_item: "bahan", item_id: "ck-2", sku: null, nama: null, nama_varian: null, satuan: null, harga_jual: null },
    };
    await pasangMock(page, "purchasing", "light");
    await page.route("**/rpc/outlet_daftar_bahan", (r) => r.fulfill({ json: daftar }));
    await page.route("**/rpc/outlet_pilihan_ck", (r) => r.fulfill({ json: [ckAwal[0]] }));
    await page.goto("/outlet/bahan-baku/");
    await page.getByRole("button", { name: "Ubah Minyak Nonaktif Uji" }).click();
    await expect(page.locator("#sumber-bahan")).toContainText("Barang CK tidak lagi dijual");
    await page.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByText("Bahan baku tersimpan.")).toBeVisible();
  });
});

test.describe("P146-1b · Manager", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("manager")) });
  test("ditolak hapus bahan berstok dan bisa hapus bahan stok 0", async ({ page }) => {
    await pasangMock(page, "manager", "light", "semua");
    await page.route("**/rpc/outlet_hapus_bahan", async (r) => {
      const { id } = (r.request().postDataJSON() as { data: { id: string } }).data;
      if (id === "bhn-1") {
        return r.fulfill({
          status: 400,
          json: {
            code: "P0001",
            message: "MASIH_DIPAKAI",
            details: JSON.stringify([{ jenis: "Saldo", id: "02", nomor: "3", label: "02 Warujayeng", satuan: "gram" }]),
          },
        });
      }
      return r.fulfill({ json: null });
    });
    await page.goto("/outlet/bahan-baku/");
    await page.getByRole("button", { name: /Hapus Tepung Outlet Uji/ }).click();
    await expect(page.getByText("Stok belum nol")).toBeVisible();
    await expect(page.getByText("02 Warujayeng")).toBeVisible();
    await page.getByRole("button", { name: "Tutup" }).first().click();
  });

  test("menghapus bahan stok 0 lewat halaman detail", async ({ page }) => {
    await pasangMock(page, "manager", "light", "semua");
    await page.route("**/rpc/outlet_daftar_bahan", (r) => r.fulfill({
      json: [{
        id: "bhn-0",
        sku: "OB-000",
        nama: "Bahan Kosong Uji",
        status: "aktif",
        monitor: false,
        min_stok: 0,
        frekuensi_opname: null,
        sumber: "Supplier luar",
        tautan_ck_jenis: null,
        tautan_ck_item_id: null,
        tautan_ck: null,
        satuan: [{ id: "s0", urutan: 1, satuan: "pcs", konversi_ke_dasar: 1, sku: null, harga_beli: null, status: "aktif" }],
        outlet: outletsAwal.map((o) => ({ outlet_id: o.id, outlet_nama: o.nama, berlaku: true, min_stok: null, harga_modal_awal: null, saldo: 0, harga_modal: null, punya_faktur: false })),
      }],
    }));
    await page.goto("/outlet/bahan-baku/");
    await page.getByRole("button", { name: /Ubah Bahan Kosong Uji/ }).click();
    if ((page.viewportSize()?.width ?? 1280) < 640) {
      await page.getByRole("button", { name: "Lainnya", exact: true }).click();
      await page.getByRole("menuitem", { name: "Hapus", exact: true }).click();
    } else {
      await page.getByRole("button", { name: "Hapus", exact: true }).click();
    }
    await page.getByRole("button", { name: "Ya, hapus" }).click();
    await expect(page.getByText("Bahan Kosong Uji dihapus.")).toBeVisible();
  });
});

test.describe("P146-1b · Owner", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("owner")) });
  test("judul dan kartu detail bertahan saat permintaan detail memuat lalu galat", async ({ page }) => {
    await pasangMock(page, "owner", "light", "semua");
    let jawab!: () => void;
    const tunda = new Promise<void>((selesai) => { jawab = selesai; });
    await page.route("**/rpc/outlet_detail_stok", async (r) => {
      await tunda;
      await r.fulfill({ status: 500, json: { message: "Gangguan server uji" } });
    });
    await page.goto("/outlet/inventori-stok/");
    await page.getByRole("button", { name: "Lihat stok Tepung Outlet Uji 02 Warujayeng" }).click();
    const judul = page.getByRole("heading", { name: "Detail Stok", exact: true });
    const kartu = page.getByRole("region", { name: "Informasi stok" });
    try {
      await expect(judul).toBeVisible();
      await expect(kartu).toBeVisible();
      await expect(kartu.locator("dt").filter({ hasText: "Stok sekarang" }).locator("+ dd")).toHaveText("—");
      await expect(kartu.locator("dt").filter({ hasText: "Harga modal rata-rata" }).locator("+ dd")).toHaveText("—");
    } finally {
      jawab();
    }
    await expect(page.getByRole("button", { name: "Coba lagi" })).toBeVisible();
    await expect(judul).toBeVisible();
    await expect(kartu).toBeVisible();
    await expect(kartu.locator("dt").filter({ hasText: "Stok sekarang" }).locator("+ dd")).toHaveText("—");
    await expect(kartu.locator("dt").filter({ hasText: "Harga modal rata-rata" }).locator("+ dd")).toHaveText("—");
  });

  test("rentang URL ditolak bila tanggal tidak sah atau terbalik", async ({ page }) => {
    await pasangMock(page, "owner", "light", "semua");
    for (const [kueri, diterima] of [
      ["dari=2024-02-29&sampai=2024-03-01", true],
      ["dari=2024-02-30&sampai=2024-03-01", false],
      ["dari=2024-03-02&sampai=2024-03-01", false],
    ] as const) {
      const rekap = page.waitForRequest("**/rpc/outlet_rekap_stok");
      await page.goto("/outlet/inventori-stok/?" + kueri);
      const { data } = (await rekap).postDataJSON();
      if (diterima) expect(data).toMatchObject({ mulai: "2024-02-29", akhir: "2024-03-01" });
      else {
        const tanggal = new URLSearchParams(kueri);
        expect(data.mulai).not.toBe(tanggal.get("dari"));
        expect(data.akhir).not.toBe(tanggal.get("sampai"));
      }
    }
  });

  test("melihat Inventori Stok Semua Outlet, rincian kolom, dan Detail Stok", async ({ page }) => {
    await pasangMock(page, "owner", "light", "semua");
    await page.goto("/outlet/inventori-stok/");
    await expect(page.getByRole("heading", { name: "Inventori Stok", exact: true })).toBeVisible();
    const tabel = page.getByRole("table", { name: "Inventori Stok" });
    await expect(tabel).toContainText("Di bawah Min");
    await expect(tabel).toContainText("02 Warujayeng");
    await expect(tabel).toContainText("03 Kaliombo");
    await expect(tabel).not.toContainText("Kategori");
    await expect(tabel).not.toContainText("Jenis");
    await simpanBukti(page, "inventori-stok-terang");

    await page.getByRole("button", { name: "Kolom", exact: true }).click();
    await page.getByRole("button", { name: "Tampilkan semua" }).click();
    await page.keyboard.press("Escape");
    await expect(tabel).toContainText("Terima Mutasi");
    await expect(tabel).toContainText("Kirim Mutasi");

    await page.getByRole("button", { name: "Lihat stok Tepung Outlet Uji 02 Warujayeng" }).click();
    await expect(page.getByRole("heading", { name: "Detail Stok", exact: true })).toBeVisible();
    await expect(page.getByText("Riwayat Harga Beli")).toBeVisible();
    await expect(page.getByText("Belum ada pembelian")).toBeVisible();
    await simpanBukti(page, "detail-stok-terang");
  });

  test("galat outlet_pilihan menampilkan pesan galat bukan Belum ada barang", async ({ page }) => {
    await pasangMock(page, "owner", "light", "semua");
    await page.route("**/rpc/outlet_pilihan", (r) => r.fulfill({ status: 500, json: { message: "Gangguan server" } }));
    await page.goto("/outlet/inventori-stok/");
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByText("Belum ada barang")).toHaveCount(0);
  });
});

test.describe("P146-1b · Finance", () => {
  test.use({ storageState: async ({}, pakai) => pakai(await storagePeran("finance")) });
  test("mode lihat saja di Bahan Baku dan mode gelap", async ({ page }) => {
    await pasangMock(page, "finance", "dark", "semua");
    await page.goto("/outlet/bahan-baku/");
    await expect(page.getByRole("heading", { name: "Bahan Baku", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Buat bahan baku" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Ubah|Hapus/ })).toHaveCount(0);
    await simpanBukti(page, "bahan-baku-gelap");
  });
});

test("P164 · Crew membuka Inventori Stok dari pemilih workspace", async ({ page }, info) => {
  await pasangMock(page, "crew", "light", "02");
  await page.route("**/rpc/hrd_onboarding_saya", (r) => r.fulfill({ json: null }));
  await page.route("**/rpc/hrd_tim_hari_ini", (r) => r.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_m2_daftar", (r) => r.fulfill({ json: [] }));
  await page.route("**/rpc/hrd_absen_hari", (r) => r.fulfill({ json: {
    sekarang: "2026-12-26T03:00:00Z", tanggal: "2026-12-26", id: "crew-02",
    nama: "Crew Uji Dua", outlet: "Warujayeng", outlet_id: "02", jam_kerja: null,
    titik: null, libur: true, masuk: null, pulang: null, teman: [],
  } }));
  await page.goto("/");
  await expect(page).toHaveURL(/\/outlet\/$/);
  await expect(page.getByText("Belum ada pengajuan", { exact: true })).toBeVisible();

  const tombol = page.getByRole("button", { name: "Buka atau tutup menu" });
  const lebar = page.viewportSize()!.width;
  const bukti = process.env.P164_BUKTI === "1" && info.project.name.startsWith("chromium");
  const folder = "docs/modul/outlet/qa-screenshot/p164";
  const mask = [page.getByRole("button", { name: /Menu akun/ })];

  await expect(tombol).toHaveAttribute("aria-expanded", /^(true|false)$/);
  await expect(page.locator("header").getByRole("combobox", { name: /outlet/i })
    .or(page.locator("header").getByRole("button", { name: /^Pilih outlet(?::|$)/ }))).toHaveCount(0);
  if (await tombol.getAttribute("aria-expanded") === "false") await tombol.click();
  const crew = page.getByRole("navigation", { name: "Menu Crew", exact: true });
  await expect(crew.getByRole("link", { name: "Beranda Crew", exact: true })).toBeVisible();
  await expect(crew.getByRole("link", { name: "Inventori Stok", exact: true })).toHaveCount(0);
  if (bukti) {
    await mkdir(folder, { recursive: true });
    await page.screenshot({ path: `${folder}/menu-crew-${lebar}.png`, animations: "disabled", scale: "css", mask, maskColor: "#888888" });
  }

  await page.locator(".workspace-trigger").click();
  const pindah = page.getByRole("menuitem", { name: /^Outlet Operasional outlet$/ });
  await expect(pindah).toHaveAttribute("href", "/outlet/inventori-stok/");
  await pindah.click();
  await expect(page).toHaveURL(/\/outlet\/inventori-stok\/$/);
  await expect(page.getByRole("heading", { name: "Inventori Stok", exact: true })).toBeVisible();
  const terkunci = page.getByRole("combobox", { name: "Outlet 02 Warujayeng, tidak bisa diganti" });
  await expect(terkunci).toBeDisabled();
  const tabel = page.getByRole("table", { name: "Inventori Stok" });
  await expect(tabel.getByRole("button", { name: "Lihat stok Tepung Outlet Uji 02 Warujayeng" })).toBeVisible();
  await expect(tabel.getByRole("button", { name: /Lihat stok.*(01 Loceret|03 Kaliombo)/ })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Jejak halaman" }).getByRole("link", { name: "Outlet" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
  if (bukti) await page.screenshot({ path: `${folder}/inventori-crew-${lebar}.png`, animations: "disabled", scale: "css", mask, maskColor: "#888888" });

  if (await tombol.getAttribute("aria-expanded") === "false") await tombol.click();
  const outlet = page.getByRole("navigation", { name: "Menu Outlet", exact: true });
  await expect(outlet.getByRole("link")).toHaveText(["Inventori Stok", "Stok Opname", "Terima Mutasi", "Stok Terbuang", "Faktur Pembelian"]);
  await expect(outlet.getByRole("link", { name: "Stok Opname", exact: true })).toHaveAttribute("href", "/outlet/stok-opname/");
  await expect(outlet.getByRole("link", { name: "Inventori Stok" })).toHaveAttribute("aria-current", "page");
});

test.describe("P146-1b · Crew", () => {
  test("terkunci ke outlet 02 dan ditolak mengakses Bahan Baku atau outlet 01", async ({ page }) => {
    await pasangMock(page, "crew", "dark", "02");
    await page.goto("/outlet/inventori-stok/");
    await expect(page.getByRole("heading", { name: "Inventori Stok", exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Inventori Stok" })).toContainText("Tepung Outlet Uji");
    await expect(page.getByRole("table", { name: "Inventori Stok" })).not.toContainText("03 Kaliombo");
    await simpanBukti(page, "inventori-crew-gelap");

    await page.goto("/outlet/inventori-stok/?stok=bhn-1&outlet=01");
    await expect(page.getByRole("alert")).toBeVisible();

    await page.goto("/outlet/bahan-baku/");
    await expect(page.getByRole("heading", { name: "Halaman ini bukan untuk peranmu", exact: true })).toBeVisible();
  });
});
