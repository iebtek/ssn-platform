import { bahanCK, izinHarga, kategoriCK, satuanDasarCK, produkCK, semua } from "../_bersama/master-ck";
import { bacaCK, db, rekapStok } from "@ssn/db";
import { bulan, setelah } from "../_bersama/tanggal-ck";

export { semua } from "../_bersama/master-ck";

export function hariIni() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );
}
export type Barang = {
  id: string;
  jenis: "bahan" | "produk";
  nama: string;
  sku: string;
  kategori: string;
  dasar: string;
  satuan: { nama: string; faktor: number }[];
  saldo: number;
  min: number | null;
  monitor: boolean;
  bolehPilih: boolean;
  indukId?: string;
  kemasan?: string;
  produkUtama?: boolean;
  isiVarian?: number;
};
type SaldoKatalog = {
  item_id: string;
  saldo: number;
  produk_induk_id: string | null;
  nama_varian: string | null;
  isi_per_varian?: number | null;
};

export async function katalog() {
  const [bahan, produk, kategori, satuan, saldo] = await Promise.all([
    bahanCK(), produkCK(), kategoriCK(),
    satuanDasarCK(),
    semua<SaldoKatalog>(async (a, b) => {
      const kolom = "item_id,saldo,produk_induk_id,nama_varian";
      const query = db().from("ck_daftar_stok");
      const hasil = await query.select(`${kolom},isi_per_varian`).order("item_id").range(a, b)
        .overrideTypes<SaldoKatalog[], { merge: false }>();
      if (hasil.error?.code === "42703" && hasil.error.message.includes("isi_per_varian")) {
        return query.select(kolom).order("item_id").range(a, b);
      }
      return hasil;
    }),
  ]);
  const kategoriMap = new Map(kategori.map((k) => [k.id, k.nama]));
  const saldoMap = new Map(saldo.map((s) => [s.item_id, s]));
  const satuanMap = new Map<string, typeof satuan>();
  for (const unit of satuan) {
    const list = satuanMap.get(unit.bahan_id);
    if (list) list.push(unit);
    else satuanMap.set(unit.bahan_id, [unit]);
  }
  const barang: Barang[] = bahan.map((b) => {
    const units = satuanMap.get(b.id) ?? [];
    return {
      id: b.id,
      jenis: "bahan",
      nama: b.nama,
      sku: b.sku,
      kategori: kategoriMap.get(b.kategori_id ?? "") ?? "—",
      dasar: units[0]?.satuan ?? "",
      satuan: units
        .filter((u) => u.status === "aktif" || u.urutan === 1)
        .map((u) => ({ nama: u.satuan, faktor: u.konversi_ke_dasar }))
        .sort((a, b) => b.faktor - a.faktor),
      saldo: saldoMap.get(b.id)?.saldo ?? 0,
      min: b.monitor ? b.min_stok : null,
      monitor: b.monitor,
      bolehPilih: b.status === "aktif",
    };
  });
  for (const p of produk)
    barang.push({
      id: p.id,
      jenis: "produk",
      nama: p.nama,
      sku: p.kode,
      kategori: kategoriMap.get(p.kategori_id ?? "") ?? "—",
      dasar: p.satuan_hasil,
      satuan: [
        ...(p.kemasan && p.konversi_per_kemasan
          ? [{ nama: p.kemasan, faktor: p.konversi_per_kemasan }]
          : []),
        { nama: p.satuan_hasil, faktor: 1 },
      ],
      saldo: saldoMap.get(p.id)?.saldo ?? 0,
      indukId: p.jenis_produk === "Varian" ? saldoMap.get(p.id)?.produk_induk_id ?? undefined : undefined,
      kemasan: saldoMap.get(p.id)?.nama_varian ?? undefined,
      produkUtama: p.jenis_produk === "Produk",
      isiVarian: saldoMap.get(p.id)?.isi_per_varian ?? p.konversi_per_kemasan ?? undefined,
      min: null,
      monitor: false,
      bolehPilih: p.status === "aktif" && !!p.jenis_produk,
    });
  return barang.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}
export function periodeAwal() {
  const hari = hariIni();
  return [bulan(hari, 0), setelah(bulan(hari, 1), -1)] as const;
}

export const kunciRekap = (mulai: string, akhir: string) => "stok:rekap:" + mulai + "/" + akhir;

export type RekapBarang = Awaited<ReturnType<typeof periode>>[number];

export function periode(mulai: string, akhir: string) {
  return semua((a, b) => rekapStok(mulai, akhir).order("item_id").range(a, b)
    .overrideTypes<{ packing_masuk?: number; packing_keluar?: number }[]>());
}
export function statusBarang(b: Barang, saldo: number | null, belumDikemas = false) {
  if (saldo === null) return "—";
  if (saldo < 0) return "Minus";
  if (belumDikemas && saldo > 0) return "Menunggu packing";
  if (saldo === 0 && (b.produkUtama || b.indukId)) return "Kosong";
  return b.monitor && saldo < (b.min ?? 0) ? "Menipis" : "Normal";
}
export async function rincianStok(id: string, jenis: Barang["jenis"]) {
  const [kartu, faktur, opname, terbuang, { harga, modal, riwayat }] = await Promise.all([
    semua((a, b) =>
      bacaCK("ck_kartu_stok")
        .eq("item_id", id)
        .order("urutan_simpan", { ascending: false })
        .range(a, b),
    ),
    semua((a, b) =>
      db().from("ck_faktur").select("id,nomor,tanggal").order("id").range(a, b),
    ),
    semua((a, b) =>
      db().from("ck_stok_opname").select("id,nomor,tanggal").order("id").range(a, b),
    ),
    semua((a, b) =>
      db().from("ck_stok_terbuang").select("id,nomor,tanggal").order("id").range(a, b),
    ),
    izinHarga().then(async (harga) => {
      const [modal, riwayat] = await Promise.all([
        harga ? db().from("ck_daftar_stok").select("harga_modal").eq("item_id", id).maybeSingle().throwOnError() : null,
        harga && jenis === "bahan" ? semua((a, b) => bacaCK("ck_riwayat_harga_bahan").eq("bahan_id", id)
          .order("id", { ascending: false }).range(a, b)) : [],
      ]);
      return { harga, modal, riwayat };
    }),
  ]);
  const dok = new Map<string, { nomor: string; href: string; tanggal: string }>();
  for (const [slug, rows] of [
    ["faktur-pembelian", faktur],
    ["stok-opname", opname],
    ["stok-terbuang", terbuang],
  ] as const)
    for (const r of rows)
      dok.set(r.id, {
        nomor: r.nomor,
        href: "/central-kitchen/" + slug + "/?id=" + encodeURIComponent(r.id),
        tanggal: r.tanggal,
      });
  for (const k of kartu) {
    if (k.nota_id && k.nota_nomor && k.nota_tanggal) dok.set(k.nota_id, {
      nomor: k.nota_nomor, href: "/central-kitchen/penjualan-ke-outlet/?id=" + encodeURIComponent(k.nota_id),
      tanggal: k.nota_tanggal,
    });
  }
  // Pemindahan patokan dapat menambah baris Telat Input jauh setelah transaksi pemicunya.
  const inputDokumen = new Map(kartu
    .filter((k) => k.kolom_daftar !== "Telat Input")
    .map((k) => [k.dokumen_id + "/" + k.jenis_mutasi, k.dibuat_pada]));
  return { kartu, dok, inputDokumen, modal: modal?.data?.harga_modal, harga, riwayat };
}
