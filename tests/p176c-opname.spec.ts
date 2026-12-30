import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { storagePeran } from "./local-auth.mjs";

test.setTimeout(30_000);

const alamat = "/outlet/stok-opname/";
const id = "176c0000-0000-4000-8000-000000000001";
const bahan = "176c0000-0000-4000-8000-000000000002";
const nomor = "SO-02-2612-0001";
const tanggal = "2026-12-28";
const pilihan = [{ id: "02", nama: "Outlet Uji", aktif: true, status: "Buka" }];
const dasar = { id, nomor, tanggal, revisi: 1, outlet_id: "02", outlet_nama: "Outlet Uji",
  barang: ["Tepung Sintetis"], total_barang: 1, catatan: "", riwayat: [] };
const item = { id: "baris-uji", bahan_id: bahan, nama: "Tepung Sintetis", satuan_dasar: "gram",
  fisik: 500, catatan: "", satuan: [{ id: "pak", nama: "pak", faktor: 500, jumlah: 1 }] };
const rpc = (page: Page, nama: string, json: unknown) =>
  page.route("**/rest/v1/rpc/" + nama, (r) => r.fulfill({ json }));

async function siapkan(page: Page, peran: string) {
  const width = page.viewportSize()!.width;
  await page.setViewportSize({ width,height:width === 360 ? 800 : 720 });
  await page.addInitScript(() => {
    localStorage.setItem("ssn-outlet-aktif","semua");
    localStorage.setItem("ssn-theme","light");
  });
  if (peran === "crew") {
    await rpc(page,"peran_saya","crew");
    await rpc(page,"hrd_data_diri",{ id: "p176c-crew", nama_lengkap: "Crew Uji", outlet_id: "02", outlet: "Outlet Uji" });
  }
  await rpc(page,"outlet_pilihan",peran === "crew"
    ? { mode: "terkunci", outlet_id: "02", pilihan }
    : { mode: "semua", outlet_id: null, pilihan });
  await rpc(page,"outlet_jadwal_opname",{
    tanggal, draf: [{ id, nomor, outlet_id: "02" }],
    baris: [{ item_id: bahan, jenis_item: "bahan", nama: "Tepung Sintetis", outlet_id: "02",
      outlet_nama: "Outlet Uji", terakhir: null, draf_nomor: nomor, sudah_nomor: null,
      jadwal: { setiap: 1, periode: "hari", hari: [], urutan: "pertama", tanggal: 1, bulanan: "tanggal" } }],
  });
}
async function bukti(page: Page,nama: string) {
  if (!process.env.P176C_GAMBAR || !test.info().project.name.startsWith("chromium")) return;
  const folder = "docs/modul/outlet/qa-screenshot/p176-c";
  await mkdir(folder,{ recursive: true });
  await page.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png",
    animations: "disabled",scale: "css",mask: [page.getByRole("button",{ name: /Menu akun/ })],maskColor: "#888888" });
}

