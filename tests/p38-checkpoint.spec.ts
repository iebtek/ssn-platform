import { buktiP45 } from "./p45-bukti";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { portJalur } from "../scripts/lokal/port.mjs";
import { aksesProduksi, hariProduksi } from "./fixture-produksi-db";
import { sesiUji, storageUji } from "./local-auth.mjs";
import { pilihTanggal } from "./pilih-tanggal";

const laporan = "/head-office/laporan-checkpoint/";
const foto = { name:"bukti.png", mimeType:"image/png", buffer:Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoWHAAAAOEAeE2qCkcAAAAAElFTkSuQmCC", "base64") };
const profilOutlet: Record<string,string> = {"chromium-360":"01","chromium-1280":"02","webkit-360":"03"};
type Baris = { id: string; outlet_id: string; status: string; jam_hp: string | null; offline: boolean };
type Hasil = { baris: Baris[] };

function sql(query: string, data: object) {
  const jalur = portJalur();
  if (!jalur.id || process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:" + jalur.api)
    throw new Error("Fixture CheckPoint hanya memakai database lokal.");
  const payload = Buffer.from(JSON.stringify(data)).toString("base64");
  execFileSync("docker",["exec","-i","supabase_db_"+jalur.id,"psql","-Xq","-v","ON_ERROR_STOP=1","-U","postgres"],{
    input:"with fixture as (select convert_from(decode('"+payload+"','base64'),'UTF8')::jsonb as d) "+query,
    stdio:["pipe","pipe","pipe"],
  });
}

async function gambar(layar: Page | Locator, info: TestInfo, nama: string) {
  if (process.env.P38_GAMBAR !== "1" || !info.project.name.startsWith("chromium")) return;
  const folder = "docs/modul/hrd/qa-screenshot/p38";
  await mkdir(folder,{recursive:true});
  await layar.screenshot({path:folder+"/"+nama+"-"+info.project.use.viewport?.width+".png",animations:"disabled"});
}

async function aturOffline(page: Page, offline: boolean) {
  await page.context().setOffline(offline);
  // Simulasikan sinyal koneksi perangkat secara eksplisit. Emulasi jaringan
  // tidak selalu mengirim event online ke halaman.
  await page.evaluate((mati) => {
    Object.defineProperty(navigator, "onLine", { configurable: true, get: () => !mati });
    window.dispatchEvent(new Event(mati ? "offline" : "online"));
  }, offline);
}

async function aturGPS(page: Page, latitude: number, longitude: number) {
  await page.evaluate(({ latitude, longitude }) => {
    navigator.geolocation.getCurrentPosition = (sukses) => sukses({
      coords:{latitude,longitude,accuracy:5,altitude:null,altitudeAccuracy:null,heading:null,speed:null},
      timestamp:Date.now(),toJSON:() => ({}),
    });
  }, { latitude, longitude });
}

test("P38 · CheckPoint offline, pemeriksaan massal, koreksi dan sampling", async ({ browser },info) => {
  const kode = randomUUID().slice(0,8);
  const [logistik,owner] = await Promise.all([
    sesiUji("qa-p38-cp-"+info.project.name,"logistik",true),sesiUji("qa-p38-periksa-"+kode,"owner",true),
  ]);
  const admin = aksesProduksi(owner.access_token);
  const idOutlet = profilOutlet[info.project.name] ?? "03";
  const hariFixture = Number(idOutlet) + (Number(hariProduksi.slice(8)) <= 3 ? 3 : 0);
  const tanggal = hariProduksi.slice(0,8) + "0"+hariFixture;
  const ids = [randomUUID(),randomUUID(),randomUUID()];
  const tanggalLabel = new Intl.DateTimeFormat("id-ID", {
    day:"2-digit",month:"2-digit",year:"numeric",timeZone:"UTC",
  }).format(new Date(tanggal+"T00:00:00Z"));
  const tanggalBaru = new Date(hariProduksi+"T00:00:00Z");
  tanggalBaru.setUTCDate(tanggalBaru.getUTCDate()+10+Number(idOutlet));
  const pengecualian = tanggalBaru.toISOString().slice(0,10);
  const kepemilikan = {ids,pelaku:logistik.user.id,tanggal};
  const log = await browser.newPage({ ...info.project.use,storageState:storageUji(logistik) });
  const page = await browser.newPage({ ...info.project.use,storageState:storageUji(owner) });
  let perluBersihkanRute = false;
  try {
    sql("delete from hrd.log_checkpoint c using fixture where c.pelaku=(d->>'pelaku')::uuid",kepemilikan);
    sql(`insert into hrd.log_checkpoint(id,pelaku,tanggal,jenis,outlet_id,jam_server,waktu,batas,status_waktu,
      jadwal_dikecualikan,jarak_meter,radius_meter,alasan_lokasi)
      select id::uuid,(d->>'pelaku')::uuid,(d->>'tanggal')::date,case when outlet='00' then 'Berangkat' else 'Tiba' end,outlet,
        (d->>'tanggal')::date+'11:00'::time,(d->>'tanggal')::date+'11:00'::time,'10:30',waktu,false,jarak,150,'Uji lokasi'
      from fixture cross join lateral (values(d#>>'{ids,0}','04','Telat',900),(d#>>'{ids,1}','05','Telat',900),
        (d#>>'{ids,2}','00','Telat',20)) f(id,outlet,waktu,jarak)`,kepemilikan);
    for (const p of [log,page]) {
      p.setDefaultTimeout(12_000);
      await p.addInitScript(() => localStorage.setItem("ssn-theme","light"));
    }
    const ruteHariIni = log.waitForResponse("**/rpc/hrd_checkpoint_hari");
    await log.goto("/head-office/checkpoint/");
    const { rute: ruteAktif, lokasi } = await (await ruteHariIni).json() as {
      rute: { outlet: string[] };
      lokasi: { id: string; lintang: number; bujur: number }[];
    };
    await expect(log.getByRole("heading",{name:"Rute hari ini",exact:true})).toBeVisible();
    await gambar(log,info,"cp");
    if (info.project.name === "chromium-360") {
      const titikCK = lokasi.find((titik) => titik.id === "00");
      if (!titikCK) throw new Error("Titik CK belum tersedia di respons CheckPoint.");
      await aturGPS(log, titikCK.lintang, titikCK.bujur);
      await log.getByRole("radio",{name:"Berangkat",exact:true}).click();
      await log.getByLabel("Foto berangkat",{exact:true}).setInputFiles(foto);
      await log.getByRole("button",{name:"Ambil lokasi",exact:true}).click();
      const sebab = log.getByRole("combobox",{name:"Penyebab keterlambatan"});
      if (await sebab.isVisible()) {
        await sebab.click();
        await log.getByRole("option",{name:"Lalu lintas",exact:true}).click();
      }
      const [berangkat] = await Promise.all([log.waitForResponse("**/rpc/hrd_catat_checkpoint"),
        log.getByRole("button",{name:"Catat berangkat",exact:true}).click()]);
      expect(berangkat.ok()).toBe(true);
      expect(await berangkat.json()).toMatchObject({jenis:"Berangkat",offline:false,jam_hp:expect.any(String)});
      await expect(log.getByText("CheckPoint tersimpan.",{exact:true})).toBeVisible();
    }
    await aturGPS(log, 0, 0);
    await log.getByRole("radio",{name:"Tiba",exact:true}).click();
    const outlet = log.getByRole("combobox",{name:"Outlet",exact:true});
    if (process.env.P38_GAMBAR === "1") {
      await outlet.click();
      const daftar = log.getByRole("option");
      const namaPilihan = (await daftar.allTextContents()).find((teks) => !ruteAktif.outlet.includes(teks.slice(0,2)));
      if (namaPilihan) {
        await daftar.filter({hasText:namaPilihan}).click();
        await expect(log.getByRole("heading",{name:"Pengiriman di luar jadwal"})).toBeVisible();
        await gambar(log,info,"cpLuar");
      } else await log.keyboard.press("Escape");
    }
    await outlet.click();
    const pilihan = log.getByRole("option",{name:new RegExp("^"+idOutlet+"-")});
    const nama = (await pilihan.textContent())!.trim();
    await pilihan.click();
    await aturOffline(log,true);
    await expect(log.getByText("Offline · simpan di perangkat",{exact:true})).toBeVisible();
    await log.getByLabel("Foto tiba",{exact:true}).setInputFiles(foto);
    await log.getByRole("button",{name:"Ambil lokasi",exact:true}).click();
    await log.getByLabel("Alasan lokasi",{exact:true}).fill("Lokasi uji di luar radius");
    await log.getByRole("combobox",{name:"Penyebab keterlambatan"}).click();
    await log.getByRole("option",{name:"Lalu lintas",exact:true}).click();
    const catat = log.getByRole("button",{name:"Catat tiba",exact:true});
    await expect(catat).toBeEnabled();
    await catat.click();
    await expect(log.getByRole("heading",{name:"Antrean offline · 1"})).toBeVisible();
    await log.clock.setFixedTime(Date.now()-60_000);
    let idAntrean: string | undefined;
    await log.route("**/rpc/hrd_catat_checkpoint", async (route) => {
      idAntrean=route.request().postDataJSON().data.id;
      await route.fulfill({status:400,json:{code:"P0001",message:"Lengkapi keterangan lokasi uji."}});
    },{times:1});
    const ditolak = log.waitForResponse("**/rpc/hrd_catat_checkpoint");
    await aturOffline(log,false);
    expect((await ditolak).status()).toBe(400);
    await expect(log.getByText("Lengkapi keterangan lokasi uji.",{exact:true})).toBeVisible();
    await expect(log.getByRole("heading",{name:"Antrean offline · 1"})).toBeVisible();
    await expect(log.getByRole("button",{name:"Buang dari antrean",exact:true})).toBeEnabled();
    await log.getByRole("button",{name:"Ubah keterangan",exact:true}).click();
    const editAntrean = log.getByRole("dialog",{name:"Ubah keterangan CheckPoint",exact:true});
    await editAntrean.getByLabel("Keterangan",{exact:true}).fill("Lokasi sudah diperjelas");
    const terkirim = log.waitForResponse("**/rpc/hrd_catat_checkpoint");
    await editAntrean.getByRole("button",{name:"Simpan",exact:true}).click();
    const respons = await terkirim;
    expect(respons.ok()).toBe(true);
    const catatan = await respons.json() as Baris;
    expect(catatan.id).toBe(idAntrean);
    ids.push(catatan.id);
    expect(catatan.jam_hp).toEqual(expect.any(String));
    expect(catatan.offline).toBe(true);
    expect(catatan.status).toBe("Perlu dicek");
    await expect(log.getByRole("heading",{name:/Antrean offline/})).toHaveCount(0);
    await expect(log.getByText("1 CheckPoint terkirim.",{exact:true})).toBeVisible();

    // Daftar hanya berisi CheckPoint skenario ini, walau satu DB dipakai bersama.
    await page.route("**/rest/v1/rpc/hrd_laporan_checkpoint", async (rute) => {
      const response = await rute.fetch();
      if (!response.ok()) return rute.fulfill({ response });
      const data = await response.json() as Hasil;
      await rute.fulfill({ response, json: { ...data, baris: data.baris.filter((r) => ids.includes(r.id)) } });
    });
    await page.goto(laporan);
    const tabel = page.getByRole("table",{name:"Laporan CheckPoint",exact:true});
    const tiba = tabel.getByRole("row").filter({hasText:nama});
    await expect(tiba.getByRole("cell",{name:"Perlu dicek",exact:true})).toBeVisible();
    await expect(tabel.getByRole("columnheader").nth(1)).toHaveText("Status");
    await expect(tabel.getByRole("columnheader").nth(2)).toHaveText("Offline");
    if (info.project.use.viewport?.width === 360) {
      const status = await tiba.getByText("Perlu dicek",{exact:true}).boundingBox();
      const aksi = await tiba.getByRole("cell").last().boundingBox();
      expect(status!.x + status!.width).toBeLessThanOrEqual(aksi!.x + 1);
    }
    const filterOffline = page.getByRole("button",{ name:/^Filter Offline/ });
    await filterOffline.click();
    await page.getByRole("option",{ name:"Ya",exact:true }).click();
    await page.keyboard.press("Escape");
    await expect(tabel.getByRole("row")).toHaveCount(2);
    await expect(tiba.getByRole("cell",{ name:/Offline · selisih jam/ })).toBeVisible();
    if (process.env.P38_GAMBAR === "1" && info.project.use.viewport?.width === 360) {
      await tabel.locator("..").evaluate((el) => { el.scrollLeft=108; });
    }
    await gambar(page,info,"cpOffline");
    await filterOffline.click();
    await page.getByRole("option",{ name:"Ya",exact:true }).click();
    await page.keyboard.press("Escape");
    await expect(tabel.getByRole("row").filter({hasText:"05-Caruban"})).toBeVisible();
    await tabel.locator("..").evaluate((el) => { el.scrollLeft=0; });
    const kartu = page.getByRole("region",{name:"Ringkasan CheckPoint",exact:true});
    const lipat = kartu.getByRole("button",{name:"Buka atau tutup Perlu dicek"});
    await expect(lipat).toHaveAttribute("aria-expanded","false");
    await gambar(kartu,info,"cpLaporan-tertutup");
    await lipat.click();
    const periksa = kartu.getByRole("table",{name:"Kejadian perlu dicek",exact:true});
    await expect(periksa).toBeVisible();
    await gambar(kartu,info,"cpLaporan-terbuka");
    await gambar(page,info,"cpLaporan");
    await kartu.getByRole("tab",{name:/Telat/}).click();
    await kartu.getByRole("button",{name:"Buka atau tutup Telat bulan ini"}).click();
    await expect(kartu.getByRole("table",{name:"Kejadian telat bulan ini",exact:true})).toBeVisible();
    await gambar(kartu,info,"cpKartuTelat");

    const centang = (lokasi: string) => tabel.getByRole("checkbox",{name:"Pilih Tiba "+lokasi+" "+tanggalLabel,exact:true});
    const terpilih = page.getByRole("toolbar",{name:"Aksi baris terpilih"});
    await page.getByRole("searchbox",{name:"Cari outlet"}).fill("04-Pare");
    const aksiPare = tabel.getByRole("button",{name:/^Aksi Tiba 04-Pare/});
    const selTanggal = tabel.getByRole("row").filter({hasText:"04-Pare"}).first().getByRole("cell").first();
    await expect(selTanggal).toBeVisible();
    await expect(selTanggal.getByRole("button")).toHaveCount(0);
    await aksiPare.click();
    await expect(page.getByRole("menuitem")).toHaveText(["Lihat","Tolak","Setujui"]);
    await buktiP45(page,"laporan-checkpoint");
    await page.keyboard.press("Escape");
    await expect(centang("04-Pare")).toBeEnabled();
    await centang("04-Pare").check();
    await terpilih.getByRole("button",{name:"Tolak",exact:true}).click();
    const tolak = page.getByRole("dialog",{name:/Tolak ·/});
    await expect(tolak.getByRole("button",{name:"Tolak",exact:true})).toBeDisabled();
    await tolak.getByLabel("Alasan (wajib)").fill("Foto uji tidak sesuai");
    await gambar(tolak,info,"cpTolak");
    const [tolakRespons] = await Promise.all([page.waitForResponse("**/rpc/hrd_putuskan_checkpoint", { timeout:10_000 }),
      tolak.getByRole("button",{name:"Tolak",exact:true}).click()]);
    expect(tolakRespons.ok()).toBe(true);
    await expect(page.getByText("1 CheckPoint ditolak.",{exact:true})).toBeVisible();
    await expect(tolak).toBeHidden();

    await page.getByRole("searchbox",{name:"Cari outlet"}).clear();
    await tiba.getByRole("checkbox").check();
    await centang("05-Caruban").check();
    await expect(terpilih.getByText("2 dipilih",{exact:true})).toBeVisible();
    await terpilih.getByRole("button",{name:"Setujui",exact:true}).click();
    const [setujuRespons] = await Promise.all([page.waitForResponse("**/rpc/hrd_putuskan_checkpoint", { timeout:10_000 }),
      page.getByRole("dialog",{name:/Setujui · 2/}).getByRole("button",{name:"Setujui",exact:true}).click()]);
    expect(setujuRespons.ok()).toBe(true);
    await expect(page.getByText("2 CheckPoint disetujui.",{exact:true})).toBeVisible();
    await expect(tiba.getByRole("checkbox")).toBeDisabled();

    await expect(tiba.getByRole("button",{name:/^Aksi Tiba/})).toHaveCount(0);
    await tiba.getByRole("button",{name:/^Lihat Tiba/}).click();
    const detail = page.getByRole("dialog",{name:/^Tiba ·/});
    await expect(detail.getByText("Jam HP (offline)",{exact:true})).toBeVisible();
    await expect(detail.getByText("Jam server",{exact:true})).toBeVisible();
    await expect(detail.getByText(/Offline · selisih jam/)).toBeVisible();
    if (process.env.P38_GAMBAR === "1") {
      await detail.getByText("Jam kejadian",{exact:true}).scrollIntoViewIfNeeded();
      await gambar(detail,info,"cpDetailOffline");
    }
    await expect(detail.getByText("Lokasi uji di luar radius",{exact:true})).toBeVisible();
    await expect(detail.getByText("Lokasi sudah diperjelas",{exact:true})).toBeVisible();
    await detail.getByRole("button",{name:"Siapkan foto bukti",exact:true}).click();
    await expect(detail.getByRole("link",{name:"Buka foto bukti",exact:true})).toBeVisible();
    await detail.getByRole("radio",{name:"Tepat",exact:true}).click();
    await detail.getByLabel("Alasan koreksi (wajib)").fill("Foto uji sesuai");
    await detail.getByRole("radiogroup",{name:"Barang lengkap"}).getByRole("radio",{name:"Tidak",exact:true}).click();
    await gambar(detail,info,"cpDetail");
    await detail.getByRole("button",{name:"Simpan",exact:true}).click();
    await expect(tiba.getByRole("cell",{name:"Tidak",exact:true})).toBeVisible();
    const hasil = await admin.rpc<Hasil>("hrd_laporan_checkpoint",{});
    expect(hasil.baris.filter((r) => r.id === catatan.id)).toHaveLength(1);

    await page.goto("/head-office/atur-rute/");
    const rute = page.getByRole("table",{name:"Hari rute",exact:true});
    await expect(rute.getByText("Selasa",{exact:true})).toBeVisible();
    await expect(rute.getByText("Jumat",{exact:true})).toBeVisible();
    const rutin = page.getByRole("tab",{name:"Hari rute",exact:true});
    const tabPengecualian = page.getByRole("tab",{name:"Pengecualian rute",exact:true});
    const daftarRute = page.getByRole("table",{name:"Pengecualian rute",exact:true});
    await expect(rutin).toHaveAttribute("aria-selected","true");
    await expect(daftarRute).toHaveCount(0);
    await buktiP45(page,"atur-rute-hari");
    const kolomRute = page.getByRole("button",{name:/^Kolom/});
    await expect(kolomRute).toHaveCount(1);
    await kolomRute.click();
    await expect(page.getByRole("option",{name:"Outlet",exact:true})).toHaveAttribute("aria-checked","true");
    await page.keyboard.press("Escape");
    await tabPengecualian.click();
    await expect(tabPengecualian).toHaveAttribute("aria-selected","true");
    await expect(rute).toHaveCount(0);
    await expect(daftarRute).toBeVisible();
    await expect(kolomRute).toHaveCount(1);
    await kolomRute.click();
    await expect(page.getByRole("option",{name:"Jenis",exact:true})).toBeVisible();
    await expect(page.getByRole("option",{name:"Outlet",exact:true})).toHaveCount(0);
    await page.keyboard.press("Escape");
    const bilahPengecualian = page.getByRole("toolbar",{name:"Pencarian dan filter Pengecualian rute"});
    expect(await bilahPengecualian.evaluate((bar) =>
      !!(bar.compareDocumentPosition(document.querySelector('[role="tablist"][aria-label="Daftar rute"]')!) &
        Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    await bilahPengecualian.getByRole("button",{name:"Tambah pengecualian",exact:true}).click();
    await pilihTanggal(page,pengecualian);
    const ruteDialog = page.getByRole("dialog",{name:"Tambah pengecualian",exact:true});
    await ruteDialog.getByRole("combobox",{name:"Jenis pengecualian"}).click();
    await page.getByRole("option",{name:"Diganti",exact:true}).click();
    await ruteDialog.getByLabel("Keterangan",{exact:true}).fill("Rute uji");
    const [ruteSimpan] = await Promise.all([page.waitForResponse("**/rpc/hrd_simpan_rute"),
      ruteDialog.getByRole("button",{name:"Simpan",exact:true}).click()]);
    expect(ruteSimpan.ok()).toBe(true);
    perluBersihkanRute = true;
    await expect(page.getByRole("table",{name:"Pengecualian rute",exact:true}).getByText("Rute uji",{exact:true})).toBeVisible();
    await gambar(page,info,"aturRute");
    await buktiP45(page,"atur-rute-pengecualian");
  } finally {
    try {
      await page.unrouteAll({ behavior: "wait" });
      sql(`delete from hrd.log_checkpoint c using fixture where c.pelaku=(d->>'pelaku')::uuid`,kepemilikan);
      if (perluBersihkanRute) {
        const hapus = await admin.permintaan("rpc/hrd_simpan_rute",{ mode:"pengecualian",tanggal:pengecualian,aksi:"hapus" });
        expect(hapus.ok).toBe(true);
      }
    } finally { await Promise.all([page.context().close(),log.context().close()]); }
  }
});
