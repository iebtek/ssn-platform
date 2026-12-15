import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { klikAksiBilah } from "./bilah-aksi";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";
import { sqlP91 } from "./p91-lokal";

const rutePO = "/central-kitchen/purchase-order/";
const checkpoint = "/head-office/checkpoint/";
const tanggalID = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

function format(iso: string) {
  return tanggalID.format(new Date(iso + "T00:00:00Z"));
}

function formatStatus(iso: string) {
  const [tahun,bulan,hari] = iso.split("-");
  return [hari,bulan,tahun.slice(2)].join("/");
}

async function terang(page: Page, info: TestInfo) {
  if (info.project.name === "chromium-1280") await page.setViewportSize({ width: 1280, height: 720 });
  await page.addInitScript(() => localStorage.setItem("ssn-theme","light"));
}

async function bukti(target: Locator | Page, page: Page, info: TestInfo, nama: string) {
  if (process.env.P98_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p98";
  await mkdir(folder, { recursive: true });
  if ("evaluate" in target && "scrollIntoViewIfNeeded" in target) {
    await target.evaluate((el) => el.scrollIntoView({ block:"center" }));
  }
  await target.screenshot({ path: folder + "/" + nama + "-" + page.viewportSize()!.width + ".png", animations: "disabled" });
}

type PO = { id: string; nomor: string };
type Tugas = { id: string; tanggal: string; status: string; tertunda_dari: string | null };

test("PO Otomatis bergeser dan PO Manual Terlewat bisa dijadwalkan ulang", async ({ browser }, info) => {
  const kode = randomUUID().slice(0,8);
  const owner = await sesiUji("qa-p98-jadwal-" + kode,"owner",true);
  const { rpc } = aksesProduksi(owner.access_token);
  const [supplier,bahan,opsi] = await Promise.all([
    rpc<string>("ck_simpan_supplier",{ nama:"Supplier Uji P98 " + kode,telepon:"uji" }),
    rpc<string>("ck_simpan_bahan",{ nama:"Bahan Uji P98 " + kode,sku:"UJI-P98-" + kode,
      satuan:[{ satuan:"kg",konversi_ke_dasar:1 }] }),
    rpc<{ tanggal_otomatis: string }>("hrd_pengambilan_po",{}),
  ]);
  const payload = { tanggal:hariProduksi,supplier_id:supplier,baris:[{ bahan_id:bahan,satuan:"kg",qty:3,harga_satuan:5000 }] };
  const [otomatis, manual] = await Promise.all([
    rpc<PO>("ck_simpan_po",{ ...payload,draf:true }),
    rpc<PO>("ck_simpan_po",{ ...payload,draf:false,pengambilan:{ tanggal:opsi.tanggal_otomatis,tujuan:"00" } }),
  ]);
  const page = await browser.newPage({ ...info.project.use, storageState:storageUji(owner) });
  try {
    await terang(page,info);
    await page.goto(rutePO + "?id=" + otomatis.id);
    await klikAksiBilah(page,"Ubah");
    const panel = page.getByRole("region",{ name:"Pengambilan barang",exact:true });
    await panel.getByRole("switch",{ name:"Diambil tim Logistik" }).click();
    await expect(panel.getByRole("radio",{ name:"Manual" })).toBeChecked();
    await pilihTanggal(page,opsi.tanggal_otomatis,"Ambil kapan");
    await expect(panel.getByRole("alert")).toHaveCount(0);
    await bukti(panel,page,info,"po-manual");
    await panel.getByRole("radio",{ name:"Otomatis" }).click();
    await expect(panel.getByRole("button",{ name:"Ambil kapan",exact:true })).toHaveCount(0);
    await expect(panel.getByText("Ambil kapan · " + format(opsi.tanggal_otomatis))).toBeVisible();
    await bukti(panel,page,info,"po-otomatis");
    const ruteSimpan = "**/rpc/ck_simpan_po";
    const pesanKosong = "Jadwal rute Logistik kosong. Atur rute terlebih dahulu.";
    await page.route(ruteSimpan,(route) => route.fulfill({ status:400,json:{
      code:"P0001",message:pesanKosong,details:null,hint:null,
    } }),{ times:1 });
    await klikAksiBilah(page,"Simpan Draf");
    await expect(page.getByRole("alert").filter({ hasText:pesanKosong })).toHaveCount(1);
    const [draf] = await Promise.all([page.waitForResponse("**/rpc/ck_simpan_po"),klikAksiBilah(page,"Simpan Draf")]);
    expect(draf.ok()).toBe(true);
    expect(draf.request().postDataJSON().data.pengambilan).toMatchObject({ mode:"otomatis",tanggal:"" });
    await klikAksiBilah(page,"Simpan Final");
    const [final] = await Promise.all([page.waitForResponse("**/rpc/ck_simpan_po"),
      page.getByRole("alertdialog").getByRole("button",{ name:"Ya, Simpan" }).click()]);
    expect(final.ok()).toBe(true);

    // Tugas lama disimulasikan pada PO sintetis yang baru dibuat oleh tes.
    const lama = sqlP91(`update hrd.ambil_barang a
      set tanggal=(statement_timestamp() at time zone 'Asia/Jakarta')::date-1
      from fixture where a.po_id in ((d->>'otomatis')::uuid,(d->>'manual')::uuid) returning a.tanggal`,
    { otomatis:otomatis.id,manual:manual.id }).split("\n")[0];
    const daftar = await rpc<{ daftar:Tugas[] }>("hrd_daftar_ambil",{});
    expect(daftar.daftar).toEqual(expect.arrayContaining([
      expect.objectContaining({ id:otomatis.id,status:"Tertunda",tanggal:opsi.tanggal_otomatis,tertunda_dari:lama }),
      expect.objectContaining({ id:manual.id,status:"Terlewat",tanggal:lama }),
    ]));

    await page.goto(checkpoint);
    const catat = page.getByRole("table",{ name:"Ambil barang",exact:true });
    const cari = page.getByRole("searchbox",{ name:"Cari PO, faktur, atau supplier" });
    await cari.fill(kode);
    const barisOtomatis = catat.getByRole("row").filter({ hasText:otomatis.nomor });
    await expect(barisOtomatis.getByText("Tertunda dari " + formatStatus(lama))).toBeVisible();
    await expect(catat.getByRole("row").filter({ hasText:manual.nomor }).getByText("Terlewat",{ exact:true })).toBeVisible();
    await bukti(page,page,info,"ambil-status");

    await page.getByRole("tab",{ name:"Pantau",exact:true }).click();
    await cari.fill(manual.nomor);
    const pantau = page.getByRole("table",{ name:"Riwayat ambil barang",exact:true });
    const barisManual = pantau.getByRole("row").filter({ hasText:manual.nomor });
    await barisManual.getByRole("button",{ name:"Aksi " + manual.nomor,exact:true }).click();
    await page.getByRole("menuitem",{ name:"Jadwalkan ulang",exact:true }).click();
    await expect(panel.getByText("Terlewat",{ exact:true })).toBeVisible();
    await panel.getByRole("button",{ name:"Jadwalkan ulang",exact:true }).click();
    await panel.getByRole("radio",{ name:"Otomatis" }).click();
    await expect(panel.getByText("Tanggal ambil baru · " + format(opsi.tanggal_otomatis))).toBeVisible();
    await bukti(panel,page,info,"po-jadwalkan-ulang");
    const [ulang] = await Promise.all([page.waitForResponse("**/rpc/hrd_jadwalkan_ulang_ambil"),
      panel.getByRole("button",{ name:"Simpan tanggal",exact:true }).click()]);
    expect(ulang.ok()).toBe(true);
    await expect(panel.getByText("Menunggu",{ exact:true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText:"Tanggal pengambilan diperbarui." })).toHaveCount(1);
  } finally {
    await page.context().close();
  }
});

for (const jumlah of [25,26,117]) {
  test(`pagination Ambil barang · ${jumlah} tugas`, async ({ browser },info) => {
    const page = await browser.newPage({ ...info.project.use, storageState:await storagePeran("owner") });
    try {
      await terang(page,info);
      const hari = "2026-12-22";
      await page.route("**/rpc/hrd_checkpoint_hari",(route) => route.fulfill({ json:{
        sekarang:hari + "T02:00:00Z",tanggal:hari,boleh_catat:true,
        rute:{ outlet:[],tiba:[],pengecualian:"Tidak jalan" },catatan:[],lokasi:[],
      } }));
      await page.route("**/rpc/hrd_daftar_ambil",(route) => route.fulfill({ json:{
        hari_ini:hari,koreksi:true,lapor:true,
        daftar:Array.from({ length:jumlah },(_,i) => ({
          id:String(i+1),nomor:"PO-UJI-" + String(i+1).padStart(6,"0"),tanggal:i === 0 ? hari : i%2 ? "2026-12-21" : "2026-12-29",
          supplier:"Pemasok Uji",barang:[{ nama:"Bahan Uji",jumlah:2,satuan:"kg" }],tujuan:"00",antar_ke:"CK",
          status:i%2 ? "Terlewat" : "Tertunda",status_sistem:i%2 ? "Terlewat" : "Tertunda",
          tertunda_dari:i%2 ? null : "2026-12-21",boleh_lapor:i === 0,
        })),
      } }));
      await page.goto(checkpoint);
      const tabel = page.getByRole("table",{ name:"Ambil barang",exact:true });
      const nav = page.getByRole("navigation",{ name:"Pagination tabel",exact:true });
      await expect(tabel.getByRole("columnheader").nth(1)).toHaveText("Status");
      const baris = tabel.locator("tbody tr");
      await expect(baris).toHaveCount(25);
      const barisAwal = baris.first();
      const statusAwal = barisAwal.getByText("Tertunda dari 21/12/26",{ exact:true });
      await expect(statusAwal).toBeVisible();
      await expect(barisAwal.getByRole("button",{ name:/^Sudah diambil/ })).toBeVisible();
      if (page.viewportSize()!.width === 360) {
        const [status,aksi] = await Promise.all([statusAwal.boundingBox(),barisAwal.getByRole("cell").last().boundingBox()]);
        expect(status!.x + status!.width).toBeLessThanOrEqual(aksi!.x + 1);
      }
      await expect(tabel.getByText("Terlewat",{ exact:true }).first()).toBeVisible();
      const lebar = page.viewportSize()!.width;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      if (jumlah === 25) {
        await expect(nav).toHaveCount(0);
        await tabel.getByRole("columnheader",{ name:"Nomor",exact:true }).scrollIntoViewIfNeeded();
      } else {
        const halaman = Math.ceil(jumlah/25);
        await expect(nav.getByText("1 dari " + halaman,{ exact:true })).toBeVisible();
        await nav.scrollIntoViewIfNeeded();
        const kotak = await nav.boundingBox();
        expect(page.viewportSize()!.height - (kotak!.y + kotak!.height)).toBeGreaterThanOrEqual(15.5);
      }
      await bukti(page,page,info,"ambil-pagination-" + jumlah);
      if (jumlah > 25) {
        await nav.getByRole("button",{ name:"Halaman terakhir" }).click();
        await expect(baris).toHaveCount(jumlah%25);
        await expect(baris.last()).toContainText("PO-UJI-" + String(jumlah).padStart(6,"0"));
      }
    } finally {
      await page.context().close();
    }
  });
}