test.describe("Stok Opname Outlet sebagai Owner", () => {
  test.use({ storageState: async ({},pakai) => pakai(await storagePeran("owner")) });

  test("daftar memakai ambang pagination dan kartu jadwal",async ({page}) => {
    await siapkan(page,"owner");
    let jumlah = 25;
    await page.route("**/rest/v1/rpc/outlet_daftar_opname",(r) => r.fulfill({ json: Array.from({ length: jumlah },(_,i) => ({
      ...dasar,id: i ? "uji-" + i : id, nomor: i ? "SO-02-2612-" + String(i+1).padStart(4,"0") : nomor, status: "Draf",
    })) }));
    const tabel = page.getByRole("table",{ name: "Stok Opname",exact: true });
    const pagination = page.getByRole("navigation",{ name: "Pagination tabel" });
    await page.goto(alamat);
    await expect(tabel.getByText(nomor,{ exact: true })).toBeVisible();
    await expect(pagination).toHaveCount(0);
    await expect(tabel.getByRole("columnheader").nth(-2)).toHaveText("Status");
    await expect(tabel.getByRole("columnheader").last()).toHaveText("Aksi");
    await expect(tabel.getByRole("columnheader",{ name: "Outlet" })).toBeVisible();
    await expect(tabel.getByText(nomor,{ exact: true }).locator("a")).toHaveCount(0);
    await page.getByRole("searchbox",{ name: "Cari dokumen" }).fill("tidak cocok");
    await expect(tabel).toContainText("Tidak ada hasil yang cocok");
    jumlah++;
    await page.reload();
    await expect(pagination).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await bukti(page,"daftar");
    const bagian = async (nama: string) => {
      const main = page.getByRole("main");
      return Promise.all([
        main.getByRole("heading",{ level: 1 }).boundingBox(),
        main.getByRole("searchbox").boundingBox(),
        main.getByRole("table",{ name:nama,exact:true }).boundingBox(),
        pagination.boundingBox(),
      ]);
    };
    const posisiOpname = await bagian("Stok Opname");
    const kartu = page.getByRole("region",{ name: "Opname hari ini" });
    await kartu.getByRole("button",{ name: "Buka atau tutup Opname hari ini" }).click();
    await expect(kartu.getByRole("table")).toContainText("Tepung Sintetis");
    await bukti(page,"kartu-jadwal");
    await page.locator("html").evaluate((el) => el.classList.add("dark"));
    await bukti(page,"daftar-gelap");
    await rpc(page,"outlet_daftar_supplier",Array.from({ length: 26 },(_,i) => ({
      id: "uji-" + i,nama: "Supplier Sintetis " + i,status: "aktif",sumber: "supplier_luar",
    })));
    await page.goto("/outlet/supplier/");
    await expect(pagination).toBeVisible();
    const posisiSupplier = await bagian("Supplier");
    for (const i of [0,1,2,3]) {
      expect(Math.abs(posisiOpname[i]!.x-posisiSupplier[i]!.x)).toBeLessThanOrEqual(2);
    }
    expect(Math.abs(posisiOpname[3]!.y-posisiSupplier[3]!.y)).toBeLessThanOrEqual(2);
  });

  test("form laptop menjaga outlet dan menyimpan angka nol",async ({page}) => {
    test.skip(page.viewportSize()!.width < 640,"Skenario ini memeriksa tabel formulir laptop.");
    await siapkan(page,"owner");
    await rpc(page,"outlet_daftar_opname",[]);
    await rpc(page,"outlet_pilihan",{ mode: "semua",outlet_id: null,
      pilihan: [...pilihan,{ id: "03",nama: "Outlet Uji Dua",aktif: true,status: "Buka" }] });
    await rpc(page,"outlet_opsi_opname",[{ id: bahan,nama: item.nama,sku: "UJI-TEP",satuan_dasar: "gram",awal: true,
      satuan: [{ id: "gram",nama: "gram",faktor: 1 }] }]);
    await rpc(page,"outlet_detail_opname",{ ...dasar,status: "Draf",baris: [item] });
    let isian: unknown;
    await page.route("**/rest/v1/rpc/outlet_simpan_opname",(r) => {
      isian = r.request().postDataJSON().data;
      return r.fulfill({ json: { id, outlet_id: "02", revisi: 1 } });
    });
    await page.goto(alamat);
    await page.getByRole("heading",{ name: "Stok Opname",exact: true }).locator("..")
      .getByRole("button",{ name: "Buat dokumen",exact: true }).click();
    await page.getByRole("button",{ name: "Simpan Draf",exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Pilih outlet terlebih dahulu.");
    await page.getByRole("combobox",{ name: "Outlet",exact: true }).click();
    await page.getByRole("option",{ name: /Outlet Uji$/ }).click();
    await expect(page.getByText("Pilih outlet terlebih dahulu.",{ exact: true })).toHaveCount(0);
    await page.getByRole("button",{ name: "Atur Barang",exact: true }).click();
    await page.getByRole("searchbox",{ name: "Cari atur barang" }).fill("UJI-TEP");
    await page.getByRole("checkbox",{ name: "Pilih Tepung Sintetis" }).click();
    await page.getByRole("button",{ name: "Terapkan (1)",exact: true }).click();
    await page.getByLabel("gram",{ exact: true }).fill("0");
    const hitungan = page.getByRole("row").filter({ hasText: item.nama });
    await expect(hitungan).toContainText("Awal · 0 gram");
    await expect(hitungan.locator(".opname-sistem")).toHaveText("—");
    await page.getByRole("combobox",{ name: "Pilih outlet",exact: true }).click();
    await page.getByRole("option",{ name: /Outlet Uji Dua/ }).click();
    await expect(page.getByLabel("gram",{ exact: true })).toHaveValue("0");
    await bukti(page,"form-laptop");
    await page.getByRole("button",{ name: "Simpan Draf",exact: true }).click();
    await expect(page.getByText(/di luar filter outlet aktif/)).toBeVisible();
    expect(isian).toMatchObject({ outlet_id: "02",final: false,baris: [{ bahan_id: bahan,satuan: [{ jumlah: 0 }] }] });
  });

  test("penahan campuran menampilkan tautan Opname, PO, dan Detail Stok",async ({page}) => {
    await siapkan(page,"owner");
    await rpc(page,"outlet_daftar_bahan",[{ id: bahan,nama: item.nama,sku: "TEP-UJI",status: "aktif",
      sumber: "Supplier luar",monitor: false,outlet: [],
      satuan: [{ id: "gram",satuan: "gram",urutan: 1,status: "aktif",konversi_ke_dasar: 1 }] }]);
    await rpc(page,"outlet_pilihan_ck",[]);
    await page.route("**/rest/v1/rpc/outlet_hapus_bahan",(r) => r.fulfill({
      status: 400,json: { code: "P0001",message: "MASIH_DIPAKAI",details: JSON.stringify([
        { jenis: "Saldo",id: "02",nomor: "2",label: "Outlet Uji",satuan: "gram" },
        { jenis: "Resep",id: bahan,nomor: "",label: "Resep Uji" },
        { jenis: "PO Outlet",id: "po-uji",nomor: "PO-02-2612-0001" },
        { jenis: "Stok Opname",id,nomor },
      ]) },
    }));
    await page.goto("/outlet/bahan-baku/");
    const baris = page.getByRole("row").filter({ hasText: item.nama });
    const menu = baris.getByRole("button",{ name: /^Aksi / });
    const hapus = baris.getByRole("button",{ name: /^Hapus / });
    await expect(menu.or(hapus)).toBeVisible();
    if (await menu.count()) {
      await menu.click();
      await page.getByRole("menuitem",{ name: "Hapus",exact: true }).click();
    } else await hapus.click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button",{ name: "Ya, hapus",exact: true }).click();
    await expect(dialog).toContainText("Stok Opname Draf " + nomor);
    await expect(dialog).toContainText("Resep Uji");
    await expect(dialog.getByRole("link",{ name: "Buka Stok Opname" })).toHaveAttribute("href",alamat+"?id="+id);
    await expect(dialog.getByRole("link",{ name: "Buka PO Outlet" })).toHaveCount(1);
    await expect(dialog.getByRole("link",{ name: "Lihat Detail Stok" })).toHaveCount(1);
    await bukti(page,"penghalang-hapus");
  });

  test("nomor di Inventori Stok membuka Opname lalu kembali ke periode yang sama",async ({page}) => {
    await siapkan(page,"owner");
    await rpc(page,"outlet_rekap_stok",[]);
    await rpc(page,"outlet_detail_stok",{
      bahan_id: bahan, outlet_id: "02", outlet_nama: "Outlet Uji", nama: item.nama,sku: "TEP-UJI",
      satuan_dasar: "gram",sumber: "Supplier luar",saldo: 500,harga_modal: null,status_stok: "Normal",
      satuan: [],riwayat_harga: [],kartu_stok: [{ urutan_simpan: 1,tanggal,jenis_mutasi: "Opname",kolom_daftar: "Awal",
        perubahan: 500,stok_setelah: 500,jenis_dokumen: "Opname",dokumen_id: id,nomor_dokumen: nomor }],
    });
    await rpc(page,"outlet_detail_opname",{ ...dasar,status: "Tersimpan",baris: [item] });
    const alamatStok = "/outlet/inventori-stok/?stok=" + bahan + "&outlet=02&dari=2026-12-01&sampai=" + tanggal;
    await page.goto(alamatStok);
    await page.getByRole("link",{ name: nomor,exact: true }).click();
    await expect(page.getByRole("heading",{ name: "Stok Opname",exact: true })).toBeVisible();
    await page.getByRole("link",{ name: "Kembali ke Detail Stok",exact: true }).click();
    await expect(page).toHaveURL(new RegExp(alamatStok.replace("?","\\?") + "$"));
    await expect(page.getByRole("link",{ name: nomor,exact: true })).toBeVisible();
  });

  test("Final bisa dicetak setelah server memeriksa status",async ({page}) => {
    await siapkan(page,"owner");
    const dok = { ...dasar,status: "Tersimpan",baris: [{ ...item,stok_sistem: 450,selisih_hitung: 50,telat_input: 0 }] };
    let permintaanCetak = 0;
    await page.addInitScript(() => { window.print = () => {}; });
    await page.route("**/rest/v1/rpc/outlet_detail_opname",(r) => {
      if (r.request().postDataJSON().data.cetak) permintaanCetak++;
      return r.fulfill({ json:dok });
    });
    await page.goto(alamat + "?id=" + id);
    await expect(page.getByRole("heading",{ name: "Stok Opname",exact: true })).toBeVisible();
    await bukti(page,"detail-final");
    await page.getByRole("button",{ name: "Cetak",exact: true }).click();
    await expect.poll(() => permintaanCetak).toBe(1);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("article",{ name: "Cetak Stok Opname" })).toContainText("Seblak Ngambek");
    await expect(page.getByRole("article",{ name: "Cetak Stok Opname" })).toContainText("Dihitung");
  });
});

for (const peran of ["crew","finance"] as const) {
  test.describe("Detail Draf sebagai " + peran,() => {
    test.use({ storageState: async ({},pakai) => pakai(await storagePeran(peran === "crew" ? "owner" : peran)) });
    test("hak angka pembanding, aksi, dan cetak",async ({page}) => {
      await siapkan(page,peran);
      await rpc(page,"outlet_detail_opname",{
        ...dasar,status: "Draf",
        baris: [peran === "crew" ? item : { ...item,awal: true,stok_sistem: null,selisih_hitung: null }],
      });
      await page.goto(alamat + "?id=" + id);
      await expect(page.getByText(nomor,{ exact: true })).toBeVisible();
      const sistem = page.getByRole("columnheader",{ name: "Stok Sistem" });
      if (peran === "crew") {
        await expect(sistem).toHaveCount(0);
        await expect(page.getByRole("button",{ name: "Simpan Final",exact: true })).toBeVisible();
      } else {
        await expect(sistem).toBeVisible();
        const hitungan = page.getByRole("row").filter({ hasText: item.nama });
        await expect(hitungan).toContainText("Awal · 500 gram");
        await expect(hitungan.locator(".opname-sistem")).toHaveText("—");
        await expect(page.getByRole("button",{ name: "Simpan Final",exact: true })).toHaveCount(0);
      }
      await expect(page.getByRole("button",{ name: "Cetak",exact: true })).toHaveCount(0);
      await bukti(page,"draf-" + peran);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(".ck-lembar-cetak")).toHaveCount(0);
      await expect(page.getByText(nomor,{ exact: true })).toBeHidden();
    });

    test("Draf dengan kartu stok menampilkan angka sesuai hak peran",async ({page}) => {
      await siapkan(page,peran);
      await rpc(page,"outlet_detail_opname",{
        ...dasar,status: "Draf",
        baris: [{ ...item,awal: false,stok_sistem: 450,selisih_hitung: 50 }],
      });
      await page.goto(alamat + "?id=" + id);
      const hitungan = page.getByRole("row").filter({ hasText: item.nama });
      if (peran === "crew") {
        await expect(page.getByRole("columnheader",{ name: "Stok Sistem" })).toHaveCount(0);
        await expect(hitungan.locator(".opname-sistem")).toHaveCount(0);
        await expect(hitungan.locator(".opname-selisih")).toHaveCount(0);
      } else {
        await expect(page.getByRole("columnheader",{ name: "Stok Sistem" })).toBeVisible();
        await expect(hitungan.locator(".opname-sistem")).toHaveText("450 gram");
        await expect(hitungan.locator(".opname-selisih")).toHaveText("50 gram");
      }
    });
  });
}

