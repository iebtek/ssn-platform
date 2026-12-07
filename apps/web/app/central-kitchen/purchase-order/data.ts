import { bacaCK, db, pesanGalatCK } from "@ssn/db";
import { bahanCK, izinHarga, kategoriCK, satuanCK, supplierCK } from "../_bersama/master-ck";
import { formatNumber, hargaSatuanFaktur, parseNonNegativeNumber, penerimaanSatuan } from "@ssn/domain";
import { labelPeran, type Peran } from "@ssn/domain/peran";

import type { StatusBayar } from "../faktur-pembelian/data-nota";

const tanggalWIB = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
export function hariIni() {
  return tanggalWIB.format(new Date());
}

export type Jenis = "po" | "faktur";
export type Dok = {
  id: string;
  nomor: string;
  nomorSupplier: string;
  barang: string[] | null;
  tanggal: string;
  status: string;
  supplier: string;
  catatan: string;
  total: number;
  alasan: string;
  po: string;
  dibuat: string;
  pencatat?: string;
  statusBayar?: StatusBayar;
  jatuhTempo?: string | null;
  sedangBacaNota?: boolean;
  fotoNota?: string[];
  notaLama?: boolean;
  alasanTanpaNota?: string | null;
  alasanBayar?: string;
  umurCek?: number;
  ringkasanCek?: string;
  selisihCek?: number | null;
};
export type Baris = {
  bahan: string;
  namaPO?: string;
  aktifPO?: boolean;
  satuan: string;
  jumlah: string;
  harga: string;
  nominal?: string;
  hargaAsli?: number;
  hargaPO?: number;
  satuanPO?: string;
  faktorPO?: number;
  satuanDasar?: string;
  isiSebenarnya?: string;
  dipesanDasar?: number;
  laluDasar?: number;
  dariNota?: boolean;
  hargaManual?: boolean;
  nilaiTersimpan?: number;
  ref?: string;
  dipesan?: number;
  lalu: number;
  faktor: number;
};

export function isiPenerimaan(b: Baris) {
  return penerimaanSatuan(parseNonNegativeNumber(b.jumlah) ?? 0, b.faktor,
    parseNonNegativeNumber(b.isiSebenarnya ?? "") ?? null);
}

export function hargaAwalPO(b: Baris) {
  return b.hargaPO == null ? undefined : hargaSatuanFaktur(b.hargaPO, b.faktorPO ?? b.faktor, isiPenerimaan(b).faktor);
}

