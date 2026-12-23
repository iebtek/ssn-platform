import { bacaCK, db, jalankanCK, pesanGalatCK } from "@ssn/db";
import { countUnits, formatNumber, parseNonNegativeNumber } from "@ssn/domain";
import { semua, type Barang } from "../inventori-stok/data";
import {
  bersihkanFoto,
  pathFoto,
  siapkanFoto,
  unggahFoto,
} from "../stok-terbuang/berkas";
export type Jenis = "opname" | "terbuang";
type HapusDraf = "ck_hapus_opname_draf" | "ck_hapus_terbuang_draf";

export async function hapusDraf(jenis: Jenis, id: string) {
  // Tipe RPC baru masih lokal ke P5 sampai tipe bersama disegarkan.
  const { error } = await (db().rpc as unknown as (
    nama: HapusDraf,
    argumen: { data: { id: string } },
  ) => PromiseLike<{ error: { message: string; details?: string } | null }>)(
    jenis === "opname" ? "ck_hapus_opname_draf" : "ck_hapus_terbuang_draf",
    { data: { id } },
  );
  if (error) throw new Error(pesanGalatCK(error), { cause: error });
  window.dispatchEvent(new Event("ssn:mutasi-ck"));
}
export type Isian = {
  id: string;
  jenis: Barang["jenis"];
  rincian: Record<string, string>;
  qty: string;
  satuan: string;
  alasan: string;
  catatan: string;
  fotoPath?: string;
  fotoBaru?: File;
};

export class FotoWajib extends Error {
  constructor(readonly barang: string[]) {
    super("Foto wajib.");
  }
}

