export const saluranTambahan = ["GrabFood", "GoFood", "ShopeeFood", "QPON", "TikTok"] as const;
export type SaluranTambahan = (typeof saluranTambahan)[number];
export type SaluranHarga = "Kasir" | SaluranTambahan;

export type HargaSaluran = {
  kasir: number | null;
  grabfood: number | null;
  gofood: number | null;
  shopeefood: number | null;
  qpon: number | null;
  tiktok: number | null;
};

export type CakupanOutlet =
  | { semua: true; outlet_ids: string[] }
  | { semua: false; outlet_ids: string[] };

export type ResepBaris = {
  ref_tipe: "master_resep" | "bahan";
  master_resep_id: string | null;
  bahan_id: string | null;
  bahan_satuan_id: string | null;
  jumlah: number;
  catatan?: string | null;
};

export type ResepData = {
  master: { id: string; jumlah: number }[];
  bahan: { bahan_id: string; bahan_satuan_id: string | null; jumlah: number }[];
};

export function hargaKosong(kasir: number | null = null): HargaSaluran {
  return { kasir, grabfood: null, gofood: null, shopeefood: null, qpon: null, tiktok: null };
}

export function hargaEfektif(harga: HargaSaluran, kanal: SaluranHarga, aktif = true): number | null {
  if (!aktif) return harga.kasir;
  if (kanal === "Kasir") return harga.kasir;
  const kunci = kanal.toLowerCase() as keyof Omit<HargaSaluran, "kasir">;
  const nilai = harga[kunci];
  return nilai !== null && nilai !== undefined ? nilai : harga.kasir;
}

export function formatRupiahProduk(nilai: number): string {
  const tanda = nilai < 0 ? "−" : "";
  return `${tanda}Rp${Math.round(Math.abs(nilai)).toLocaleString("id-ID")}`;
}

export function formatHargaTeks(nilai: number | null, isKasir = false): string {
  if (nilai === null || nilai === undefined) return isKasir ? "Belum diisi" : "Ikut Kasir";
  return formatRupiahProduk(nilai);
}

export function teksKeHarga(teks: string): number | null {
  const bersih = teks.trim();
  if (!bersih) return null;
  const angka = Number(bersih);
  return Number.isFinite(angka) && angka >= 0 ? angka : null;
}

export function hargaKeTeks(nilai: number | null | undefined): string {
  return nilai === null || nilai === undefined ? "" : String(nilai);
}

export function kodeOtomatis(awalan: "PU" | "PP" | "RS", terpakai: Iterable<string>): string {
  const set = new Set([...terpakai].map((k) => k.trim().toLowerCase()));
  let n = 1;
  while (set.has(`${awalan.toLowerCase()}-${String(n).padStart(3, "0")}`)) n += 1;
  return `${awalan}-${String(n).padStart(3, "0")}`;
}

export function normalTeks(teks: string): string {
  return teks.trim().toLowerCase();
}

export function kodeDijualOutlet(
  jualSemua: boolean,
  outletIds: string[],
  tersedia: { id: string }[],
): string[] {
  const urut = tersedia.map((o) => o.id);
  if (jualSemua) return urut;
  return urut.filter((id) => outletIds.includes(id));
}

export function menjualDiOutlet(
  jualSemua: boolean,
  outletIds: string[],
  kode: string,
  tersedia: { id: string }[],
): boolean {
  return kodeDijualOutlet(jualSemua, outletIds, tersedia).includes(kode);
}

type CakupanJual = { jual_semua: boolean; outlet_ids: string[] };

export function ekstraTampilDiKasir(
  ekstra: { id: string; status: string; berlaku: CakupanJual },
  utama: { tampil: boolean; berlaku: CakupanJual & { ekstra_ids: string[] } }[],
  outlets: { id: string }[],
  outletAktif = "semua",
): boolean {
  if (ekstra.status !== "aktif") return false;
  const cakupan = kodeDijualOutlet(ekstra.berlaku.jual_semua, ekstra.berlaku.outlet_ids, outlets);
  return utama.some(({ tampil, berlaku }) =>
    tampil && berlaku.ekstra_ids.includes(ekstra.id) &&
    kodeDijualOutlet(berlaku.jual_semua, berlaku.outlet_ids, outlets).some(
      (kode) => cakupan.includes(kode) && (outletAktif === "semua" || kode === outletAktif),
    ),
  );
}

