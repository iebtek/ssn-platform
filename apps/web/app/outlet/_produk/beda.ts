import type {
  BahanProduk,
  OutletLayak,
  VersiEkstra,
  VersiMasterResep,
  VersiPaket,
  VersiUtama,
} from "../_bersama/data-produk";
import {
  formatRupiahProduk,
  kodeDijualOutlet,
  saluranTambahan,
  type HargaSaluran,
  type ResepData,
} from "../_bersama/produk-logika";

const lain = "Isian lain juga berubah.";
const beda = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
const formatAngka = (n: number) => String(n).replace(".", ",");
const labelOutlet = (jualSemua: boolean, outletIds: string[], outlets: OutletLayak[]) => {
  if (jualSemua) return "Semua outlet";
  const jumlah = kodeDijualOutlet(false, outletIds, outlets).length;
  return jumlah ? `${jumlah} outlet` : "tidak ada outlet";
};

function bedaHarga(
  a: HargaSaluran,
  b: HargaSaluran,
  aktifA = false,
  aktifB = false,
  awalan = "",
): string[] {
  const kanal = [
    ["kasir", "Kasir"],
    ...saluranTambahan.map((s) => [s.toLowerCase(), s]),
  ] as [keyof HargaSaluran, string][];
  return [
    ...(aktifA === aktifB ? [] : [`${awalan}Harga saluran ${aktifB ? "aktif" : "nonaktif"}`]),
    ...kanal.flatMap(([kunci, label]) => {
      const lama = a[kunci];
      const baru = b[kunci];
      if (lama === baru) return [];
      const teks = (v: number | null) =>
        v === null ? (kunci === "kasir" ? "belum diisi" : "ikut Kasir") : formatRupiahProduk(v);
      return [`${awalan}Harga ${label} ${teks(lama)} menjadi ${teks(baru)}`];
    }),
  ];
}

function bedaUmum(
  a: VersiUtama | VersiPaket | VersiEkstra,
  b: VersiUtama | VersiPaket | VersiEkstra,
  outlets: OutletLayak[],
): string[] {
  const outletA = a.jual_semua ? "semua" : kodeDijualOutlet(false, a.outlet_ids, outlets).join(",");
  const outletB = b.jual_semua ? "semua" : kodeDijualOutlet(false, b.outlet_ids, outlets).join(",");
  return [
    ...(a.nama === b.nama ? [] : [`Nama ${a.nama} menjadi ${b.nama}`]),
    ...(outletA === outletB
      ? []
      : [`Outlet ${labelOutlet(a.jual_semua, a.outlet_ids, outlets)} menjadi ${labelOutlet(b.jual_semua, b.outlet_ids, outlets)}`]),
  ];
}

export function bedaBahan(
  a: ResepData["bahan"],
  b: ResepData["bahan"],
  bahanList: BahanProduk[],
): string[] {
  const ids = [...new Set([...a, ...b].map((t) => t.bahan_id))];
  return ids.flatMap((id) => {
    const bahan = bahanList.find((x) => x.id === id);
    const teks = (row?: ResepData["bahan"][number]) => {
      if (!row) return "tidak ada";
      const sat = row.bahan_satuan_id
        ? bahan?.satuan.find((s) => s.id === row.bahan_satuan_id)?.satuan
        : bahan?.satuan[0]?.satuan;
      return `${formatAngka(row.jumlah)}${sat ? ` ${sat}` : ""}`;
    };
    const lama = teks(a.find((t) => t.bahan_id === id));
    const baru = teks(b.find((t) => t.bahan_id === id));
    return lama === baru ? [] : [`${bahan?.nama ?? id} ${lama} menjadi ${baru}`];
  });
}

export function bedaMaster(a: VersiMasterResep, b: VersiMasterResep, bahanList: BahanProduk[]): string[] {
  const hasil = [
    ...(a.nama === b.nama ? [] : [`Nama ${a.nama} menjadi ${b.nama}`]),
    ...(a.hasil_jumlah === b.hasil_jumlah && a.satuan_nama === b.satuan_nama
      ? []
      : [`Hasil ${formatAngka(a.hasil_jumlah)} ${a.satuan_nama} menjadi ${formatAngka(b.hasil_jumlah)} ${b.satuan_nama}`]),
    ...bedaBahan(a.resep.bahan, b.resep.bahan, bahanList),
  ];
  return hasil.length ? hasil : [lain];
}

export function bedaUtama(
  a: VersiUtama,
  b: VersiUtama,
  outlets: OutletLayak[],
  bahanList: BahanProduk[],
): string[] {
  const hasil = [
    ...bedaUmum(a, b, outlets),
    ...bedaHarga(a.harga, b.harga, a.harga_saluran_aktif ?? false, b.harga_saluran_aktif ?? false),
    ...bedaBahan(a.resep.bahan, b.resep.bahan, bahanList),
    ...(beda(a.resep.master, b.resep.master) ? ["Master Resep yang dipakai berubah"] : []),
    ...(beda(a.ekstra_ids, b.ekstra_ids) ? ["Kelompok Ekstra yang dipasang berubah"] : []),
  ];
  return hasil.length ? hasil : [lain];
}

export function bedaPaket(a: VersiPaket, b: VersiPaket, outlets: OutletLayak[]): string[] {
  const hasil = [
    ...bedaUmum(a, b, outlets),
    ...bedaHarga(a.harga, b.harga, a.harga_saluran_aktif ?? false, b.harga_saluran_aktif ?? false),
    ...(beda(a.isi, b.isi) ? ["Isi paket berubah"] : []),
  ];
  return hasil.length ? hasil : [lain];
}

export function bedaEkstra(a: VersiEkstra, b: VersiEkstra, outlets: OutletLayak[]): string[] {
  const hasil = [
    ...bedaUmum(a, b, outlets),
    ...b.pilihan.flatMap((p) => {
      const lama = a.pilihan.find((x) => x.id === p.id);
      if (!lama) return [`Pilihan baru ${p.nama}`];
      return [
        ...bedaHarga(
          lama.harga,
          p.harga,
          lama.harga_saluran_aktif ?? false,
          p.harga_saluran_aktif ?? false,
          `${p.nama} — `,
        ),
        ...(beda(lama.resep, p.resep) ? [`${p.nama} — resep berubah`] : []),
      ];
    }),
    ...a.pilihan
      .filter((p) => !b.pilihan.some((x) => x.id === p.id))
      .map((p) => `Pilihan ${p.nama} dihapus`),
  ];
  return hasil.length ? hasil : [lain];
}