export function baru(b: Barang): Isian {
  return {
    id: b.id,
    jenis: b.jenis,
    rincian: {},
    qty: "",
    satuan: b.dasar,
    alasan: "",
    catatan: "",
  };
}
export function units(b: Barang) {
  return {
    base: b.dasar,
    conversions: Object.fromEntries(b.satuan.map((s) => [s.nama, s.faktor])),
  };
}
export function jumlah(s: string) {
  if (!s.trim()) return null;
  const n = parseNonNegativeNumber(s);
  if (n === undefined)
    throw Error("Periksa jumlah. Gunakan koma untuk desimal.");
  return n;
}
function angkaRincian(row: Isian) {
  return Object.fromEntries(
    Object.entries(row.rincian).map(([s, v]) => [s, jumlah(v)]),
  );
}
export function fisik(row: Isian, b: Barang) {
  return countUnits(units(b), angkaRincian(row)).total;
}
type DokumenStok = {
  id: string; nomor: string; tanggal: string; status: string; catatan: string | null; barang: (string | null)[] | null;
  varian?: string[] | null;
  diubah_pada?: string | null; pernah_ditolak?: boolean;
  otomatis_sistem?: boolean; otomatis_qc?: boolean; log_rujukan_id?: string | null; log_rujukan_nomor?: string | null;
};
export async function daftar(j: Jenis): Promise<DokumenStok[]> {
  const kolom = "id,nomor,tanggal,status,catatan,barang";
  const view = j === "opname" ? "ck_stok_opname" : "ck_stok_terbuang";
  const barangBelumTersedia = Symbol();
  if (j === "opname") {
    try {
      return await semua((awal, akhir) => db().from("ck_stok_opname")
        .select(`${kolom},varian`).order("dibuat_pada", { ascending: false }).order("id").range(awal, akhir)
        .overrideTypes<DokumenStok[], { merge: false }>());
    } catch (error) {
      if (!/\b(?:barang|varian)\b/.test(String(error))) throw error;
    }
  }
  try {
    return await semua(async (awal, akhir) => {
      const query = j === "opname"
        ? db().from("ck_stok_opname").select(kolom)
        : db().from("ck_stok_terbuang").select(`${kolom},otomatis_sistem,otomatis_qc,log_rujukan_id,log_rujukan_nomor,diubah_pada,pernah_ditolak`);
      const hasil = await query.order("dibuat_pada", { ascending: false }).order("id").range(awal, akhir);
      const { error } = hasil;
      if (error && (error.code === "42703" || error.code === "PGRST204") && /\bbarang\b/.test(error.message)) {
        throw barangBelumTersedia;
      }
      return hasil;
    });
  } catch (error) {
    if (error !== barangBelumTersedia) throw error;
    const lama = await semua((a, b) => bacaCK(view).order("dibuat_pada", { ascending: false }).order("id").range(a, b));
    return lama.map((d) => ({ ...d, barang: null }));
  }
}
export async function detail(j: Jenis, id: string) {
  const garis =
    j === "opname"
      ? await semua((a, b) =>
          bacaCK("ck_stok_opname_baris")
            .eq("opname_id", id)
            .order("urutan")
            .range(a, b),
        )
      : await semua((a, b) =>
          db().from("ck_stok_terbuang_baris").select("*,ck_stok_terbuang(diubah_pada)")
            .eq("terbuang_id", id)
            .order("urutan")
            .range(a, b),
        );
  const [gerak, riwayat, metadata] = await Promise.all([
    semua((a, b) =>
      bacaCK("ck_kartu_stok")
        .eq(j === "opname" ? "posisi_id" : "dokumen_id", id)
        .order("urutan_simpan")
        .range(a, b),
    ),
    semua((a, b) =>
      bacaCK("ck_riwayat_status").eq("dokumen_id", id).order("id").range(a, b),
    ),
    j === "terbuang"
      ? db().from("ck_stok_terbuang").select("diubah_pada,pernah_ditolak").eq("id", id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const baris = garis.map((g) => {
    const opname = "stok_fisik" in g;
    const row: Isian = {
      id: g.item_id,
      jenis: g.jenis_item,
      catatan: g.catatan ?? "",
      rincian: {},
      satuan: opname ? "" : g.satuan,
      qty: !opname && g.qty != null ? formatNumber(g.qty) : "",
      alasan: opname ? "" : (g.alasan ?? ""),
      fotoPath:
        "foto_path" in g && typeof g.foto_path === "string"
          ? g.foto_path
          : undefined,
    };
    if (opname && g.rincian_satuan && typeof g.rincian_satuan === "object")
      for (const [s, n] of Object.entries(g.rincian_satuan))
        row.rincian[s] = n == null ? "" : formatNumber(Number(n));
    const telatPerDokumen = new Map<string, number>();
    for (const k of gerak) {
      if (k.item_id !== g.item_id || k.kolom_daftar !== "Telat Input") continue;
      telatPerDokumen.set(k.dokumen_id, (telatPerDokumen.get(k.dokumen_id) ?? 0) + Math.round(k.perubahan * 1000));
    }
    const aktif = [...telatPerDokumen.values()].filter((nilai) => nilai !== 0);
    const telat = aktif.reduce((jumlah, nilai) => jumlah + nilai, 0) / 1000;
    const mutasi = gerak.find(
      (k) => k.item_id === g.item_id && k.jenis_mutasi !== "void",
    );
    return {
      row,
      total: opname ? g.stok_fisik : g.qty_dasar,
      sistem: opname
        ? g.stok_sistem
        : mutasi
          ? mutasi.stok_setelah - mutasi.perubahan
          : null,
      selisih: opname ? g.selisih : null,
      telat,
      jumlahDokumen: aktif.length,
      awal: gerak.some(
        (k) => k.item_id === g.item_id && k.kolom_daftar === "Awal",
      ),
    };
  });
  return {
    baris,
    riwayat,
    diubahPada: metadata.data?.diubah_pada,
    pernahDitolak: metadata.data?.pernah_ditolak === true,
  };
}
export async function simpan(
  j: Jenis,
  id: string | undefined,
  tanggal: string,
  rows: Isian[],
  draf: boolean,
  catatan: string,
  namaBarang?: (id: string) => string,
  simpanIdDraf?: (id: string) => void,
  perbaiki?: boolean,
) {
  if (!tanggal) throw Error("Isi tanggal dokumen.");
  if (!draf && !rows.length) throw Error("Pilih barang dahulu.");
  if (
    j === "opname" &&
    !draf &&
    rows.every((r) => Object.values(r.rincian).every((v) => !v.trim()))
  )
    throw Error(
      "Belum ada stok fisik yang dihitung. Isi setidaknya satu jumlah, termasuk nol bila stok kosong.",
    );
  const dokumenLama = id;
  const doc = { id, tanggal, draf, catatan };
  if (j === "opname")
    return jalankanCK("ck_simpan_opname", {
      ...doc,
      baris: rows.map((r) => ({
        item_id: r.id,
        jenis_item: r.jenis,
        rincian_satuan: angkaRincian(r),
        catatan: r.catatan,
      })),
    });
  if (!draf) {
    const kosong = rows.filter((r) => !r.fotoBaru && !r.fotoPath);
    if (kosong.length) throw new FotoWajib(kosong.map((r) => r.id));
  }
  type DataTerbuang = Parameters<typeof jalankanCK<"ck_simpan_terbuang">>[1];
  const baris = rows.map((r) => {
    const n = jumlah(r.qty);
    if (!draf && (!n || !r.alasan))
      throw Error("Isi jumlah dan alasan pada setiap barang.");
    return {
      item_id: r.id,
      jenis_item: r.jenis,
      satuan: r.satuan,
      qty: n ?? 0,
      ...(r.alasan ? { alasan: r.alasan } : {}),
      catatan: r.catatan,
    };
  }) as DataTerbuang["baris"];
  const foto = new Map(await Promise.all(rows.flatMap((r) => r.fotoBaru
    ? [siapkanFoto(r.fotoBaru).then((blob) => {
        if (!blob) throw Error("Foto " + (namaBarang?.(r.id) ?? "barang") + " tidak bisa diproses. Pilih foto lain.");
        return [r.id, blob] as const;
      })]
    : [],
  )));
  if (foto.size) {
    const draft = await jalankanCK("ck_simpan_terbuang", { ...doc, baris, draf: true, perbaiki });
    if (!draft.id) throw Error("Nomor draf belum terbaca.");
    const idDraf = draft.id;
    id = idDraf;
    simpanIdDraf?.(idDraf);
    const drafBaris = draft.baris ?? await semua((a, b) =>
      bacaCK("ck_stok_terbuang_baris").eq("terbuang_id", idDraf).order("urutan").range(a, b),
    );
    const unggahan = [...foto].map(([item, blob]) => {
      const tujuan = drafBaris.find((b) => b.item_id === item);
      if (!tujuan) throw Error("Baris foto tidak ditemukan. Muat ulang draf.");
      return { item, blob, path: pathFoto(idDraf, tujuan.id) };
    });
    const hasilUnggahan = await Promise.allSettled(unggahan.map(({ path, blob }) => unggahFoto(path, blob)));
    const gagal = hasilUnggahan.findIndex((hasil) => hasil.status === "rejected");
    if (gagal !== -1) {
      // Tunggu semua unggahan selesai agar foto yang berhasil tetap terikat ke draf.
      await jalankanCK("ck_simpan_terbuang", { ...doc, id: idDraf, baris, draf: true }).catch(() => undefined);
      throw Error("Foto " + (namaBarang?.(unggahan[gagal].item) ?? "barang") + " gagal diunggah. Coba simpan lagi.");
    }
  }
  const hasil = await jalankanCK("ck_simpan_terbuang", { ...doc, id, baris, perbaiki }).catch(async (galat: unknown) => {
    if (id && foto.size && !draf) {
      // Simpan foto di draf apabila finalisasi menolak transaksi.
      await jalankanCK("ck_simpan_terbuang", { ...doc, id, baris, draf: true }).catch(() => undefined);
    }
    throw galat;
  });
  const idSimpan = hasil.id;
  if (idSimpan && dokumenLama) {
    try {
      const simpan = hasil.baris ?? await semua((a, b) =>
        bacaCK("ck_stok_terbuang_baris").eq("terbuang_id", idSimpan).order("urutan").range(a, b),
      );
      await bersihkanFoto(idSimpan, simpan.map((b) => pathFoto(idSimpan, b.id)));
    } catch {
      hasil.peringatan.push("Foto dari baris yang dilepas belum bisa dibersihkan.");
    }
  }
  return hasil;
}
