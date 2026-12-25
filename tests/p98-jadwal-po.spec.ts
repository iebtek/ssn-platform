import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { klikAksiBilah } from "./bilah-aksi";
import { aksesProduksi } from "./fixture-produksi-db";
import { sesiUji, storagePeran, storageUji } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";
import { fotoP91, sqlP91 } from "./p91-lokal";
import { geserKeUjung, periksaStatusKanan } from "./status-kanan";

const rutePO = "/central-kitchen/purchase-order/";
const pengantaran = "/head-office/pengantaran-barang/";
const tanggalID = new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

function format(iso: string) {
  return tanggalID.format(new Date(iso + "T00:00:00Z"));
}

function formatLengkap(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
}

function labelTertundaDiTabel(baris: Locator, iso: string) {
  const [tahun,bulan,hari] = iso.split("-");
  return baris.getByText("Tertunda dari " + [hari,bulan,tahun.slice(2)].join("/"),{ exact:true });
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
type OpsiJadwal = { hari_ini: string; tanggal_otomatis: string };
const rpcJadwal = "**/rpc/hrd_pengambilan_po";
const rpcDaftar = "**/rpc/hrd_daftar_ambil";

function ruteDari(hari: string, tambahHari = 0) {
  return sqlP91("select hrd.rute_ambil_berikutnya((d->>'hari')::date+(d->>'tambahHari')::int) from fixture", { hari, tambahHari });
}

test("PO Otomatis bergeser dan PO Manual Terlewat bisa dijadwalkan ulang", async ({ browser }, info) => {
  const kode = randomUUID().slice(0,8);
  const owner = await sesiUji("qa-p98-jadwal-" + kode,"owner",true);
  const { rpc } = aksesProduksi(owner.access_token);
  const [supplier,bahan,opsi] = await Promise.all([
    rpc<string>("ck_simpan_supplier",{ nama:"Supplier Uji P98 " + kode,telepon:"uji" }),
    rpc<string>("ck_simpan_bahan",{ nama:"Bahan Uji P98 " + kode,sku:"UJI-P98-" + kode,
      satuan:[{ satuan:"kg",konversi_ke_dasar:1 }] }),
    rpc<OpsiJadwal>("hrd_pengambilan_po",{}),
  ]);
  const payload = { tanggal:opsi.hari_ini,supplier_id:supplier,baris:[{ bahan_id:bahan,satuan:"kg",qty:3,harga_satuan:5000 }] };
  const [otomatis, manual] = await Promise.all([
    rpc<PO>("ck_simpan_po",{ ...payload,draf:true }),
    rpc<PO>("ck_simpan_po",{ ...payload,draf:false,pengambilan:{ tanggal:ruteDari(opsi.hari_ini,1),tujuan:"00" } }),
  ]);
  const page = await browser.newPage({ ...info.project.use, storageState:storageUji(owner) });
  try {
    await terang(page,info);
    const muatOpsi = page.waitForResponse(rpcJadwal);
    await page.goto(rutePO + "?id=" + otomatis.id);
    const opsiForm: OpsiJadwal = await (await muatOpsi).json();
    await klikAksiBilah(page,"Ubah");
    const panel = page.getByRole("region",{ name:"Pengambilan barang",exact:true });
    await panel.getByRole("switch",{ name:"Diambil tim Logistik" }).click();
    await expect(panel.getByRole("radio",{ name:"Manual" })).toBeChecked();
    await pilihTanggal(page,ruteDari(opsiForm.hari_ini,1),"Ambil kapan");
    await expect(panel.getByRole("alert")).toHaveCount(0);
    await bukti(panel,page,info,"po-manual");
    await panel.getByRole("radio",{ name:"Otomatis" }).click();
    await expect(panel.getByRole("button",{ name:"Ambil kapan",exact:true })).toHaveCount(0);
    await expect(panel.getByText("Ambil kapan", { exact: true })).toBeVisible();
    await expect(panel.getByText(formatLengkap(opsiForm.tanggal_otomatis), { exact: true })).toBeVisible();
    await expect(panel.getByText("Dihitung dari hari rute Logistik.")).toBeVisible();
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
    const daftar = await rpc<{ hari_ini: string; daftar: Tugas[] }>("hrd_daftar_ambil",{});
    // Pergeseran tugas Tertunda memakai tanggal WIB, sedangkan pratinjau Otomatis juga memakai jam tiba.
    expect(daftar.daftar).toEqual(expect.arrayContaining([
      expect.objectContaining({ id:otomatis.id,status:"Tertunda",tanggal:ruteDari(daftar.hari_ini),tertunda_dari:lama }),
      expect.objectContaining({ id:manual.id,status:"Terlewat",tanggal:lama }),
    ]));

    await page.goto(pengantaran);
    const catat = page.getByRole("table",{ name:"Tugas pengantaran terbuka",exact:true });
    const cari = page.getByRole("searchbox",{ name:"Cari dokumen atau asal" });
    await cari.fill(kode);
    const barisOtomatis = catat.getByRole("row").filter({ hasText:otomatis.nomor });
    await expect(labelTertundaDiTabel(barisOtomatis,lama)).toBeVisible();
    await expect(catat.getByRole("row").filter({ hasText:manual.nomor }).getByText("Terlewat",{ exact:true })).toBeVisible();
    await bukti(page,page,info,"ambil-status");

    await page.getByRole("tab",{ name:"Pantau",exact:true }).click();
    await cari.fill(manual.nomor);
    const pantau = page.getByRole("table",{ name:"Riwayat pengantaran",exact:true });
    const barisManual = pantau.getByRole("row").filter({ hasText:manual.nomor });
    await barisManual.getByRole("button",{ name:"Aksi " + manual.nomor,exact:true }).click();
    const muatOpsiUlang = page.waitForResponse(rpcJadwal);
    await page.getByRole("menuitem",{ name:"Jadwalkan ulang",exact:true }).click();
    const opsiUlang: OpsiJadwal = await (await muatOpsiUlang).json();
    await expect(panel.getByText("Terlewat",{ exact:true })).toBeVisible();
    await panel.getByRole("button",{ name:"Jadwalkan ulang",exact:true }).click();
    await panel.getByRole("radio",{ name:"Otomatis" }).click();
    await expect(panel.getByText("Tanggal ambil baru", { exact: true })).toBeVisible();
    await expect(panel.getByText(formatLengkap(opsiUlang.tanggal_otomatis), { exact: true })).toBeVisible();
    await expect(panel.getByText("Dihitung dari hari rute Logistik.")).toBeVisible();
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
  test(`pagination Pengantaran barang · ${jumlah} tugas`, async ({ browser },info) => {
    const page = await browser.newPage({ ...info.project.use, storageState:await storagePeran("owner") });
    try {
      await terang(page,info);
      const hari = "2026-12-22";
      const daftar = Array.from({ length:jumlah },(_,i) => ({
        id:String(i+1),po_id:String(i+1),nomor:"PO-UJI-" + String(i+1).padStart(6,"0"),jenis:"Supplier",tanggal:i%2 ? "2026-12-21" : hari,
        supplier:"Pemasok Uji",barang:[{ nama:"Bahan Uji",jumlah:2,satuan:"kg" }],tujuan:"00",antar_ke:"CK",
        status:i%2 ? "Terlewat" : "Tertunda",status_sistem:i%2 ? "Terlewat" : "Tertunda",
        tertunda_dari:i%2 ? null : "2026-12-21",boleh_lapor:i === 0,riwayat:[],
      }));
      const peringkat = (t: (typeof daftar)[number]) =>
        t.status === "Tertunda" ? 0 : (t.tanggal === hari || t.status === "Dalam perjalanan" ? 1 : 2);
      const urut = [...daftar].sort((a,b) => peringkat(a) - peringkat(b) || b.tanggal.localeCompare(a.tanggal));
      await page.route("**/rpc/hrd_daftar_ambil",(route) => route.fulfill({ json:{
        hari_ini:hari,koreksi:true,lapor:true,
        daftar,
      } }));
      await page.goto(pengantaran);
      const tabel = page.getByRole("table",{ name:"Tugas pengantaran terbuka",exact:true });
      const nav = page.getByRole("navigation",{ name:"Pagination tabel",exact:true });
      await expect(tabel.getByRole("columnheader").nth(5)).toHaveText("Status");
      await periksaStatusKanan(tabel);
      const baris = tabel.locator("tbody tr");
      await expect(baris).toHaveCount(25);
      const barisAwal = tabel.getByRole("row").filter({ hasText:"PO-UJI-000001" });
      const statusAwal = labelTertundaDiTabel(barisAwal,"2026-12-21");
      await expect(statusAwal).toBeVisible();
      await barisAwal.getByRole("button",{ name:"Aksi PO-UJI-000001",exact:true }).click();
      await expect(page.getByRole("menuitem",{ name:"Sudah diambil",exact:true })).toHaveCount(0);
      await page.getByRole("menuitem",{ name:"Lihat rincian",exact:true }).click();
      await expect(page.getByRole("dialog",{ name:"Rincian · PO-UJI-000001",exact:true }).getByRole("button",{ name:"Sudah diambil",exact:true })).toBeVisible();
      await page.keyboard.press("Escape");
      if (page.viewportSize()!.width === 360) {
        await page.evaluate(async () => { await document.fonts.ready; });
        await geserKeUjung(tabel);
        await expect(barisAwal.getByRole("cell").first()).toContainText("PO-UJI-000001");
        await expect(barisAwal.getByRole("cell").first().getByRole("button")).toHaveCount(0);
        const [status,aksi] = await Promise.all([statusAwal.boundingBox(),barisAwal.getByRole("cell").last().boundingBox()]);
        const jarak = aksi!.x - (status!.x + status!.width);
        await info.attach("jarak status ke aksi", { body: JSON.stringify({ jarak }), contentType: "application/json" });
        expect(jarak).toBeGreaterThanOrEqual(4);
      }
      if (jumlah <= 26) {
        await expect(tabel.getByText("Terlewat",{ exact:true }).first()).toBeVisible();
      }
      const lebar = page.viewportSize()!.width;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(lebar);
      if (jumlah === 25) {
        await expect(nav).toHaveCount(0);
        await tabel.getByRole("columnheader",{ name:"Dokumen",exact:true }).scrollIntoViewIfNeeded();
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
        await expect(tabel.getByText("Terlewat",{ exact:true }).first()).toBeVisible();
        await expect(baris.last()).toContainText(urut.at(-1)!.nomor);
      }
    } finally {
      await page.context().close();
    }
  });
}

test("dua penolakan PO Otomatis menjadwalkan rute baru dan mempertahankan riwayat", async ({ browser },info) => {
  const kode = randomUUID().slice(0,8);
  const [owner,purchasing,logistik] = await Promise.all([
    sesiUji("qa-p98-tolak-owner-" + kode,"owner",true),
    sesiUji("qa-p98-tolak-buat-" + kode,"purchasing",true),
    sesiUji("qa-p98-tolak-lapor-" + kode,"logistik",true),
  ]);
  const pengelola = aksesProduksi(owner.access_token);
  const pembuat = aksesProduksi(purchasing.access_token);
  const pelapor = aksesProduksi(logistik.access_token);
  const [supplier,bahan,opsi] = await Promise.all([
    pengelola.rpc<string>("ck_simpan_supplier",{ nama:"Supplier Uji Tolak " + kode,telepon:"uji" }),
    pengelola.rpc<string>("ck_simpan_bahan",{ nama:"Bahan Uji Tolak " + kode,sku:"P98-TOLAK-" + kode,
      satuan:[{ satuan:"kg",konversi_ke_dasar:1 }] }),
    pembuat.rpc<OpsiJadwal>("hrd_pengambilan_po",{}),
  ]);
  const po = await pembuat.rpc<PO>("ck_simpan_po",{
    tanggal:opsi.hari_ini,supplier_id:supplier,draf:false,baris:[{ bahan_id:bahan,satuan:"kg",qty:3,harga_satuan:6000 }],
    pengambilan:{ mode:"otomatis",tujuan:"00" },
  });

  const [halamanBuat,halamanOwner] = await Promise.all([
    browser.newPage({ ...info.project.use,storageState:storageUji(purchasing) }),
    browser.newPage({ ...info.project.use,storageState:storageUji(owner) }),
  ]);
  const awal = sqlP91("select pengambilan->>'tanggal' from ck.purchase_order,fixture where id=(d->>'id')::uuid", { id:po.id });
  const tanggalPercobaan: string[] = [];
  let jadwal = awal;
  const labelTunda = "Tertunda dari " + format(awal);
  try {
    for (const [page,alasan] of [[halamanBuat,"Supplier tutup"],[halamanOwner,"Barang belum siap"]] as const) {
      await terang(page,info);
      expect(await pelapor.rpc("hrd_lapor_ambil",{
        id:po.id,dari_po:true,hasil:"Tidak bisa diambil",alasan,alasan_lokasi:"GPS sintetis",konfirmasi_tanggal:true,
      })).toBe("Menunggu konfirmasi");
      const tanggalLapor = sqlP91(`select (dilaporkan_pada at time zone 'Asia/Jakarta')::date
        from hrd.ambil_barang,fixture where po_id=(d->>'id')::uuid`, { id:po.id });
      tanggalPercobaan.unshift(tanggalLapor);
      await page.goto(rutePO + "?id=" + po.id);
      const panel = page.getByRole("region",{ name:"Pengambilan barang",exact:true });
      await panel.getByRole("button",{ name:"Konfirmasi Tidak bisa diambil",exact:true }).click();
      const dialog = page.getByRole("dialog",{ name:"Konfirmasi · " + po.nomor,exact:true });
      await expect(dialog.getByText(alasan,{ exact:true })).toBeVisible();
      await expect(dialog.getByText(/dijadwalkan lagi pada hari rute berikutnya/)).toBeVisible();
      const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_konfirmasi_ambil"),
        dialog.getByRole("button",{ name:"Tolak",exact:true }).click()]);
      expect(respons.ok()).toBe(true);
      expect(await respons.json()).toBe("Tertunda");
      expect(respons.request().postDataJSON().data.dilaporkan_pada).toBeTruthy();
      await expect(panel.getByText(labelTunda,{ exact:true })).toBeVisible();
      await expect(page.getByRole("status").filter({ hasText:"Konfirmasi pengambilan tersimpan." })).toHaveCount(1);
      const { pengambilan } = await pembuat.rpc<{ pengambilan: Tugas }>("hrd_pengambilan_po",{ id:po.id });
      const berikut = sqlP91(`select hrd.rute_ambil_berikutnya(greatest((waktu at time zone 'Asia/Jakarta')::date,(d->>'lapor')::date+1))
        from hrd.ambil_barang_riwayat,fixture where ambil_id=(d->>'id')::uuid and aksi='Konfirmasi'
        order by waktu desc limit 1`, { id:po.id,lapor:tanggalLapor });
      expect(pengambilan.tanggal).toBe(berikut);
      expect(pengambilan.tanggal >= jadwal).toBe(true);
      expect(pengambilan.tertunda_dari).toBe(awal);
      jadwal = pengambilan.tanggal;
    }

    const riwayatPO = halamanOwner.getByRole("region",{ name:"Riwayat percobaan pengambilan",exact:true });
    const percobaan = riwayatPO.getByRole("listitem");
    await expect(percobaan).toHaveCount(2);
    await expect(percobaan.nth(0)).toContainText("Percobaan " + format(tanggalPercobaan[0]) + " · Tidak terambil · Ditolak oleh Owner");
    await expect(percobaan.nth(1)).toContainText("Percobaan " + format(tanggalPercobaan[1]) + " · Tidak terambil · Ditolak oleh Purchasing");
    await bukti(halamanOwner.getByRole("region",{ name:"Pengambilan barang",exact:true }),halamanOwner,info,"po-riwayat-ditolak");

    await halamanOwner.goto(pengantaran + "?tab=pantau");
    await halamanOwner.getByRole("searchbox",{ name:"Cari dokumen atau asal" }).fill(po.nomor);
    const tabel = halamanOwner.getByRole("table",{ name:"Riwayat pengantaran",exact:true });
    const baris = tabel.getByRole("row").filter({ hasText:po.nomor });
    await expect(labelTertundaDiTabel(baris,awal)).toBeVisible();
    await expect(baris.getByText(format(jadwal),{ exact:true })).toBeVisible();
    await baris.getByRole("button",{ name:"Aksi " + po.nomor,exact:true }).click();
    await halamanOwner.getByRole("menuitem",{ name:"Lihat rincian",exact:true }).click();
    const rincian = halamanOwner.getByRole("dialog",{ name:"Rincian · " + po.nomor,exact:true });
    const riwayat = rincian.getByRole("region",{ name:"Riwayat",exact:true });
    await expect(riwayat.getByRole("listitem")).toHaveCount(2);
    await expect(riwayat).toContainText("Konfirmasi · Tolak");
    await expect(riwayat).toContainText("(Purchasing)");
    await expect(riwayat).toContainText("(Owner)");
    await bukti(rincian,halamanOwner,info,"checkpoint-riwayat-ditolak");
  } finally {
    await Promise.all([halamanBuat.context().close(),halamanOwner.context().close()]);
  }
});

test("tugas Tertunda dapat dicatat dengan konfirmasi pada hari non-rute", async ({ browser },info) => {
  const page = await browser.newPage({ ...info.project.use, storageState:await storagePeran("owner") });
  try {
    const id = "757a296c-b3ad-4899-9f28-68d56a1c6f9e";
    const hari = "2026-12-23";
    await page.route("**/rpc/hrd_daftar_ambil",(route) => route.fulfill({ json:{
      hari_ini:hari,koreksi:true,lapor:true,daftar:[{
        id,po_id:id,nomor:"PO-UJI-LAPOR",jenis:"Supplier",tanggal:"2026-12-29",tertunda_dari:"2026-12-22",
        barang:[{ nama:"Bahan Uji",jumlah:2,satuan:"kg" }],antar_ke:"CK",status:"Tertunda",boleh_lapor:true,riwayat:[],
      }],
    } }));
    await page.route("**/rpc/hrd_lapor_ambil",(route) => route.fulfill({ json:"Dalam perjalanan" }));
    await page.route("**/storage/v1/object/hrd-logistik/**",(route) => route.fulfill({ json:{} }));
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (sukses) => sukses({
        coords:{ latitude:0,longitude:0,accuracy:1,altitude:null,altitudeAccuracy:null,heading:null,speed:null },
        timestamp:Date.now(),
      } as GeolocationPosition);
    });
    await page.goto(pengantaran);
    const tabel = page.getByRole("table",{ name:"Tugas pengantaran terbuka",exact:true });
    await tabel.getByRole("button",{ name:"Aksi PO-UJI-LAPOR",exact:true }).click({ timeout:5000 });
    await page.getByRole("menuitem",{ name:"Lihat rincian",exact:true }).click();
    await page.getByRole("dialog",{ name:"Rincian · PO-UJI-LAPOR",exact:true }).getByRole("button",{ name:"Sudah diambil",exact:true }).click();
    const dialog = page.getByRole("dialog",{ name:"Sudah diambil · PO-UJI-LAPOR",exact:true });
    await dialog.getByLabel("Foto barang",{ exact:true }).setInputFiles(fotoP91);
    const simpan = dialog.getByRole("button",{ name:"Simpan",exact:true });
    await expect(simpan).toBeDisabled();
    await dialog.getByRole("checkbox",{ name:/mengonfirmasi pengambilan di luar jadwal 29\/12\/2026/ }).check();
    const [respons] = await Promise.all([page.waitForResponse("**/rpc/hrd_lapor_ambil"),simpan.click()]);
    expect(respons.ok()).toBe(true);
    expect(respons.request().postDataJSON().data).toMatchObject({ id,hasil:"Sudah diambil",konfirmasi_tanggal:true });
    await expect(page.getByRole("status").filter({ hasText:"PO-UJI-LAPOR tersimpan, Dalam perjalanan." })).toHaveCount(1);
  } finally {
    await page.context().close();
  }
});

