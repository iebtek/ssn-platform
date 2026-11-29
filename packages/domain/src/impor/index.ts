import { nonNegative } from "#domain/decimal";
import { unitFactor } from "#domain/units";

type Cell = string | number | null | undefined;
type Rows = readonly (readonly Cell[])[];
export interface SumberImpor { bahan: Rows; produk: Rows; supplier: Rows }
type Sumber = keyof SumberImpor;
type Catatan = { sumber: Sumber; baris: number; jenis: "dilewati" | "peringatan" | "koreksi"; alasan: string; nilai?: string };
type Satuan = { satuan: string; konversi_ke_dasar: string };
const teks = (v: Cell) => String(v ?? "").trim();
const key = (s: string) => s.trim().toLowerCase();
const namaCK = (s: string) => key(s).replace(/^ck[ -]*/, "").replace(/[^a-z0-9]/g, "");
const daftar = (s: string) => new Set(s.split("|").map(namaCK));

// Keputusan 143: hanya 17 produk ini di blok awal. Satu bahan memiliki pola SKU serupa.
const produkDiMaster = daftar("Bumbu Kencur|Premix Seblak Otentik Sunda|Premix Seblak Favorit Ngambek|Bumbu Kuning|Sambal Seblak|Chilli Oil|Minyak Bawang|Ayam Tabur|Wonton|Dimsum|Tahu Baso|Bakso|Snack Basreng|Snack Sus Coklat|Chilli Oil Dimsum|Saos Mentai|Tulangan Ayam");
const unitManual = daftar("Daun Pre|Putih Telur|Sereh|Kulit Dimsum|Minyak Goreng");
const usang = daftar("Makaroni Pedas|Basreng|Dimsum MBG");
const belumJelas = daftar("Minyak Goreng|Bubuk Chocholate|Bubuk Strawberry");
const koreksiHarga = new Map([["mietelur", "750"], ["paketbotol150ml", "1800"]]);

function positif(v: Cell) {
  const s = teks(v);
  if (!s || !Number.isFinite(Number(s)) || Number(s) <= 0) return null;
  try { return nonNegative(s).decimal(12); } catch { return null; }
}

function unitKey(s: string) {
  const u = key(s).replace(/\s/g, "");
  if (["g", "gr", "gram"].includes(u)) return "g";
  if (["kg", "kilogram"].includes(u)) return "kg";
  if (["l", "lt", "liter"].includes(u)) return "l";
  if (["pc", "pcs"].includes(u)) return "pcs";
  return u;
}