async function semua<T>(
  query: (
    awal: number,
    akhir: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
) {
  const hasil: T[] = [];
  for (let awal = 0; ; awal += 500) {
    const { data, error } = await query(awal, awal + 499);
    if (error) throw new Error(pesanGalatCK(error));
    hasil.push(...(data ?? []));
    if (!data || data.length < 500) return hasil;
  }
}

async function pemasok() {
  return (await supplierCK()).map((s) => ({
    id: s.id!, nama: s.nama!, aktif: s.status === "aktif", alamat: s.alamat, kota: s.kota, telepon: s.telepon,
  }));
}

export async function masterPembelian(mode: "pemilih" | "detail" = "pemilih") {
  const [izin, supplier, bahan, satuan, kategori] = await Promise.all([
    izinHarga(), pemasok(), bahanCK(), satuanCK(), mode === "pemilih" ? kategoriCK() : [],
  ]);
  const namaKategori = new Map(kategori.map((k) => [k.id, k.nama]));
  return {
    izin, supplier, satuan,
    bahan: bahan.map((s) => ({
      id: s.id!, nama: s.nama!, sku: s.sku!,
      kategori: namaKategori.get(s.kategori_id ?? "") ?? "Tanpa kategori", aktif: s.status === "aktif",
    })),
  };
}

const kolomDok = "id,nomor,tanggal,status,supplier_id,catatan,total,alasan_void,dibuat_pada";
type RowDok = Pick<
  NonNullable<Awaited<ReturnType<typeof bacaCK<"ck_purchase_order">>>["data"]>[number],
  "id" | "nomor" | "tanggal" | "status" | "supplier_id" | "catatan" | "total" | "alasan_void" | "dibuat_pada"
> & { po_id?: string | null; nomor_supplier?: string | null; barang?: string[] | null; peran_pembuat?: Peran | null;
  sedang_baca_nota?: boolean;
  jatuh_tempo?: string | null;
  foto_nota?: string[]; status_bayar?: StatusBayar | null; nota_lama?: boolean; alasan_tanpa_nota?: string | null; alasan_bayar?: string | null;
  ringkasan_cek?: string | null; selisih_cek?: number | null; diubah_pada?: string | null; };

function dok(d: RowDok): Dok {
  return {
    id: d.id!, nomor: d.nomor!, nomorSupplier: d.nomor_supplier ?? "", barang: d.barang ?? null,
    tanggal: d.tanggal!, status: d.status!, jatuhTempo: d.jatuh_tempo,
    supplier: d.supplier_id!, catatan: d.catatan ?? "", total: d.total ?? 0,
    alasan: d.alasan_void ?? "", po: d.po_id ?? "", dibuat: tanggalWIB.format(new Date(d.dibuat_pada!)),
    fotoNota: d.foto_nota, statusBayar: d.status_bayar ?? undefined, sedangBacaNota: d.sedang_baca_nota, notaLama: d.nota_lama, alasanTanpaNota: d.alasan_tanpa_nota,
    alasanBayar: d.alasan_bayar ?? undefined, umurCek: Math.floor((Date.now() - new Date(d.diubah_pada ?? d.dibuat_pada!).getTime()) / 86400000),
    ringkasanCek: d.ringkasan_cek ?? undefined, selisihCek: d.selisih_cek,
    pencatat: d.peran_pembuat ? labelPeran[d.peran_pembuat] : "—",
  };
}

export async function daftarPO(id?: string, hanyaTersedia = false) {
  return (await semua((a, b) => {
    const query = db().from("ck_purchase_order").select(kolomDok)
      .order("tanggal", { ascending: false }).order("nomor", { ascending: false });
    if (id) query.eq("id", id);
    if (hanyaTersedia) query.in("status", ["Menunggu", "Diproses"]);
    return query.range(a, b);
  })).map((d) => dok(d));
}

async function daftarPembelian(jenis: Jenis, id?: string) {
  const view = jenis === "po" ? "ck_purchase_order" : "ck_faktur";
  const kolom = jenis === "po" ? kolomDok : kolomDok + ",po_id,nomor_supplier,diubah_pada";
  let kolomTambahan = ["barang", "peran_pembuat", ...(jenis === "faktur" ?
    ["status_bayar", "jatuh_tempo", "sedang_baca_nota", "foto_nota", "nota_lama", "alasan_tanpa_nota", "alasan_bayar", "ringkasan_cek", "selisih_cek"] : [])];
  const baca = (pilihan: string, a: number, b: number) => {
    const query = db().from(view).select(pilihan);
    if (id !== undefined) query.eq("id", id);
    return query.order("tanggal", { ascending: false }).order("nomor", { ascending: false }).range(a, b)
      .overrideTypes<RowDok[], { merge: false }>();
  };
  return (await semua(async (a, b) => {
    while (true) {
      const hasil = await baca([kolom, ...kolomTambahan].join(","), a, b);
      const { error } = hasil;
      if (!error || !["42703", "PGRST204"].includes(error.code)) return hasil;
      const hilang = kolomTambahan.find((nama) => error.message.includes(nama));
      if (!hilang) return hasil;
      kolomTambahan = kolomTambahan.filter((nama) => nama !== hilang);
    }
  })).map(dok);
}

export async function statusNotaFaktur(ids: string[]) {
  const hasil: [RowDok["id"], Pick<Dok, "statusBayar" | "sedangBacaNota" | "alasanBayar" | "ringkasanCek" | "selisihCek">][] = [];
  for (let awal = 0; awal < ids.length; awal += 50) {
    const { data, error } = await db().from("ck_faktur")
      .select("id,status_bayar,sedang_baca_nota,alasan_bayar,ringkasan_cek,selisih_cek").in("id", ids.slice(awal, awal + 50))
      .overrideTypes<Pick<RowDok, "id" | "status_bayar" | "sedang_baca_nota" | "alasan_bayar" | "ringkasan_cek" | "selisih_cek">[], { merge: false }>();
    if (error) throw new Error(pesanGalatCK(error));
    for (const r of data ?? []) hasil.push([r.id, {
      statusBayar: r.status_bayar ?? undefined, sedangBacaNota: r.sedang_baca_nota, alasanBayar: r.alasan_bayar ?? undefined,
      ringkasanCek: r.ringkasan_cek ?? undefined, selisihCek: r.selisih_cek,
    }]);
  }
  return new Map(hasil);
}

export async function katalog(jenis: Jenis, id?: string) {
  const [izin, supplier, daftar] = await Promise.all([
    izinHarga(), pemasok(), daftarPembelian(jenis, id),
  ]);
  return { izin, supplier, daftar };
}
export type Katalog = Awaited<ReturnType<typeof katalog>>;
export async function barisPO(id: string, penerimaan = false): Promise<Baris[]> {
  const [items, sisa] = await Promise.all([
    semua((a, b) => bacaCK("ck_purchase_order_baris").eq("po_id", id).order("urutan").range(a, b)),
    semua((a, b) => bacaCK("ck_sisa_po").eq("po_id", id).order("po_baris_id").range(a, b)),
  ]);
  return items.map((r) => {
    const saldo = sisa.find((s) => s.po_baris_id === r.id) as (typeof sisa)[number] &
      { dipesan_dasar?: number; diterima_dasar?: number; satuan_dasar?: string } | undefined;
    return {
      bahan: r.bahan_id!,
      namaPO: (r as typeof r & { nama_bahan?: string }).nama_bahan,
      aktifPO: (r as typeof r & { bahan_aktif?: boolean }).bahan_aktif,
      satuan: r.satuan!,
      jumlah: penerimaan ? "" : formatNumber(r.qty ?? 0),
      hargaAsli: r.harga_satuan ?? undefined,
      hargaPO: r.harga_satuan ?? undefined,
      harga: r.harga_satuan == null ? "" : formatNumber(r.harga_satuan),
      ref: r.id!,
      dipesan: r.qty ?? 0,
      lalu: saldo?.sudah_diterima ?? 0,
      satuanPO: r.satuan!,
      faktorPO: r.konversi!,
      satuanDasar: saldo?.satuan_dasar,
      dipesanDasar: saldo?.dipesan_dasar ?? r.qty_dasar ?? (r.qty ?? 0) * r.konversi!,
      laluDasar: saldo?.diterima_dasar ?? (saldo?.sudah_diterima ?? 0) * r.konversi!,
      faktor: r.konversi!,
    };
  });
}
export async function barisDok(jenis: Jenis, d: Dok): Promise<Baris[]> {
  if (jenis === "po") return barisPO(d.id);
  const [items, asal] = await Promise.all([
    semua((a, b) => bacaCK("ck_faktur_baris").eq("faktur_id", d.id).order("urutan").range(a, b)),
    d.po ? barisPO(d.po, true) : [],
  ]);
  const tersimpan = items.map((r) => {
    const po = asal.find((b) => b.ref === r.po_baris_id);
    const isi = (r as typeof r & { isi_sebenarnya?: number | null }).isi_sebenarnya;
    return {
      ...po,
      bahan: r.bahan_id!,
      satuan: r.satuan!,
      jumlah: formatNumber(r.qty_diterima ?? 0),
      hargaAsli: r.harga_satuan ?? undefined,
      harga: r.harga_satuan == null ? "" : formatNumber(r.harga_satuan),
      ref: r.po_baris_id ?? undefined,
      dipesan: r.qty_dipesan ?? undefined,
      lalu: po?.lalu ?? 0,
      laluDasar: Math.max(0, (po?.laluDasar ?? 0) - (d.status === "Diterima" ? (r.qty_dasar ?? 0) : 0)),
      faktor: r.konversi!,
      isiSebenarnya: isi == null ? undefined : formatNumber(isi),
      nilaiTersimpan: r.subtotal ?? undefined,
      hargaManual: d.alasanTanpaNota != null && !!po &&
        r.harga_satuan !== hargaSatuanFaktur(po.hargaPO ?? 0, po.faktorPO ?? po.faktor, r.konversi!),
    };
  });
  return d.po && d.status === "Draf"
    ? asal.filter((b) => b.aktifPO !== false || tersimpan.some((item) => item.ref === b.ref)).map((b) => {
      const t = tersimpan.find((item) => item.ref === b.ref);
      return t ? { ...t, nilaiTersimpan: undefined } : b;
    })
    : tersimpan;
}

export function bisaFaktur(d: Dok) {
  return ["Menunggu", "Diproses"].includes(d.status);
}

export async function hapusDraf(jenis: Jenis, id: string) {
  // Kontrak lokal migrasi P4 sampai tipe database bersama dibuat ulang.
  type RpcHapus = (
    nama: "ck_hapus_po_draf" | "ck_hapus_faktur_draf",
    args: { data: { id: string } },
  ) => PromiseLike<{ error: { message: string; details?: string } | null }>;
  const client = db();
  const rpc = client.rpc as unknown as RpcHapus;
  const { error } = await rpc.call(client, jenis === "po" ? "ck_hapus_po_draf" : "ck_hapus_faktur_draf", {
    data: { id },
  });
  if (error) throw new Error(pesanGalatCK(error));
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}

export type AksiDok = "lihat" | "hapus" | "ubah" | "final" | "void" | "cetak" | "faktur" | "wa";

export function aksiDok(jenis: Jenis, d: Dok, kelola: boolean, finance = false): AksiDok[] {
  if (d.status === "Draf") return !finance && (jenis === "faktur" || kelola) ? ["hapus", "ubah", "final"] : [];
  const cetak: AksiDok[] = d.pencatat === undefined ? [] : ["cetak"];
  const kirim: AksiDok[] = cetak.length && (jenis === "po" ? kelola || finance : d.status === "Diterima") ? ["wa"] : [];
  if (d.statusBayar === "lunas") return [...cetak, ...kirim];
  if (d.status === "Void") return [...cetak, ...kirim];
  return [...(kelola ? ["void" as const] : []), ...cetak, ...(jenis === "po" && !finance && bisaFaktur(d) ? ["faktur" as const] : []), ...kirim];
}

export async function periksaKirimPO(id: string) {
  const hasil = await db().rpc("ck_izin_kirim_po", { data: { id } });
  if (hasil.error) throw new Error(hasil.error.code === "42501" && hasil.error.message !== "AKSES_DITOLAK"
    ? hasil.error.message : pesanGalatCK(hasil.error));
}