test.describe("Form Opname Crew di HP", () => {
  test.use({ storageState: async ({},pakai) => pakai(await storagePeran("owner")) });

  test("membuat lalu melanjutkan Draf dengan kartu barang dan Simpan Final", async ({ page }) => {
    test.skip(page.viewportSize()!.width !== 360,"Skenario ini memeriksa kartu formulir 360 px.");
    await siapkan(page,"crew");
    let dok = { ...dasar,status: "Draf",baris: [{ ...item,catatan: "Hitungan pertama",stok_sistem: undefined as number | undefined,selisih_hitung: undefined as number | undefined }] };
    let tersimpan = false;
    const jadwal = { setiap: 1,periode: "hari",hari: [],urutan: "pertama",tanggal: 1,bulanan: "tanggal" };
    await page.unroute("**/rest/v1/rpc/outlet_jadwal_opname");
    await page.route("**/rest/v1/rpc/outlet_jadwal_opname",(r) => r.fulfill({ json: {
      tanggal,draf: tersimpan ? [{ id,nomor,outlet_id: "02" }] : [],
      baris: [{ item_id: bahan,jenis_item: "bahan",nama: item.nama,outlet_id: "02",outlet_nama: "Outlet Uji",
        terakhir: null,sudah_nomor: null,draf_nomor: tersimpan ? nomor : null,jadwal }],
    } }));
    await page.route("**/rest/v1/rpc/outlet_daftar_opname",(r) => r.fulfill({ json: tersimpan ? [dok] : [] }));
    await page.route("**/rest/v1/rpc/outlet_detail_opname",(r) => r.fulfill({ json: dok }));
    await rpc(page,"outlet_opsi_opname",[{ id: bahan,nama: item.nama,sku: "UJI-TEP",satuan_dasar: "gram",
      satuan: [{ id: "pak",nama: "pak",faktor: 500 }] }]);
    const kiriman: unknown[] = [];
    await page.route("**/rest/v1/rpc/outlet_simpan_opname",(r) => {
      const data = r.request().postDataJSON().data;
      kiriman.push(data);
      tersimpan = true;
      if (data.final) dok = { ...dok,status: "Tersimpan",revisi: 2,
        baris: [{ ...item,fisik: 1000,satuan: [{ ...item.satuan[0],jumlah: 2 }],
          stok_sistem: 600,selisih_hitung: 400 }] };
      return r.fulfill({ json: { id,outlet_id: "02",revisi: dok.revisi } });
    });

    const tombol = (name: string) => page.getByRole("button",{ name,exact: true });
    const kartu = page.getByRole("region",{ name: item.nama,exact: true });
    const isian = kartu.getByRole("textbox",{ name: "pak · " + item.nama,exact: true });
    const catatan = kartu.getByRole("textbox",{ name: "Catatan " + item.nama,exact: true });
    await page.goto(alamat);
    await tombol("Opname sekarang · 1 barang").click();
    await expect(kartu).toBeVisible();
    await tombol("Batal").click();
    await page.getByRole("button",{ name: "Buang",exact: true }).click();
    await page.getByRole("heading",{ name: "Stok Opname",exact: true }).locator("..").getByRole("button",{ name: "Buat dokumen" }).click();
    await tombol("Atur Barang").click();
    await page.getByRole("checkbox",{ name: "Pilih " + item.nama }).click();
    await tombol("Terapkan (1)").click();
    await isian.fill("1");
    await catatan.fill("Hitungan pertama");
    await expect(kartu).not.toContainText(/Stok Sistem|Selisih/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await bukti(page,"form-crew");
    await tombol("Simpan Draf").click();
    await expect(page.getByText(nomor,{ exact: true })).toBeVisible();
    await expect(page.getByRole("columnheader",{ name: "Stok Fisik" })).toBeVisible();
    await tombol("Ubah").click();
    await expect(isian).toHaveValue("1");
    await tombol("Batal").click();
    await page.getByRole("link",{ name: "Kembali ke Stok Opname" }).click();
    await tombol("Lanjutkan " + nomor).click();
    await expect(isian).toHaveValue("1");
    await expect(catatan).toHaveValue("Hitungan pertama");
    await expect(kartu).not.toContainText(/Stok Sistem|Selisih/);
    await isian.fill("2");
    await tombol("Simpan Final").click();
    await tombol("Ya, simpan").click();
    await expect(page.getByRole("columnheader",{ name: "Stok Sistem" })).toBeVisible();
    expect(kiriman).toMatchObject([
      { outlet_id: "02",final: false,baris: [{ satuan: [{ jumlah: 1 }] }] },
      { id,revisi: 1,final: true,baris: [{ satuan: [{ jumlah: 2 }] }] },
    ]);
  });
});