function satuanBahan(base: string, tambahan: string[], warn: (why: string) => void) {
  const hasil: Satuan[] = [{ satuan: base, konversi_ke_dasar: "1" }];
  const dasar = unitKey(base.replace(/\s*\(.*$/, ""));
  const factors: Record<string,string> = Object.create(null);
  for (const label of tambahan) {
    if (!label || unitKey(label) === dasar) continue;
    const match = /^([^()]+?)\s*\(\s*(\d+(?:[.,]\d+)?)\s*([^\d()]+?)\s*\)$/i.exec(label);
    if (!match) { warn("Konversi satuan tidak terbaca"); continue; }
    const unit = match[1].trim(), name = unitKey(unit), ref = unitKey(match[3]);
    if (name === dasar || Object.hasOwn(factors, name)) { warn("Satuan berulang"); continue; }
    // Kg di dalam keterangan kemasan dapat dipakai walau bukan satuan jual tersendiri.
    const metrik = (dasar === "g" && ref === "kg") || (dasar === "ml" && ref === "l");
    if (ref !== dasar && !metrik && !Object.hasOwn(factors, ref)) {
      warn("Satuan rujukan tidak dikenal"); continue;
    }
    const n = positif(match[2].replace(",", "."));
    if (!n) { warn("Konversi harus positif"); continue; }
    factors[name] = nonNegative(n).times(metrik ? nonNegative(1000) : unitFactor({ base: dasar, conversions: factors }, ref)).decimal(12);
    hasil.push({ satuan: unit, konversi_ke_dasar: factors[name] });
  }
  return hasil;
}

export function siapkanImpor(src: SumberImpor) {
  const laporan: Catatan[] = [];
  function catat(sumber: Sumber, baris: number, jenis: Catatan["jenis"], alasan: string, nilai?: string) {
    laporan.push({ sumber, baris, jenis, alasan, ...(nilai === undefined ? {} : { nilai }) });
  }
  function tabel(sumber: Sumber, header: number, wajib: string[]) {
    const rows = src[sumber];
    const h = rows[header]?.map(teks) ?? [];
    if (!wajib.every(x => h.includes(x))) throw new Error("Judul kolom tidak sesuai: " + sumber);
    return rows.slice(header + 1).map((r, i) => ({
      baris: i + header + 2, kosong: !r.some(v => teks(v)),
      get: (name: string) => teks(r[h.indexOf(name)]), sel: (index: number) => teks(r[index]),
    }));
  }
  const seen = { bahan: new Set<string>(), produk: new Set<string>(), supplier: new Set<string>() };
  function unik(s: Sumber, baris: number, nama: string) {
    if (seen[s].has(key(nama))) {
      catat(s, baris, "dilewati", "Nama kembar");
      return false;
    }
    seen[s].add(key(nama)); return true;
  }

  let lama = false, kategori = "";
  const bahan = tabel("bahan", 1, ["Nama","SKU","Kategori","Satuan #1","Satuan #2","Satuan #3","Modal Satuan #1"]).flatMap(r => {
    if (r.kosong) return [];
    const nama = r.get("Nama"), id = namaCK(nama);
    if ([nama,r.get("Kategori"),r.get("SKU"),r.sel(1)].some(s => key(s) === "item lama")) lama = true;
    if (r.get("Kategori")) kategori = r.get("Kategori");
    const dasar = r.get("Satuan #1");
    const alasan = lama ? (nama && key(nama) !== "item lama" ? "Bahan Item Lama" : "Judul blok Item Lama") : !nama ? "Tanpa nama bahan" :
      r.baris <= 22 && produkDiMaster.has(id) ? "Produk di master bahan" : !dasar ? "Tanpa satuan dasar" : "";
    if (alasan) { catat("bahan", r.baris, "dilewati", alasan); return []; }
    if (!unik("bahan", r.baris, nama)) return [];
    const warn = (why: string) => catat("bahan", r.baris, "peringatan", why);
    const extras = [r.get("Satuan #2"), r.get("Satuan #3")];
    if (unitManual.has(id) && extras.some(Boolean)) warn("Satuan tambahan perlu dilengkapi Inventory");
    const satuan = satuanBahan(dasar, unitManual.has(id) ? [] : extras, warn);
    let harga = positif(r.get("Modal Satuan #1"));
    // Nama paket pada lembar dapat diikuti keterangan tambahan.
    const kodeHarga = /^ck[- ]*paket botol 150\s*ml\b/i.test(nama) ? "paketbotol150ml" : id;
    const koreksi = koreksiHarga.get(kodeHarga);
    if (koreksi) {
      harga = koreksi; catat("bahan", r.baris, "koreksi", "Harga modal awal keputusan 142", harga);
    }
    if (!harga) warn("Harga modal kosong atau tidak valid");
    return [{ nama, sku: r.get("SKU") || null, kategori: kategori || null, satuan, harga_modal_awal: harga }];
  });

  let arsip = false, kategoriProduk = "", terakhir = "";
  const indukStok = new Set<string>();
  const produk = tabel("produk", 1, ["Nama Produk","Kategori","Hasil Produksi","Satuan","Konversi (g/pcs)","Kemasan"]).flatMap(r => {
    if (r.kosong) return [];
    const nama = r.get("Nama Produk"), id = namaCK(nama);
    if (r.get("Kategori")) { kategoriProduk = r.get("Kategori"); arsip = false; }
    if (["riset","resep lama","old"].includes(key(nama))) arsip = true;
    const nonaktif = arsip || /\b(?:old|riset)\b/i.test(nama);
    if (nonaktif || usang.has(id) || id === "bumbukuahcreamykerry" || !nama) {
      catat("produk", r.baris, "dilewati", id === "bumbukuahcreamykerry" ? "Di luar impor keputusan 142" :
        nonaktif ? "Old/Riset" : nama ? "Produk usang" : "Tanpa nama produk");
      terakhir = ""; return [];
    }
    if (key(nama) === terakhir && !r.get("Hasil Produksi")) { catat("produk", r.baris, "dilewati", "Lanjutan resep fase 2"); return []; }
    terakhir = key(nama);
    if (!unik("produk", r.baris, nama)) return [];
    // Satuan di N adalah satuan hasil. Header Satuan juga dipakai di F dan P.
    const adonan = id === "adonanwonton";
    const satuan = r.sel(13) || (adonan ? "gram" : "");
    if (!satuan) { catat("produk", r.baris, "dilewati", "Tanpa satuan hasil"); return []; }
    if (adonan && !r.sel(13)) catat("produk", r.baris, "koreksi", "Satuan hasil keputusan 48", satuan);
    const parent = nama.replace(/\s+\d+\s*(?:ml|pcs|g)$/i,"").trim();
    const calonInduk = parent !== nama ? parent : null;
    if (id === "wonton" || id === "dimsumgorengkeju") indukStok.add("adonanwonton");
    if (id === "baksokeju" || id === "tahubakso") indukStok.add("baksoayam");
    const klasifikasi = belumJelas.has(id) || positif(r.get("Hasil Produksi")) === "1" ? null : "Produksi";
    return [{ nama, kategori: kategoriProduk || null, satuan_hasil: satuan, jenis_produk: klasifikasi as string | null,
      produk_induk: calonInduk, kemasan: r.get("Kemasan") || null, konversi_per_kemasan: positif(r.get("Konversi (g/pcs)")),
      disimpan_sebagai_stok: false, baris: r.baris }];
  });
  const namaProduk = new Map(produk.map(p => [key(p.nama), p.nama]));
  for (const p of produk) {
    if (p.produk_induk && namaProduk.has(key(p.produk_induk))) {
      p.produk_induk = namaProduk.get(key(p.produk_induk))!;
      p.jenis_produk = "Kemasan_Ulang"; indukStok.add(namaCK(p.produk_induk));
    } else {
      p.produk_induk = null;
    }
    if (!p.jenis_produk) catat("produk",p.baris,"peringatan","Jenis produk perlu klasifikasi");
  }
  const supplier = tabel("supplier", 0, ["Nama","Keterangan"]).flatMap(r => {
    if (r.kosong) return [];
    const nama = r.get("Nama");
    if (!nama) { catat("supplier",r.baris,"dilewati","Tanpa nama supplier"); return []; }
    return unik("supplier",r.baris,nama) ? [{ nama, keterangan: r.get("Keterangan") || null }] : [];
  });
  const produkSiap = produk.map(p => {
    const { baris, ...data } = p;
    if (data.konversi_per_kemasan === null && data.kemasan) {
      catat("produk", baris, "peringatan", "Kemasan tanpa angka konversi");
    }
    return { ...data, disimpan_sebagai_stok: indukStok.has(namaCK(p.nama)) };
  });
  return { data: { bahan, produk: produkSiap, supplier }, laporan };
}

export * from "#domain/impor/resep";
