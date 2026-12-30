import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page, type Route } from "@playwright/test";
import { sesiUji, storagePeran } from "./local-auth.mjs";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { ukurBilah } from "./p14z-bilah";

const alamat = "/outlet/purchase-order/";
const id = "176b0000-0000-4000-8000-000000000001";
const pemasokId = "176b0000-0000-4000-8000-000000000002";
const bahanId = "176b0000-0000-4000-8000-000000000003";
const satuanId = "176b0000-0000-4000-8000-000000000004";
const nomor = "PO-01-2612-001";
const supplier = { id:pemasokId,nama:"Supplier Sintetis",status:"aktif",sumber:"supplier_luar",kota:null,telepon:null,
  termin_hari:null,ada_metode_bayar:false };
const sistem = { ...supplier,id:"CK",nama:"Central Kitchen",sumber:"CK" };
const pilihan = [{ id:"01",nama:"Outlet Uji Satu",aktif:true,status:"Buka" },{ id:"02",nama:"Outlet Uji Dua",aktif:true,status:"Buka" }];
const asal = { id,nomor,tanggal:"2026-12-28",outlet_id:"01",outlet_nama:pilihan[0].nama,sumber:"supplier_luar",
  supplier_id:pemasokId,supplier_nama:supplier.nama,total:2000,status:"Draf",revisi:1,catatan:"",
  pencatat:"Purchasing Uji",alasan_void:null as string | null,riwayat:[],barang:["Tepung Sintetis"],total_barang:1,
  baris:[{ id:"baris-uji",bahan_id:bahanId,nama:"Tepung Sintetis",satuan:"kg",konversi:1,qty:2,
    harga_satuan:1000,subtotal:2000,alasan_harga:null }] };
const bahan = { id:bahanId,nama:"Tepung Sintetis",sku:"TEP-UJI",
  satuan:[{ id:satuanId,nama:"kg",sku:"TEP-KG",faktor:1,harga_luar:1000,harga_ck:1500,alasan_harga:null }] };
const tombol = (p: Page,nama: string) => p.getByRole("button",{ name:nama,exact:true });
const pagination = (p: Page) => p.getByRole("navigation",{ name:"Pagination tabel" });
const tabel = (p: Page) => p.getByRole("table",{ name:"Purchase Order",exact:true });
const rpc = (p: Page,nama: string,handler: (r: Route) => Promise<void>) => p.route("**/rest/v1/rpc/"+nama,handler);
const json = (p: Page,nama: string,data: unknown) => rpc(p,nama,(r) => r.fulfill({ json:data }));

async function pasang(p: Page, status = "Draf", jumlah = 1) {
  const width = p.viewportSize()!.width;
  await p.setViewportSize({ width,height:width===360 ? 800 : 720 });
  await p.addInitScript(() => {
    localStorage.setItem("ssn-outlet-aktif","semua");
    localStorage.setItem("ssn-theme","light");
  });
  await json(p,"outlet_pilihan",{ mode:"semua",outlet_id:null,pilihan });
  await json(p,"outlet_opsi_po",{ supplier:[sistem,supplier],bahan:[bahan] });
  await json(p,"outlet_pengambilan_po",{ boleh_atur:true,boleh_putus:true,tanggal_otomatis:"2026-12-28",
    hari_ini:"2026-12-28",hari:[1],tujuan:pilihan,pengecualian:{},pengambilan:null });
  const dok = { ...asal,status };
  await rpc(p,"outlet_detail_po",(r) => r.fulfill({ json:dok }));
  await rpc(p,"outlet_daftar_po",(r) => {
    const q = r.request().postDataJSON().data;
    const ada = !q.cari || "tepung sintetis supplier sintetis".includes(q.cari.toLowerCase());
    const daftar = ada ? Array.from({ length:jumlah },(_,i) => ({
      ...dok,id:i ? "po-uji-"+i : id,nomor:i ? "PO-01-2612-"+String(i+1).padStart(3,"0") : nomor,
    })) : [];
    return r.fulfill({ json:{ daftar,total:daftar.length,status:{ [dok.status]:daftar.length } } });
  });
  return dok;
}

