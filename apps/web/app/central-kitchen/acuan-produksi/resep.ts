import {
  ambilDrafAcuan, hitungModalAcuan, hitungModalKemasanAcuan, modalKemasanVersiAcuan,
  modalPackingAcuan, namaStokAcuan, nilaiResepAcuan, type JadwalOpname, type VersiAcuan,
} from "@ssn/domain";

export { jenisProduk, skalaModal } from "@ssn/domain";
export type Bahan = { id: string; nama: string; satuan: string; harga?: number; jualOutlet?: number };
export type BarisResep = VersiAcuan<number>["baris"][number] & { catatan?: string | null };
export type Packing = {
  id: string; kode: string; nama: string; satuanId: string; aktif: boolean; baris: BarisResep[]; modalDb?: number | null;
};
export type Versi = Omit<VersiAcuan<number>, "baris" | "kemasan"> & {
  id?: string; perluTinjau?: boolean; hasilSampinganId?: string | null;
  baris: BarisResep[];
  kemasan: (VersiAcuan<number>["kemasan"][number] & { varianId?: string; modalDb?: number | null })[];
  modalDb?: { resep: { harga: Record<string, { n: number; d: number } | null>;
    bahan: number | null; tambahan: number | null; batch: number | null; perSatuan: number | null } };
};
export type Produk = {
  id: string; kode: string; nama: string; kategoriId: string; jenis: NonNullable<Versi["jenis"]>; satuan: string;
  aktif: boolean; versi: Versi[]; pernahImpor?: boolean; terhapus?: boolean; hasilRealAwal?: number;
  jadwalOpname?: JadwalOpname | null;
};

export function angkaModal(nilai: { decimal: (places?: number) => string } | number | string | null | undefined) {
  return nilai == null ? Number.NaN : typeof nilai === "object" ? Number(nilai.decimal(15)) : Number(nilai);
}

export function hitungModal(subtotal: number[], persen: number, hasil: number) {
  const { bahan, tambahan, batch, perSatuan } = hitungModalAcuan(subtotal.map(hargaAtauKosong), persen, hasil);
  return { bahan: angkaModal(bahan), tambahan: angkaModal(tambahan), batch: angkaModal(batch), perSatuan: angkaModal(perSatuan) };
}

const hargaAtauKosong = (harga: number) => Number.isFinite(harga) ? harga : null;

export function hitungModalKemasan(isi: number, modalPerSatuan: number, modalPacking: number) {
  return angkaModal(hitungModalKemasanAcuan(isi, hargaAtauKosong(modalPerSatuan), hargaAtauKosong(modalPacking)));
}

export function modalPacking(packing: Packing, bahan: Bahan[]) {
  return angkaModal(modalPackingAcuan(packing, bahan).total);
}

export function modalKemasanVersi(versi: Versi, kemasan: Versi["kemasan"][number], perSatuan: number, packing: Packing, bahan: Bahan[]) {
  return angkaModal(modalKemasanVersiAcuan(versi, kemasan, hargaAtauKosong(perSatuan), packing, bahan));
}

export function namaStok(produk: Produk, packing: Packing) {
  return namaStokAcuan(produk.nama, packing.nama);
}

export function nilaiResep(produk: Produk, versi: Versi, semua: Produk[], bahan: Bahan[]) {
  const { modal, harga, tanpaHarga } = nilaiResepAcuan(produk, versi, semua, bahan);
  return {
    modal: { bahan: angkaModal(modal.bahan), tambahan: angkaModal(modal.tambahan), batch: angkaModal(modal.batch), perSatuan: angkaModal(modal.perSatuan) },
    harga: new Map(Object.entries(harga).map(([id, nilai]) => [id, angkaModal(nilai)])),
    tanpaHarga,
  };
}

export function ambilDraf(produk: Produk): Versi {
  return ambilDrafAcuan(produk.versi);
}
