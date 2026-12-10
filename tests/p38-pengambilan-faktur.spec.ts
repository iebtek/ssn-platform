import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { lampirkanNotaUji } from "./p14b-nota-fixture";
import { pilihTanggal } from "./pilih-tanggal";
import { klikAksiBilah } from "./bilah-aksi";

const faktur = "/central-kitchen/faktur-pembelian/";
const pesanan = "/central-kitchen/purchase-order/";
type HasilSimpan = { id: string; nomor: string; status: string };
type Jadwal = { hari: number[]; pengecualian: Record<string, string> };
type Pengambilan = { id: string; status: string; antar_ke: string; catatan: string };

function tanggalRute(jadwal: Jadwal, aktif = true) {
  const tanggal = new Date(hariProduksi + "T00:00:00Z");
  for (let i = 0; i < 35; i++) {
    const iso = tanggal.toISOString().slice(0, 10);
    const pengecualian = jadwal.pengecualian[iso];
    const tersedia = pengecualian === "Tambah rute" ||
      (!pengecualian && jadwal.hari.includes(tanggal.getUTCDay() || 7));
    if (tersedia === aktif) return iso;
    tanggal.setUTCDate(tanggal.getUTCDate() + 1);
  }
  throw Error("Fixture memerlukan hari rute aktif.");
}

