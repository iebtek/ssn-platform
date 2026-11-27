import { bacaCK, bolehLihatHarga, db, rekapStok } from "@ssn/db";

type Hasil<T> = { data: T[] | null; error: { message: string } | null };
export async function semua<T>(
  query: (awal: number, akhir: number) => PromiseLike<Hasil<T>>,
) {
  const hasil: T[] = [];
  for (let awal = 0; ; awal += 500) {
    const { data, error } = await query(awal, awal + 499);
    if (error) throw new Error(error.message);
    hasil.push(...(data ?? []));
    if (!data || data.length < 500) return hasil;
  }
}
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
};
export async function katalog() {
  const [bahan, produk, kategori, satuan, saldo] = await Promise.all([
    semua((a, b) =>
      db()
        .from("ck_bahan")
        .select("id,nama,sku,status,kategori_id,min_stok,monitor")
        .order("id")
        .range(a, b),
    ),
    semua((a, b) =>
      db()
        .from("ck_produk")
        .select(
          "id,nama,kode,status,kategori_id,satuan_hasil,kemasan,konversi_per_kemasan,jenis_produk",
        )
        .order("id")
        .range(a, b),
    ),
    semua((a, b) => bacaCK("ck_kategori").order("id").range(a, b)),
    semua((a, b) =>
      db()
        .from("ck_bahan_satuan")
        .select("id,bahan_id,satuan,konversi_ke_dasar,urutan,status")
        .order("id")
        .range(a, b),
    ),
    semua((a, b) =>
      db()
        .from("ck_daftar_stok")
        .select("item_id,saldo")
        .order("item_id")
        .range(a, b),
    ),
  ]);
  const kategoriMap = new Map(kategori.map((k) => [k.id, k.nama]));
  const saldoMap = new Map(saldo.map((s) => [s.item_id, s.saldo]));
  const barang: Barang[] = bahan.map((b) => {
    const units = satuan
      .filter((u) => u.bahan_id === b.id)
      .sort((x, y) => x.urutan - y.urutan);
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
      saldo: saldoMap.get(b.id) ?? 0,
      min: b.min_stok,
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
      saldo: saldoMap.get(p.id) ?? 0,
      min: null,
      monitor: false,
      bolehPilih: p.status === "aktif" && !!p.jenis_produk,
    });
  return barang.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
}
export function periode(mulai: string, akhir: string) {
  return semua((a, b) => rekapStok(mulai, akhir).order("item_id").range(a, b));
}
export function statusBarang(b: Barang, saldo: number) {
  return saldo < 0
    ? "Minus"
    : b.monitor && saldo < (b.min ?? 0)
      ? "Menipis"
      : "Normal";
}
export async function rincianStok(id: string) {
  const harga = await bolehLihatHarga();
  const [kartu, faktur, opname, terbuang, modal, riwayat] = await Promise.all([
    semua((a, b) =>
      bacaCK("ck_kartu_stok")
        .eq("item_id", id)
        .order("urutan_simpan", { ascending: false })
        .range(a, b),
    ),
    semua((a, b) =>
      db().from("ck_faktur").select("id,nomor").order("id").range(a, b),
    ),
    semua((a, b) =>
      db().from("ck_stok_opname").select("id,nomor").order("id").range(a, b),
    ),
    semua((a, b) =>
      db().from("ck_stok_terbuang").select("id,nomor").order("id").range(a, b),
    ),
    harga
      ? db()
          .from("ck_daftar_stok")
          .select("harga_modal")
          .eq("item_id", id)
          .maybeSingle()
          .throwOnError()
      : null,
    harga
      ? semua((a, b) =>
          bacaCK("ck_riwayat_harga_bahan")
            .eq("bahan_id", id)
            .order("id", { ascending: false })
            .range(a, b),
        )
      : [],
  ]);
  const dok = new Map<string, { nomor: string; href: string }>();
  for (const [slug, rows] of [
    ["faktur-pembelian", faktur],
    ["stok-opname", opname],
    ["stok-terbuang", terbuang],
  ] as const)
    for (const r of rows)
      dok.set(r.id, {
        nomor: r.nomor,
        href: "/central-kitchen/" + slug + "/?id=" + encodeURIComponent(r.id),
      });
  return { kartu, dok, modal: modal?.data?.harga_modal, harga, riwayat };
}