async function pilih(p: Page,label: string, opsi: string | RegExp) {
  await p.getByRole("button", { name: new RegExp("^" + label + "(?::|$)") }).click();
  await p.getByRole("option",{ name:opsi }).click();
}
async function bukti(p: Page,nama: string) {
  if (!process.env.P176B_GAMBAR || !test.info().project.name.startsWith("chromium")) return;
  const dir = "docs/modul/outlet/qa-screenshot/p176-b";
  await mkdir(dir,{ recursive:true });
  await p.screenshot({ path:dir+"/"+nama+"-"+p.viewportSize()!.width+".png",animations:"disabled",
    scale:"css",mask:[p.getByRole("button",{ name:/Menu akun/ })],maskColor:"#888888" });
}

test.describe("PO Outlet sebagai Owner",() => {
  test.use({ storageState:async ({},pakai) => pakai(await storagePeran("owner")) });

  test("daftar tabel geser, ambang pagination dan posisi seperti Supplier",async ({ page }) => {
    await pasang(page,"Draf",25);
    await page.goto(alamat);
    await expect(tabel(page).getByText(nomor,{ exact:true })).toBeVisible();
    await expect(pagination(page)).toHaveCount(0);
    await expect(tabel(page).getByRole("columnheader",{ name:"Outlet" })).toHaveCount(1);
    await expect(tabel(page).getByRole("columnheader").nth(-2)).toHaveText("Status");
    await expect(tabel(page).getByRole("columnheader").last()).toHaveText("Aksi");
    await expect(tabel(page).getByText(nomor,{ exact:true }).locator("a")).toHaveCount(0);
    await expect(tabel(page).getByRole("button",{ name:"Aksi "+nomor })).toBeInViewport();
    await tabel(page).locator("..").evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(tabel(page).getByText(nomor,{ exact:true })).toBeInViewport();
    await expect(tabel(page).getByRole("button",{ name:"Aksi "+nomor })).toBeInViewport();
    await page.getByRole("searchbox",{ name:"Cari dokumen" }).fill("tidak ada");
    await expect(tabel(page)).toContainText("Tidak ada hasil yang cocok");
    await page.getByRole("searchbox",{ name:"Cari dokumen" }).clear();
    await page.unroute("**/rest/v1/rpc/outlet_daftar_po");
    await pasang(page,"Draf",26);
    await page.reload();
    await expect(pagination(page)).toBeVisible();
    const posisi = async (nama: string) => {
      const main = page.getByRole("main");
      return Promise.all([
        main.getByRole("heading",{ level:1 }).boundingBox(),
        main.getByRole("searchbox",{ name:/Cari/ }).boundingBox(),
        main.getByRole("table",{ name:nama }).boundingBox(),pagination(page).boundingBox(),
      ]);
    };
    const po = await posisi("Purchase Order");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await bukti(page,"daftar-terang");
    await page.locator("html").evaluate((el) => el.classList.add("dark"));
    await bukti(page,"daftar-gelap");
    await json(page,"outlet_daftar_supplier",Array.from({ length:26 },(_,i) => ({
      ...supplier,id:String(i),nama:"Supplier Sintetis "+i,
    })));
    await page.goto("/outlet/supplier/");
    await expect(pagination(page)).toBeVisible();
    const supplierBox = await posisi("Supplier");
    expect(Math.abs(po[0]!.x-supplierBox[0]!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(po[1]!.y-supplierBox[1]!.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(po[2]!.y-supplierBox[2]!.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(po[3]!.y-supplierBox[3]!.y)).toBeLessThanOrEqual(2);
  });

  test("tujuan wajib, ganti outlet mengosongkan barang, navbar independen dan Draf tidak bisa dicetak",async ({ page }) => {
    const dok = await pasang(page);
    let simpan: { outlet_id: string; final: boolean; baris: unknown[] } | undefined;
    await rpc(page,"outlet_simpan_po",(r) => {
      simpan = r.request().postDataJSON().data;
      dok.outlet_id = simpan!.outlet_id;
      dok.baris = [];
      return r.fulfill({ json:{ id,nomor,status:"Draf",revisi:1 } });
    });
    await page.goto(alamat);
    await page.locator("main header").getByRole("button",{ name:"Buat dokumen" }).click();
    await tombol(page,"Simpan Draf").click();
    await expect(page.getByText("Pilih outlet tujuan.",{ exact:true })).toBeVisible();
    await pilih(page,"Outlet tujuan",/Outlet Uji Satu/);
    await pilih(page,"Supplier","Supplier Sintetis");
    const saklar = page.getByRole("switch",{ name:"Diambil tim Logistik" });
    await saklar.click();
    await expect(page.getByRole("combobox",{ name:"Diantar ke" })).toContainText("Outlet Uji Satu");
    await saklar.click();
    await tombol(page,"Atur Barang").click();
    const dialog = page.getByRole("dialog",{ name:"Atur Barang" });
    await dialog.getByRole("searchbox",{ name:"Cari atur barang" }).fill("TEP-KG");
    await expect(dialog.getByRole("columnheader",{ name:"SKU" })).toHaveCount(0);
    await dialog.getByRole("checkbox",{ name:"Pilih Tepung Sintetis" }).check();
    await dialog.getByRole("button",{ name:"Terapkan (1)",exact:true }).click();
    await page.getByRole("textbox",{ name:"Jumlah Tepung Sintetis" }).fill("2");
    await expect(page.locator("[data-angka-bilah]")).toContainText("2.000");
    await ukurBilah(page.locator("[data-bilah-aksi]"));
    await bukti(page,"form-terang");
    await pilih(page,"Outlet tujuan",/Outlet Uji Dua/);
    await page.getByRole("dialog",{ name:"Ganti outlet tujuan?" }).getByRole("button",{ name:"Ganti outlet" }).click();
    await expect(page.getByRole("table",{ name:"Barang Dipesan" })).toContainText("Belum ada barang");
    await page.evaluate(() => {
      localStorage.setItem("ssn-outlet-aktif","01");
      window.dispatchEvent(new Event("ssn-outlet-aktif"));
    });
    await expect(page.getByRole("button",{ name:/^Outlet tujuan(?::|$)/ })).toContainText("Outlet Uji Dua");
    await tombol(page,"Simpan Draf").click();
    await expect(page.getByText(/tersimpan di luar filter/)).toHaveCount(1);
    expect(simpan).toMatchObject({ outlet_id:"02",final:false,baris:[] });
    await expect(tombol(page,"Cetak")).toHaveCount(0);
    await expect(page.locator(".po-cetak")).toHaveCount(0);
    await tombol(page,"Ubah").click();
    await page.getByRole("textbox",{ name:"Catatan" }).fill("Catatan uji");
    await tombol(page,"Batal").click();
    await expect(page.getByRole("alertdialog",{ name:"Buang perubahan?" })).toBeVisible();
    await tombol(page,"Buang").click();
    await expect(page.getByRole("textbox",{ name:"Catatan" })).toBeDisabled();
  });

  test("konfirmasi Final dan Void mengubah aksi sesuai status",async ({ page }) => {
    const dok = await pasang(page);
    await rpc(page,"outlet_simpan_po",(r) => {
      expect(r.request().postDataJSON().data).toMatchObject({ id,final:true,revisi:1 });
      dok.status = "Menunggu";
      dok.revisi = 2;
      return r.fulfill({ json:{ id,nomor,status:dok.status,revisi:dok.revisi } });
    });
    await rpc(page,"outlet_void_po",(r) => {
      expect(r.request().postDataJSON().data).toMatchObject({ id,revisi:2,alasan:"Pembatalan sintetis" });
      dok.status = "Void";
      dok.revisi = 3;
      dok.alasan_void = "Pembatalan sintetis";
      return r.fulfill({ status:204 });
    });
    await page.goto(alamat+"?id="+id);
    await tombol(page,"Simpan Final").click();
    const final = page.getByRole("dialog",{ name:"Simpan Final Purchase Order" });
    await final.getByRole("button",{ name:"Simpan Final",exact:true }).click();
    await expect(tombol(page,"Cetak")).toBeVisible();
    await expect(tombol(page,"Ubah")).toHaveCount(0);
    const lainnya = tombol(page,"Lainnya");
    if (await lainnya.isVisible()) {
      await lainnya.click();
      await page.getByRole("menuitem",{ name:"Void",exact:true }).click();
    } else await tombol(page,"Void").click();
    const dialog = page.getByRole("alertdialog",{ name:"Void Purchase Order?" });
    await expect(dialog.getByRole("button",{ name:"Void",exact:true })).toBeDisabled();
    await dialog.getByRole("textbox",{ name:"Alasan Void" }).fill("Pembatalan sintetis");
    await dialog.getByRole("button",{ name:"Void",exact:true }).click();
    await expect(page.getByText("Alasan Void · Pembatalan sintetis",{ exact:true })).toBeVisible();
    await expect(tombol(page,"Cetak")).toBeVisible();
    await expect(tombol(page,"Kirim WhatsApp")).toHaveCount(0);
  });

  test("detail menampilkan status Pengambilan terpisah dan tautan tugas Outlet",async ({ page }) => {
    await pasang(page,"Menunggu");
    await page.unroute("**/rest/v1/rpc/outlet_pengambilan_po");
    await json(page,"outlet_pengambilan_po",{ boleh_atur:false,boleh_putus:true,tanggal_otomatis:"2026-12-28",
      hari_ini:"2026-12-28",hari:[1],tujuan:pilihan,pengecualian:{},pengambilan:{
        id,po_outlet_id:id,versi_alur:2,status:"Dalam perjalanan",tanggal:"2026-12-28",mode:"otomatis",
        tujuan:"01",alamat:null,catatan:"Serahkan ke Inventory",barang:[],
      } });
    await page.goto(alamat+"?id="+id);
    const kartu = page.getByRole("region",{ name:"Pengambilan barang" });
    await expect(page.locator("[data-kepala-detail]").getByText("Menunggu",{ exact:true })).toBeVisible();
    await expect(kartu.getByText("Dalam perjalanan",{ exact:true })).toBeVisible();
    await expect(kartu.getByRole("link",{ name:"Lihat tugas" })).toHaveAttribute("href",
      "/head-office/pengantaran-barang/?id="+id);
    await kartu.evaluate((el) => el.scrollIntoView({ block:"start" }));
    await bukti(page,"pengambilan-terang");
  });

  test("detail baca memakai snapshot supplier_nama yang sama dengan cetak",async ({ page }) => {
    await pasang(page,"Menunggu");
    await page.unroute("**/rest/v1/rpc/outlet_opsi_po");
    await json(page,"outlet_opsi_po",{ supplier:[sistem,{ ...supplier,nama:"Supplier Nama Baru" }],bahan:[bahan] });
    await page.goto(alamat+"?id="+id);
    await expect(page.getByText(supplier.nama,{ exact:true }).first()).toBeVisible();
    await expect(page.getByText("Supplier Nama Baru",{ exact:true })).toHaveCount(0);
    await expect(page.locator(".po-cetak")).toContainText(supplier.nama);
    await expect(page.locator(".po-cetak")).not.toContainText("Supplier Nama Baru");
  });

  test("filter riwayat memuat pemasok historis tetapi form PO baru tidak menawarkannya",async ({ page }) => {
    const lama = { ...supplier,id:"176b0000-0000-4000-8000-000000000099",nama:"Supplier Historis",status:"nonaktif" };
    let saringan: string[] = [];
    await pasang(page,"Menunggu");
    await page.unroute("**/rest/v1/rpc/outlet_opsi_po");
    await page.unroute("**/rest/v1/rpc/outlet_daftar_po");
    await json(page,"outlet_opsi_po",{ supplier:[sistem,supplier],supplier_filter:[sistem,supplier,lama],bahan:[bahan] });
    await rpc(page,"outlet_daftar_po",(r) => {
      const q = r.request().postDataJSON().data;
      saringan = q.supplier;
      return r.fulfill({ json:{ daftar:[{ ...asal,status:"Menunggu",supplier_id:lama.id,supplier_nama:lama.nama }],
        total:1,status:{ Menunggu:1 } } });
    });
    await page.goto(alamat);
    await page.getByRole("button",{ name:/^Filter Supplier/ }).click();
    await page.getByRole("option",{ name:lama.nama }).click();
    await page.keyboard.press("Escape");
    await expect.poll(() => saringan).toEqual([lama.id]);
    await page.locator("main header").getByRole("button",{ name:"Buat dokumen" }).click();
    await pilih(page,"Outlet tujuan",/Outlet Uji Satu/);
    await page.getByRole("button",{ name:/^Supplier(?::|$)/ }).click();
    await expect(page.getByRole("option",{ name:supplier.nama })).toBeVisible();
    await expect(page.getByRole("option",{ name:lama.nama })).toHaveCount(0);
  });
});

test.describe("PO Outlet sebagai Finance",() => {
  test.use({ storageState:async ({},pakai) => pakai(await storagePeran("finance")) });
  test("Final pemasok luar bisa dikirim dan dicetak, Void bisa dicetak, Draf tanpa keluaran",async ({ page }) => {
    const dok = await pasang(page,"Menunggu");
    await json(page,"outlet_izin_kirim_po","62"+String(0).repeat(10));
    await page.goto(alamat+"?id="+id);
    await expect(tombol(page,"Cetak")).toBeVisible();
    await expect(page.locator(".po-cetak")).toContainText(/Seblak Ngambek/i);
    await expect(tombol(page,"Void")).toHaveCount(0);
    await expect(tombol(page,"Ubah")).toHaveCount(0);
    await tombol(page,"Kirim WhatsApp").click();
    await expect(page.getByRole("dialog",{ name:/Kirim .* ke WhatsApp/ })).toBeVisible();
    dok.status = "Void";
    dok.alasan_void = "Uji pembatalan";
    await page.reload();
    await expect(tombol(page,"Cetak")).toBeVisible();
    await expect(page.getByText("Alasan Void · Uji pembatalan",{ exact:true })).toBeVisible();
    await expect(tombol(page,"Kirim WhatsApp")).toHaveCount(0);
    await bukti(page,"void-terang");
    await page.emulateMedia({ media:"print" });
    await expect(page.locator(".po-cetak").getByRole("img",{ name:"Logo Seblak Ngambek" })).toBeVisible();
    if (test.info().project.name.startsWith("chromium")) {
      const pdf = (await page.pdf({ preferCSSPageSize:true })).toString("latin1");
      const ukuran = pdf.match(/\/MediaBox\s*\[0\s+0\s+([\d.]+)\s+([\d.]+)\]/);
      expect(Number(ukuran?.[1])).toBeCloseTo(595,0);
      expect(Number(ukuran?.[2])).toBeCloseTo(842,0);
    }
    await page.emulateMedia({ media:"screen" });
    dok.status = "Draf";
    dok.alasan_void = null;
    await page.reload();
    await expect(page.getByRole("heading",{ level:1 })).toContainText("Purchase Order");
    await expect(tombol(page,"Cetak")).toHaveCount(0);
    await expect(page.locator(".po-cetak")).toHaveCount(0);
    await expect(tombol(page,"Simpan Final")).toHaveCount(0);
  });
});

test.describe("Alasan penahan hapus",() => {
  test.use({ storageState:async ({},pakai) => pakai(await storagePeran("owner")) });
  for (const master of ["supplier","bahan-baku"]) test(master+" menampilkan nomor PO Outlet dan tautan yang benar",async ({ page }) => {
    await pasang(page);
    const nama = master==="supplier" ? supplier.nama : bahan.nama;
    await json(page,"outlet_daftar_supplier",[supplier]);
    await json(page,"outlet_daftar_bahan",[{ ...bahan,status:"aktif",outlet:[],satuan:[{
      id:satuanId,satuan:"kg",status:"aktif",konversi_ke_dasar:1,harga_beli:1000,sku:null,
    }] }]);
    await json(page,"outlet_pilihan_ck",[]);
    await rpc(page,master==="supplier" ? "outlet_hapus_supplier" : "outlet_hapus_bahan",(r) => r.fulfill({
      status:400,json:{ code:"P0001",message:"MASIH_DIPAKAI",details:JSON.stringify([{ jenis:"PO Outlet",id,nomor }]) },
    }));
    await page.goto("/outlet/"+master+"/");
    const baris = page.getByRole("row").filter({ hasText:nama });
    const menu = baris.getByRole("button",{ name:/^Aksi / });
    const hapus = baris.getByRole("button",{ name:/^Hapus / });
    await expect(menu.or(hapus)).toBeVisible();
    if (await menu.count()) {
      await menu.click();
      await page.getByRole("menuitem",{ name:"Hapus",exact:true }).click();
    } else await hapus.click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button",{ name:"Ya, hapus",exact:true }).click();
    await expect(dialog.getByText("PO Outlet Draf "+nomor,{ exact:true })).toBeVisible();
    await expect(dialog.getByRole("link",{ name:"Buka PO Outlet" })).toHaveAttribute("href",alamat+"?id="+id);
  });
});

test("RPC paralel memakai nomor unik dan ketukan ganda menghasilkan satu Draf",async () => {
  const akun = await sesiUji("qa-p176b-paralel-"+randomUUID().slice(0,8),"purchasing",true);
  const api = aksesProduksi(akun.access_token);
  const dasar = { outlet_id:"01",tanggal:hariProduksi,sumber:"CK",final:false,baris:[] };
  const permintaan = randomUUID();
  const hasil = await Promise.all([permintaan,permintaan,randomUUID()].map((kunci) =>
    api.rpc<{ id:string; revisi:number; nomor:string }>("outlet_simpan_po",{ ...dasar,permintaan:kunci })));
  try {
    expect(hasil[0]).toEqual(hasil[1]);
    expect(hasil[0].nomor).not.toBe(hasil[2].nomor);
    const revisi = await Promise.all([
      api.permintaan("rpc/outlet_simpan_po",{ ...dasar,...hasil[0],permintaan:randomUUID(),catatan:"A" }),
      api.permintaan("rpc/outlet_simpan_po",{ ...dasar,...hasil[0],permintaan:randomUUID(),catatan:"B" }),
    ]);
    expect(revisi.map((r) => r.ok).sort()).toEqual([false,true]);
    expect(await revisi.find((r) => !r.ok)!.json()).toMatchObject({ message:"PO sudah berubah. Muat ulang detail." });
  } finally {
    await Promise.all([hasil[0],hasil[2]].map(async (item) => {
      const po = await api.rpc<{ id:string; revisi:number }>("outlet_detail_po",{ id:item.id });
      expect((await api.permintaan("rpc/outlet_hapus_po",{ id:po.id,revisi:po.revisi })).ok).toBe(true);
    }));
  }
});

for (const peran of ["crew","logistik"]) test(peran+" tidak dapat membuka tautan PO Outlet",async ({ browser, viewport }) => {
  const context = await browser.newContext({ storageState:await storagePeran(peran==="crew" ? "owner" : peran),viewport });
  try {
    const page = await context.newPage();
    if (peran==="crew") await json(page,"peran_saya","crew");
    let terbaca = false;
    await page.route("**/rest/v1/rpc/outlet_detail_po",(r) => { terbaca = true; return r.abort(); });
    await page.goto(alamat+"?id="+id);
    await expect(page.getByRole("heading",{ name:"Halaman ini bukan untuk peranmu" })).toBeVisible();
    expect(terbaca).toBe(false);
  } finally {
    await context.close();
  }
});