async function gambar(layar: Locator | Page, info: TestInfo, nama: string) {
  if (process.env.P38_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p38";
  await mkdir(folder, { recursive: true });
  await layar.screenshot({ path: folder + "/" + nama + "-" + info.project.use.viewport?.width + ".png", animations: "disabled" });
}

test("P38 · Faktur ke Ambil barang, laporan gagal, dan konfirmasi Purchasing", async ({ browser }, info) => {
  const kode = randomUUID().slice(0, 8);
  const [owner, purchasing, logistik] = await Promise.all([
    sesiUji("qa-p38-owner-" + kode, "owner", true),
    sesiUji("qa-p38-purchasing-" + kode, "purchasing", true),
    sesiUji("qa-p38-logistik-" + kode, "logistik", true),
  ]);
  const admin = aksesProduksi(owner.access_token);
  const pembuat = aksesProduksi(purchasing.access_token);
  const petugas = aksesProduksi(logistik.access_token);
  const nama = "Tepung Uji " + kode;
  const supplier = "Pemasok Uji " + kode;
  const [barang, pemasok, jadwal] = await Promise.all([
    admin.rpc<string>("ck_simpan_bahan", { nama, sku: "P38-" + kode, satuan: [{ satuan:"kg", konversi_ke_dasar:1 }] }),
    admin.rpc<string>("ck_simpan_supplier", { nama:supplier, telepon:"uji" }),
    pembuat.rpc<Jadwal>("hrd_pengambilan_faktur", {}),
  ]);
  const po = await admin.rpc<HasilSimpan>("ck_simpan_po", { tanggal:hariProduksi, supplier_id:pemasok,
    baris:[{ bahan_id:barang, satuan:"kg", qty:5, harga_satuan:1000 }] });
  const page = await browser.newPage({ ...info.project.use, storageState:storageUji(purchasing) });
  try {
    await page.addInitScript(() => localStorage.setItem("ssn-theme","light"));
    await page.route("**/functions/v1/nota-baca", (r) => r.fulfill({ json:{} }));
    const ambil = page.getByRole("region",{ name:"Pengambilan barang", exact:true });
    const tombol = (nama: string) => page.getByRole("button",{ name:nama, exact:true });
    const [muatPO] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/rest/v1/ck_purchase_order?") && r.ok()),
      page.goto(pesanan + "?id=" + po.id),
    ]);
    expect(muatPO.ok()).toBe(true);
    await expect(page.getByRole("heading", { name:/Purchase Order/ })).toBeVisible();
    await expect(ambil).toHaveCount(0);

    await page.goto(faktur + "?po=" + po.id);
    const sakelar = ambil.getByRole("switch", { name:"Diambil tim Logistik" });
    await expect(sakelar).not.toBeChecked();
    await sakelar.click();
    const kemarin = new Date(hariProduksi + "T00:00:00Z");
    kemarin.setUTCDate(kemarin.getUTCDate()-1);
    await pilihTanggal(page,kemarin.toISOString().slice(0,10),"Ambil kapan");
    await expect(ambil.getByRole("alert")).toHaveText("Tanggal pengambilan sudah lewat. Pilih hari rute mulai hari ini.");
    await pilihTanggal(page,tanggalRute(jadwal,false),"Ambil kapan");
    await expect(ambil.getByRole("alert")).toHaveText("Pilih tanggal hari rute Logistik.");
    await pilihTanggal(page,tanggalRute(jadwal),"Ambil kapan");
    await expect(ambil.getByRole("alert")).toHaveCount(0);
    await ambil.getByRole("combobox", { name:"Diantar ke" }).click();
    await expect(page.getByRole("option", { name:"Alamat lain…" })).toBeVisible();
    await gambar(page,info,"fakturAmbil");
    await page.getByRole("option", { name:"Alamat lain…" }).click();
    const alamat = ambil.getByLabel("Alamat tujuan (wajib)");
    const tujuan = "Gudang Uji " + kode;
    await ambil.getByLabel("Catatan untuk Logistik").fill("Ambil di pintu samping");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    const baris = page.getByRole("table",{ name:"Penerimaan Faktur" }).getByTestId("baris-barang").filter({hasText:nama});
    await baris.getByLabel("Diterima",{ exact:true }).fill("2");
    await lampirkanNotaUji(page);
    await klikAksiBilah(page,"Simpan Draf");
    await expect(page.getByRole("alert").filter({ hasText:"Isi alamat tujuan pengambilan." })).toHaveCount(1);
    await alamat.fill(tujuan);
    await gambar(ambil,info,"fakturAlamat");

    const muatUlang = "**/rpc/hrd_pengambilan_faktur";
    const tahan = Promise.withResolvers<void>();
    await page.route(muatUlang, async (route) => { await tahan.promise; await route.continue(); }, { times:1 });
    const permintaan = page.waitForRequest(muatUlang);
    async function visibilitas(tersembunyi: boolean) {
      await page.evaluate((hidden) => {
        Object.defineProperty(document,"hidden",{ value:hidden,configurable:true });
        document.dispatchEvent(new Event("visibilitychange"));
      },tersembunyi);
    }
    try {
      await visibilitas(true);
      await page.clock.setFixedTime(Date.now()+61_000);
      await visibilitas(false);
      await permintaan;
      await klikAksiBilah(page,"Simpan Draf");
      await expect(page.getByRole("alert").filter({ hasText:"Tunggu pengaturan rute dimuat sebelum menyimpan." })).toHaveCount(1);
    } finally { tahan.resolve(); }
    await expect(alamat).toHaveValue(tujuan);

    const responsSimpan = () => page.waitForResponse((r) => r.url().endsWith("/rpc/ck_simpan_faktur") && r.request().method() === "POST");
    const [responsDraf] = await Promise.all([responsSimpan(),klikAksiBilah(page,"Simpan Draf")]);
    expect(responsDraf.ok()).toBe(true);
    const draf = await responsDraf.json() as HasilSimpan;
    expect(draf.status).toBe("Draf");
    expect(responsDraf.request().postDataJSON().data.pengambilan).toMatchObject({ tujuan:"lain",alamat:tujuan });
    await expect(ambil.getByText(tujuan,{exact:true})).toBeVisible();
    const daftar = () => petugas.rpc<{ daftar: Pengambilan[] }>("hrd_daftar_ambil", {});
    expect((await daftar()).daftar.some((item) => item.id === draf.id)).toBe(false);

    await klikAksiBilah(page,"Ubah");
    await alamat.fill("Alamat perubahan yang dibatalkan");
    await klikAksiBilah(page,"Batal");
    await page.getByRole("alertdialog",{ name:"Buang perubahan?" }).getByRole("button",{ name:"Buang", exact:true }).click();
    await expect(ambil.getByText(tujuan,{exact:true})).toBeVisible();

    const simpan = responsSimpan();
    await tombol("Simpan Final").click();
    await tombol("Ya, Simpan").click();
    const respons = await simpan;
    const hasil = await respons.json() as HasilSimpan;
    expect(respons.ok()).toBe(true);
    expect(hasil.status).toBe("Diterima");
    expect(hasil.id).toBe(draf.id);
    expect(respons.request().postDataJSON().data).not.toHaveProperty("pengambilan");
    await expect(ambil.getByText(tujuan,{exact:true})).toBeVisible();

    const log = await browser.newPage({ ...info.project.use, storageState:storageUji(logistik) });
    try {
      await log.addInitScript(() => localStorage.setItem("ssn-theme","light"));
      await log.goto("/head-office/ambil-barang/");
      await log.getByRole("searchbox",{ name:"Cari faktur atau supplier" }).fill(hasil.nomor);
      const tabel = log.getByRole("table",{ name:"Ambil barang", exact:true });
      await expect(tabel.getByRole("columnheader").nth(1)).toHaveText("Status");
      const barisAmbil = tabel.getByRole("row").filter({hasText:hasil.nomor});
      await expect(barisAmbil.getByRole("cell",{ name:"Menunggu", exact:true })).toBeVisible();
      await expect(barisAmbil.getByRole("cell",{ name:tujuan })).toBeVisible();
      if (info.project.use.viewport?.width === 360) {
        const status = await barisAmbil.getByText("Menunggu",{exact:true}).boundingBox();
        const aksi = await barisAmbil.getByRole("cell").last().boundingBox();
        expect(status!.x + status!.width).toBeLessThanOrEqual(aksi!.x + 1);
      }
      await gambar(log,info,"ambil");
      await barisAmbil.getByRole("button",{ name:"Tidak bisa diambil "+hasil.nomor, exact:true }).click();
      const laporan = log.getByRole("dialog",{name:"Tidak bisa diambil · "+hasil.nomor});
      await laporan.getByRole("radio",{ name:"Barang belum siap", exact:true }).click();
      await laporan.getByLabel("Keterangan").fill("Barang siap besok");
      if (tanggalRute(jadwal) !== hariProduksi) await laporan.getByRole("checkbox").check();
      const foto = { name:"bukti.png", mimeType:"image/png", buffer:Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };
      await laporan.getByLabel("Foto bukti",{ exact:true }).setInputFiles(foto);
      const kirimLaporan = laporan.getByRole("button",{ name:"Kirim laporan", exact:true });
      await expect(kirimLaporan).toBeEnabled();
      await gambar(laporan,info,"ambilTidak");
      const [lapor] = await Promise.all([log.waitForResponse("**/rpc/hrd_lapor_ambil"),kirimLaporan.click()]);
      expect(lapor.ok()).toBe(true);
      await expect(barisAmbil.getByRole("cell",{ name:"Menunggu konfirmasi", exact:true })).toBeVisible();
    } finally { await log.context().close(); }

    await page.getByRole("button",{ name:/^Pengumuman/ }).click();
    await page.getByRole("link", { name:/Tidak bisa diambil.*Konfirmasi laporan/ }).click();
    await expect(page).toHaveURL((url) => url.pathname === faktur && url.searchParams.get("id") === hasil.id);
    await ambil.getByRole("button",{ name:"Konfirmasi Tidak bisa diambil", exact:true }).click();
    const dialog = page.getByRole("dialog",{ name:"Konfirmasi · " + hasil.nomor });
    await expect(dialog.getByText(supplier,{ exact:true })).toBeVisible();
    await expect(dialog.getByText(nama,{ exact:true })).toBeVisible();
    await expect(dialog.getByText("Barang belum siap",{ exact:true })).toBeVisible();
    await expect(dialog.getByText("Barang siap besok",{ exact:true })).toBeVisible();
    await dialog.getByRole("button",{ name:"Siapkan foto bukti", exact:true }).click();
    await expect(dialog.getByRole("link",{ name:"Buka foto bukti", exact:true })).toBeVisible();
    await gambar(dialog,info,"fakturKonf");
    const tungguHasil = Promise.withResolvers<void>();
    await page.route(muatUlang, async (route) => { await tungguHasil.promise; await route.continue(); }, { times:1 });
    try {
      await dialog.getByRole("button",{ name:"Terima", exact:true }).click();
      await expect(page.getByRole("status").filter({hasText:"Konfirmasi pengambilan tersimpan."})).toHaveCount(1);
      await expect(ambil.getByRole("button",{ name:"Konfirmasi Tidak bisa diambil", exact:true })).toHaveCount(0);
    } finally { tungguHasil.resolve(); }
    await expect(ambil.getByText(tujuan,{exact:true})).toBeVisible();
    expect((await daftar()).daftar.find((item) => item.id === hasil.id)?.status).toBe("Dikecualikan");
    if (process.env.P38_GAMBAR === "1" && info.project.name.startsWith("chromium")) {
      const pengelola = await browser.newPage({ ...info.project.use,storageState:storageUji(owner) });
      try {
        await pengelola.addInitScript(() => localStorage.setItem("ssn-theme","light"));
        await pengelola.goto("/head-office/ambil-barang/");
        await pengelola.getByRole("searchbox",{ name:"Cari faktur atau supplier" }).fill(hasil.nomor);
        await pengelola.getByRole("button",{ name:"Koreksi "+hasil.nomor,exact:true }).click();
        await gambar(pengelola.getByRole("dialog",{ name:"Koreksi · "+hasil.nomor }),info,"ambilKoreksi");
      } finally { await pengelola.context().close(); }
    }
  } finally { await page.context().close(); }
});