test("Owner melihat status Manual Terlewat di samping menu tiga aksi", async ({ browser },info) => {
  const page = await browser.newPage({ ...info.project.use, storageState:await storagePeran("owner") });
  try {
    await terang(page,info);
    const hari = "2026-12-23";
    const id = "74796711-84a1-4b78-aa42-9daa145a38ca";
    const nomor = "PO-UJI-TERLEWAT";
    await page.route("**/rpc/hrd_daftar_ambil",(route) => route.fulfill({ json:{
      hari_ini:hari,koreksi:true,lapor:true,daftar:[{
        id,po_id:id,nomor,jenis:"Supplier",tanggal:"2026-12-22",tertunda_dari:null,mode:"manual",
        supplier:"Pemasok Uji",barang:[{ nama:"Bahan Uji",jumlah:2,satuan:"kg" }],antar_ke:"CK",
        status:"Terlewat",status_sistem:"Terlewat",boleh_lapor:true,boleh_lapor_gagal:true,boleh_jadwal_ulang:true,boleh_koreksi:true,riwayat:[],
      },{
        id:"tugas-hari-ini",nomor:"PO-UJI-000021",jenis:"Supplier",tanggal:hari,
        supplier:"Pemasok Uji",barang:[{ nama:"Bahan Uji",jumlah:2,satuan:"kg" }],antar_ke:"CK",
        status:"Menunggu",boleh_lapor:true,boleh_koreksi:true,riwayat:[],
      }],
    } }));
    await page.goto(pengantaran);
    await page.evaluate(async () => { await document.fonts.ready; });
    for (const kasus of [
      { tab:"Catat",tabel:"Tugas pengantaran terbuka",aksi:["Jadwalkan ulang","Lihat rincian"] },
      { tab:"Pantau",tabel:"Riwayat pengantaran",aksi:["Jadwalkan ulang","Koreksi","Lihat rincian"] },
    ]) {
      await page.getByRole("tab",{ name:kasus.tab,exact:true }).click();
      const tabel = page.getByRole("table",{ name:kasus.tabel,exact:true });
      await expect(tabel.getByRole("columnheader").first()).toHaveText("Dokumen");
      await expect(tabel.getByRole("columnheader").nth(5)).toHaveText("Status");
      await periksaStatusKanan(tabel);
      const baris = tabel.getByRole("row").filter({ hasText:nomor });
      const status = baris.getByText("Terlewat",{ exact:true });
      const kolomAksi = baris.getByRole("cell").last();
      const menu = kolomAksi.getByRole("button",{ name:"Aksi " + nomor,exact:true });
      await expect(status).toBeVisible();
      await expect(kolomAksi.getByRole("button")).toHaveCount(1);
      await geserKeUjung(tabel);
      const [label,kotak] = await Promise.all([status.boundingBox(),kolomAksi.boundingBox()]);
      expect(kotak!.x - (label!.x + label!.width)).toBeGreaterThanOrEqual(4);
      await menu.click();
      const tindakan = page.getByRole("menu");
      await expect(tindakan.getByRole("menuitem")).toHaveText(kasus.aksi);
      await expect(tindakan.getByRole("menuitem",{ name:"Jadwalkan ulang",exact:true }))
        .toHaveAttribute("href",rutePO + "?id=" + id);
      await page.keyboard.press("Escape");
      if (kasus.tab === "Catat") {
        await tabel.getByRole("columnheader",{ name:"Dokumen",exact:true }).scrollIntoViewIfNeeded();
        await bukti(page,page,info,"ambil-manual-tiga-aksi");
      }
    }
  } finally {
    await page.context().close();
  }
});