export function pernahTerbit(aktif: boolean, riwayat: { aksi: string }[]): boolean {
  return aktif || riwayat.some(({ aksi }) => aksi === "sekarang" || aksi === "jadwal_jalan");
}

export function outletTerhalang(
  pemakaiSemua: boolean,
  pemakaiIds: string[],
  penyediaSemua: boolean,
  penyediaIds: string[],
  tersedia: { id: string }[],
): { kurang: string[]; outletBaru: boolean } | null {
  const kurang = kodeDijualOutlet(pemakaiSemua, pemakaiIds, tersedia).filter(
    (k) => !menjualDiOutlet(penyediaSemua, penyediaIds, k, tersedia),
  );
  const outletBaru = pemakaiSemua && !penyediaSemua;
  if (!kurang.length && !outletBaru) return null;
  return { kurang, outletBaru };
}

const bulanPendek = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Format waktu WIB "YYYY-MM-DDTHH:mm" menjadi teks Indonesia. */
export function formatWaktuWIB(waktu: string | null | undefined): string {
  if (!waktu) return "—";
  const cocok = waktu.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!cocok) return waktu;
  const [, tahun, bulan, hari, jam, menit] = cocok;
  return `${Number(hari)} ${bulanPendek[Number(bulan) - 1] ?? bulan} ${tahun}, ${jam}.${menit} WIB`;
}

export function sekarangWIB(nowMs: number = Date.now()): string {
  return new Date(nowMs + 7 * 3_600_000).toISOString().slice(0, 16);
}

export function waktuWIBValid(waktu: string, nowMs: number = Date.now()): string {
  const cocok = waktu.match(/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/);
  if (!cocok) return "Isi tanggal dan jam WIB yang sah.";
  if (waktu <= sekarangWIB(nowMs)) {
    return "Waktu itu sudah lewat. Pilih tanggal dan jam WIB yang belum lewat.";
  }
  return "";
}