test("P38 · Final tetap berhasil saat rute dibatalkan, Purchasing menjadwal ulang", async ({ browser }, info) => {
  const kode = randomUUID().slice(0,8);
  const [owner,purchasing,inventory] = await Promise.all([
    sesiUji("qa-p38-jadwal-owner-"+kode,"owner",true),
    sesiUji("qa-p38-jadwal-purchasing-"+kode,"purchasing",true),
    sesiUji("qa-p38-jadwal-inventory-"+kode,"inventory",true),
  ]);
  const admin = aksesProduksi(owner.access_token);
  const pembuat = aksesProduksi(purchasing.access_token);
  const penerima = aksesProduksi(inventory.access_token);
  const [barang,supplier,jadwal] = await Promise.all([
    admin.rpc<string>("ck_simpan_bahan",{nama:"Tepung Jadwal "+kode,sku:"P38-J-"+kode,satuan:[{satuan:"kg",konversi_ke_dasar:1}]}),
    admin.rpc<string>("ck_simpan_supplier",{nama:"Pemasok Jadwal "+kode,telepon:"uji"}),
    pembuat.rpc<Jadwal>("hrd_pengambilan_faktur",{}),
  ]);
  const awal = new Date(hariProduksi+"T00:00:00Z");
  const profil = ["chromium-360","chromium-1280","webkit-360"].indexOf(info.project.name);
  awal.setUTCDate(awal.getUTCDate()+28+Math.max(0,profil)*7);
  while (!jadwal.hari.includes(awal.getUTCDay() || 7) || jadwal.pengecualian[awal.toISOString().slice(0,10)]) {
    awal.setUTCDate(awal.getUTCDate()+1);
  }
  const tanggalBatal = awal.toISOString().slice(0,10);
  const payload = {tanggal:hariProduksi,supplier_id:supplier,baris:[{bahan_id:barang,satuan:"kg",qty:2,harga_satuan:1000}]};
  const draf = await pembuat.rpc<HasilSimpan>("ck_simpan_faktur",{...payload,draf:true,pengambilan:{tanggal:tanggalBatal,tujuan:"00"}});
  const rute = await admin.permintaan("rpc/hrd_simpan_rute",{mode:"pengecualian",tanggal:tanggalBatal,jenis:"Tidak jalan"});
  expect(rute.ok).toBe(true);
  const page = await browser.newPage({...info.project.use,storageState:storageUji(purchasing)});
  try {
    const simpan = await penerima.rpc<HasilSimpan>("ck_simpan_faktur",{...payload,id:draf.id});
    expect(simpan).toMatchObject({id:draf.id,nomor:draf.nomor,status:"Diterima"});
    await page.goto(faktur+"?id="+draf.id);
    const bagian = page.getByRole("region",{name:"Pengambilan barang",exact:true});
    await expect(bagian.getByText("Jadwal pengambilan perlu diatur ulang.",{exact:true})).toBeVisible();
    await pilihTanggal(page,tanggalRute(jadwal),"Tanggal ambil baru");
    const [jadwalkan] = await Promise.all([page.waitForResponse("**/rpc/hrd_jadwalkan_ulang_ambil"),
      bagian.getByRole("button",{name:"Simpan tanggal",exact:true}).click()]);
    expect(jadwalkan.ok()).toBe(true);
    await expect(page.getByText("Tanggal pengambilan diperbarui.",{exact:true})).toBeVisible();
    await expect(bagian.getByText("Jadwal pengambilan perlu diatur ulang.",{exact:true})).toHaveCount(0);
    await expect(page.getByRole("textbox",{name:"Nomor dokumen",exact:true})).toHaveValue(draf.nomor);
  } finally {
    await page.context().close();
    const hapus = await admin.permintaan("rpc/hrd_simpan_rute",{mode:"pengecualian",tanggal:tanggalBatal,aksi:"hapus"});
    expect(hapus.ok).toBe(true);
  }
});