test("Catat memuat semua status PO yang belum diambil tanpa filter tanggal", async ({ browser }, info) => {
  const page = await browser.newPage({ ...info.project.use, storageState:await storagePeran("owner") });
  try {
    await terang(page,info);
    const hari = "2026-12-23";
    const kasus = [
      ["Menunggu","2026-12-29"], ["Tertunda",null], ["Terlewat","2026-12-22"],
      ["Perlu atur ulang","2025-12-22"], ["Tidak terambil","2026-01-22"],
      ["Dikecualikan","2026-05-22"], ["Menunggu konfirmasi","2026-12-21"],
      ["Dibatalkan","2026-12-21"], ["Terambil","2026-12-22"], ["Dibatalkan","2026-12-22"],
    ];
    await page.route("**/rpc/hrd_daftar_ambil",(route) => route.fulfill({ json:{
      hari_ini:hari,koreksi:false,lapor:true,daftar:kasus.map(([status,tanggal],i) => ({
        id:String(i),po_id:String(i),nomor:"PO-UJI-" + i,jenis:"Supplier",status,tanggal,
        supplier:"Pemasok Uji",barang:[{ nama:"Bahan Uji",jumlah:1,satuan:"kg" }],antar_ke:"CK",
        tertunda_dari:status === "Tertunda" ? "2026-12-22" : null,
        boleh_lapor:i < 8,boleh_lapor_gagal:i < 3,
        hasil:[4,5,6].includes(i) ? "Tidak bisa diambil" : null,
        alasan_koreksi:i === 7 ? "Koreksi uji" : null,
        riwayat:[],
      })),
    } }));
    await page.goto(pengantaran);
    const tabel = page.getByRole("table",{ name:"Tugas pengantaran terbuka",exact:true });
    await expect(tabel.locator("tbody tr")).toHaveCount(8);
    for (let i = 0; i < 8; i++) {
      const baris = tabel.getByRole("row").filter({ hasText:"PO-UJI-" + i });
      await baris.getByRole("button",{ name:"Aksi PO-UJI-" + i,exact:true }).click();
      await expect(page.getByRole("menuitem",{ name:"Sudah diambil",exact:true })).toHaveCount(0);
      await page.getByRole("menuitem",{ name:"Lihat rincian",exact:true }).click();
      const rincian = page.getByRole("dialog",{ name:"Rincian · PO-UJI-" + i,exact:true });
      await expect(rincian.getByRole("button",{ name:"Sudah diambil",exact:true })).toBeVisible();
      if (i === 5) {
        await expect(rincian.getByRole("button",{ name:"Tidak bisa diambil",exact:true })).toHaveCount(0);
      }
      await page.keyboard.press("Escape");
    }
    for (const i of [8,9]) {
      await expect(tabel.getByText("PO-UJI-" + i,{ exact:true })).toHaveCount(0);
    }
    await page.getByRole("button",{ name:"Filter Status",exact:true }).click();
    for (const nama of ["Tidak terambil","Dikecualikan","Dibatalkan"]) {
      await expect(page.getByRole("option",{ name:new RegExp("^" + nama + "\\b") })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await bukti(page,page,info,"ambil-po-aktif");
    await page.getByRole("tab",{ name:"Pantau",exact:true }).click();
    const riwayat = page.getByRole("table",{ name:"Riwayat pengantaran",exact:true });
    const dikecualikan = riwayat.getByRole("row").filter({ hasText:"PO-UJI-5" });
    await dikecualikan.getByRole("button",{ name:"Aksi PO-UJI-5",exact:true }).click();
    await expect(page.getByRole("menuitem",{ name:"Lihat rincian",exact:true })).toBeVisible();
    await expect(page.getByRole("menuitem",{ name:"Tidak bisa diambil",exact:true })).toHaveCount(0);
    await page.keyboard.press("Escape");
  } finally {
    await page.context().close();
  }
});

test("laporan PO Manual tanpa keputusan 72 jam tampil lagi dengan riwayat", async ({ browser },info) => {
  const kode = randomUUID().slice(0,8);
  const [owner,logistik] = await Promise.all([
    sesiUji("qa-p98-72-owner-" + kode,"owner",true),
    sesiUji("qa-p98-72-lapor-" + kode,"logistik",true),
  ]);
  const { rpc } = aksesProduksi(owner.access_token);
  const pelapor = aksesProduksi(logistik.access_token);
  const [supplier,bahan,opsi] = await Promise.all([
    rpc<string>("ck_simpan_supplier",{ nama:"Supplier Uji 72 Jam " + kode,telepon:"uji" }),
    rpc<string>("ck_simpan_bahan",{ nama:"Bahan Uji 72 Jam " + kode,sku:"P98-72-" + kode,
      satuan:[{ satuan:"kg",konversi_ke_dasar:1 }] }),
    rpc<OpsiJadwal>("hrd_pengambilan_po",{}),
  ]);
  const po = await rpc<PO>("ck_simpan_po",{
    tanggal:opsi.hari_ini,supplier_id:supplier,draf:false,baris:[{ bahan_id:bahan,satuan:"kg",qty:1,harga_satuan:2000 }],
    pengambilan:{ mode:"manual",tanggal:ruteDari(opsi.hari_ini,1),tujuan:"00" },
  });
  const baru = { id:po.id,dari_po:true,hasil:"Tidak bisa diambil",alasan_lokasi:"GPS sintetis",konfirmasi_tanggal:true };
  expect(await pelapor.rpc("hrd_lapor_ambil",{ ...baru,alasan:"Supplier tutup" })).toBe("Menunggu konfirmasi");
  const asal = sqlP91(`update hrd.ambil_barang a set dilaporkan_pada=statement_timestamp()-interval '72 hours',
    tanggal=(statement_timestamp() at time zone 'Asia/Jakarta')::date-3
    from fixture where a.po_id=(d->>'id')::uuid returning a.tanggal`,{ id:po.id });

  const page = await browser.newPage({ ...info.project.use,storageState:storageUji(logistik) });
  try {
    await terang(page,info);
    const muatDaftar = page.waitForResponse(rpcDaftar);
    await page.goto(pengantaran);
    const daftar: { daftar: Tugas[] } = await (await muatDaftar).json();
    const tugas = daftar.daftar.find(({ id }) => id === po.id)!;
    expect(tugas.status).toBe("Tertunda");
    expect(tugas.tanggal > asal).toBe(true);
    await page.getByRole("searchbox",{ name:"Cari dokumen atau asal" }).fill(po.nomor);
    const tabel = page.getByRole("table",{ name:"Tugas pengantaran terbuka",exact:true });
    const baris = tabel.getByRole("row").filter({ hasText:po.nomor });
    await expect(labelTertundaDiTabel(baris,asal)).toBeVisible({ timeout:8000 });
    await expect(baris.getByText(format(tugas.tanggal),{ exact:true })).toBeVisible();
    await baris.getByRole("button",{ name:"Aksi " + po.nomor,exact:true }).click();
    await page.getByRole("menuitem",{ name:"Lihat rincian",exact:true }).click();
    const rincian = page.getByRole("dialog",{ name:"Rincian · " + po.nomor,exact:true });
    const riwayat = rincian.getByRole("region",{ name:"Riwayat",exact:true });
    await expect(riwayat.getByRole("listitem")).toHaveCount(1);
    await expect(riwayat).toContainText("Tutup percobaan");
    await bukti(rincian,page,info,"ambil-riwayat-72-jam");

    expect(await pelapor.rpc("hrd_lapor_ambil",{ ...baru,alasan:"Barang belum siap" })).toBe("Menunggu konfirmasi");
    await page.goto(pengantaran);
    await page.getByRole("searchbox",{ name:"Cari dokumen atau asal" }).fill(po.nomor);
    await expect(baris.getByText("Menunggu konfirmasi",{ exact:true })).toBeVisible();
    await baris.getByRole("button",{ name:"Aksi " + po.nomor,exact:true }).click();
    await page.getByRole("menuitem",{ name:"Lihat rincian",exact:true }).click();
    await expect(riwayat.getByRole("listitem")).toHaveCount(1);
    await expect(riwayat).toContainText("Tutup percobaan");
    await expect(rincian.getByRole("region",{ name:"Laporan Tidak bisa diambil",exact:true })).toContainText("Barang belum siap");
  } finally {
    await page.context().close();
  }
});