export function marginKotorProduk(
  hargaKasir: number | null,
  modalPerOutlet: (number | null)[],
): { teks: string; rugi: boolean; catatan?: string } {
  if (hargaKasir === null || hargaKasir <= 0) return { teks: "—", rugi: false };
  const valid = modalPerOutlet.flatMap((m) => (m !== null && m > 0 ? [hargaKasir - Math.round(m)] : []));
  if (!valid.length) return { teks: "—", rugi: false };
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  const persen = (n: number) => {
    const p = Math.sign(n) * Math.round((Math.abs(n) * 1000) / hargaKasir) / 10;
    return `${p < 0 ? "−" : ""}${Math.abs(p).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
  };
  const rentang = (fn: (n: number) => string) => [...new Set([min, max].map(fn))].join(" – ");
  return {
    teks: `${rentang(persen)}\n${rentang(formatRupiahProduk)}`,
    rugi: valid.some((n) => n < 0),
    catatan: "Dari Harga Kasir, belum termasuk ekstra.",
  };
}

export function formatModalRentang(modalPerOutlet: (number | null)[], kosong = "Belum ada harga"): string {
  if (!modalPerOutlet.length) return "—";
  const lengkap = modalPerOutlet.flatMap((m) => (m === null ? [] : [Math.round(m)]));
  if (lengkap.length !== modalPerOutlet.length) return kosong;
  const min = Math.min(...lengkap);
  const max = Math.max(...lengkap);
  return min === max ? formatRupiahProduk(min) : `${formatRupiahProduk(min)} – ${formatRupiahProduk(max)}`;
}

type BahanModalRef = {
  id: string;
  satuan: { id: string; konversi_ke_dasar: number }[];
  harga_modal: Record<string, number | null>;
};

type MasterModalRef = {
  id: string;
  berlaku: { hasil_jumlah: number; resep: ResepData };
};

export function hitungModalResepOutlet(
  resep: ResepData,
  outletId: string,
  bahanList: BahanModalRef[],
  masterList: MasterModalRef[] = [],
): number | null {
  if (!resep.bahan.length && !resep.master.length) return null;
  let total = 0;
  for (const row of resep.bahan) {
    const b = bahanList.find((item) => item.id === row.bahan_id);
    if (!b) return null;
    const satuan = row.bahan_satuan_id ? b.satuan.find((s) => s.id === row.bahan_satuan_id) : b.satuan[0];
    const hargaDasar = b.harga_modal[outletId];
    if (!satuan || hargaDasar === null || hargaDasar === undefined) return null;
    total += row.jumlah * Number(satuan.konversi_ke_dasar) * Number(hargaDasar);
  }
  for (const row of resep.master) {
    const mr = masterList.find((item) => item.id === row.id);
    if (!mr || mr.berlaku.hasil_jumlah <= 0) return null;
    const modalMaster = hitungModalResepOutlet(mr.berlaku.resep, outletId, bahanList, []);
    if (modalMaster === null) return null;
    total += (row.jumlah / mr.berlaku.hasil_jumlah) * modalMaster;
  }
  return total;
}

export function takaranLengkap(resep: ResepData): boolean {
  return [...resep.master, ...resep.bahan].every((row) => Number.isFinite(row.jumlah) && row.jumlah > 0);
}

export function resepPunyaDuplikat(resep: ResepData): boolean {
  const masterSet = new Set(resep.master.map((m) => m.id));
  const bahanSet = new Set(resep.bahan.map((b) => b.bahan_id));
  return masterSet.size !== resep.master.length || bahanSet.size !== resep.bahan.length;
}

export function bahanKurangOutlet(
  reseps: ResepData[],
  outletId: string,
  bahanList: { id: string; nama: string; outlet_ids: string[] }[],
  masterList: { id: string; berlaku: { resep: ResepData } }[],
): string[] {
  const ids = reseps.flatMap((r) => [
    ...r.bahan.map((b) => b.bahan_id),
    ...r.master.flatMap((t) => masterList.find((m) => m.id === t.id)?.berlaku.resep.bahan.map((b) => b.bahan_id) ?? []),
  ]);
  return [...new Set(ids)].flatMap((id) => {
    const bahan = bahanList.find((b) => b.id === id);
    return bahan && !bahan.outlet_ids.includes(outletId) ? [bahan.nama] : [];
  });
}

export function outletHargaDiBawahModal(
  harga: HargaSaluran,
  biaya: { kode: string; modal: number | null }[],
  aktif = true,
): string[] {
  const kanal: SaluranHarga[] = ["Kasir", ...saluranTambahan];
  return biaya
    .filter((o) => o.modal !== null && kanal.some((k) => {
      const h = hargaEfektif(harga, k, aktif);
      return h !== null && h < o.modal!;
    }))
    .map((o) => o.kode);
}

export function pesanPaketTerhalang(
  paket: { nama: string; kurang: string[]; outletBaru: boolean }[],
): string {
  const semua = paket.filter((p) => p.outletBaru);
  const sebagian = paket.filter((p) => !p.outletBaru);
  const bagian: string[] = [];
  if (semua.length) {
    bagian.push(
      "Outlet masih dipakai paket " +
        semua.map((p) => p.nama).join(", ") +
        ". Paket berlaku di Semua Outlet termasuk outlet baru, sedangkan produk ini disetel Sebagian. Bereskan dengan mengatur paket ke Sebagian atau mengatur produk ini ke Semua Outlet.",
    );
  }
  if (sebagian.length) {
    bagian.push(
      "Outlet masih dipakai paket: " +
        sebagian.map((p) => p.nama + " (" + p.kurang.join(", ") + ")").join(", ") +
        ". Bereskan dulu di Produk Paket.",
    );
  }
  return bagian.join(" ");
}

export function modalResepLintasOutlet(
  resep: ResepData,
  outletIds: string[],
  bahanList: BahanModalRef[],
  masterList: MasterModalRef[] = [],
): (number | null)[] {
  return outletIds.map((id) => hitungModalResepOutlet(resep, id, bahanList, masterList));
}

export function hitungModalPaketOutlet(
  isi: { produk_utama_id: string; jumlah: number }[],
  outletId: string,
  utamaList: { id: string; berlaku: { resep: ResepData } }[],
  bahanList: BahanModalRef[],
  masterList: MasterModalRef[],
): number | null {
  if (!isi.length) return null;
  let total = 0;
  for (const row of isi) {
    const u = utamaList.find((item) => item.id === row.produk_utama_id);
    if (!u) return null;
    const modal = hitungModalResepOutlet(u.berlaku.resep, outletId, bahanList, masterList);
    if (modal === null) return null;
    total += row.jumlah * modal;
  }
  return total;
}
