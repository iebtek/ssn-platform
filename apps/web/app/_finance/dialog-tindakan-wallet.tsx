"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../gaya/b/_ui/dialog";
import { Textarea } from "../gaya/b/_ui/textarea";
import { Pilihan } from "../central-kitchen/_bersama/pilihan";
import { Isian, PesanInduk } from "../central-kitchen/_bersama/induk";
import { useMuatDaftar } from "../central-kitchen/_bersama/muat";
import { formatRupiah } from "../central-kitchen/_bersama/isian";
import { rpcPembayaran } from "./rpc";

export type AksiWallet = "ulang" | "manual" | "batal" | "ulang_hapus" | "hapus_manual" | "ulang_semua";
export type SasaranWallet = {
  id: string; nomor: string; total: number; biaya_admin?: number; akun_id?: string | null; kategori_id?: string | null;
  status_wallet?: string; wallet_bayar?: string | null; nama?: string; jumlah?: number; pesan_wallet?: string | null;
};
const judul = {
  ulang: "Coba lagi", manual: "Tandai sudah dicatat manual", batal: "Batalkan pembayaran",
  ulang_hapus: "Coba lagi hapus di Wallet", hapus_manual: "Tandai sudah dihapus di Wallet",
  ulang_semua: "Coba lagi semua yang gagal",
};
const label = { ...judul, ulang: "Kirim ulang", manual: "Tandai sudah dicatat", batal: "Batalkan" };
const hasilAksi = {
  ulang: "Pembayaran masuk antrean Wallet.", manual: "Ditandai sudah dicatat manual.",
  batal: "Pembayaran dibatalkan.", ulang_hapus: "Penghapusan masuk antrean Wallet.",
  hapus_manual: "Ditandai sudah dihapus di Wallet.", ulang_semua: "Pembayaran masuk antrean Wallet.",
};

export function aksiUntukWallet(status: string | undefined, batal: boolean, bolehUlang: boolean, bolehBatal: boolean) {
  const tindakan: AksiWallet[] = [];
  if (!batal && status === "gagal" && bolehUlang) tindakan.push("ulang", "manual");
  if (!batal && bolehBatal) tindakan.push("batal");
  if (status === "gagal_hapus" && bolehBatal) tindakan.push("ulang_hapus");
  if ((status === "gagal_hapus" || status === "hapus_manual") && bolehBatal) tindakan.push("hapus_manual");
  return tindakan;
}
export const labelAksiWallet = judul;

export function DialogTindakanWallet({ jenis, aksi, sasaran, tutup, selesai }: {
  jenis: "supplier" | "kompensasi" | "karyawan"; aksi: AksiWallet; sasaran?: SasaranWallet;
  tutup: () => void; selesai: (pesan: string) => void;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [alasan, setAlasan] = useState("");
  const [akun, pilihAkun] = useState("");
  const [kategori, pilihKategori] = useState("");
  type Pilihan = { id: string; nama: string };
  const [ambil] = useState(() => () => aksi === "ulang"
    ? rpcPembayaran<{ akun: Pilihan[]; kategori: Pilihan[] }>("fin_wallet_p44_pilihan", { jenis })
    : Promise.resolve(undefined));
  const opsi = useMuatDaftar(ambil);
  const biaya = sasaran?.biaya_admin ?? 0;
  const infoBiaya = biaya > 0 ? " + biaya admin " + formatRupiah(biaya) : "";
  const keterangan = aksi === "batal"
    ? (jenis === "supplier" ? `${sasaran?.jumlah ?? 0} Faktur kembali Siap dibayar.` : jenis === "karyawan" ? "Transfer kembali Belum dibayar." : "Kompensasi kembali Belum dibayar.")
      + (sasaran?.status_wallet === "manual"
        ? " Hapus catatan manual sendiri di Wallet, lalu tandai sudah dihapus."
        : " Catatan pembayaran dan biaya admin yang tercatat otomatis akan dihapus di Wallet.")
    : aksi === "manual" ? "Pastikan pengeluaran dan biaya admin sudah dicatat di Wallet. Aplikasi berhenti mengirimnya."
      : aksi === "hapus_manual" ? "Pastikan catatan pembayaran dan biaya admin sudah tidak ada di Wallet."
        : aksi === "ulang_semua" ? "Hanya catatan yang gagal dan belum tercatat dikirim ulang."
          : aksi === "ulang_hapus" ? "Aplikasi akan memeriksa dan menghapus catatan pembayaran ini di Wallet."
            : "Hanya catatan yang belum tercatat dikirim ulang." + (jenis === "supplier" ? " Kategori supplier tetap." : "");

  async function jalankan() {
    if (sibuk || (aksi === "batal" && !alasan.trim())) return;
    setSibuk(true); setGalat("");
    try {
      const jumlah = await rpcPembayaran<number>("fin_wallet_p44_tindakan", {
        jenis, aksi, id: sasaran?.id, wallet_bayar: sasaran?.wallet_bayar,
        ...(aksi === "batal" ? { alasan: alasan.trim() } : {}),
        ...(aksi === "ulang" ? { akun: akun || undefined, kategori: kategori || undefined } : {}),
      });
      selesai(aksi === "ulang_semua" ? `${jumlah} pembayaran masuk antrean Wallet.` : hasilAksi[aksi]);
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Aksi Wallet belum berhasil.");
    } finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={!sibuk}>
      <DialogHeader>
        <DialogTitle>{jenis === "karyawan" && aksi === "batal" ? "Batalkan transfer" : judul[aksi]}{sasaran ? " · " + sasaran.nomor : ""}?</DialogTitle>
        <DialogDescription>{sasaran && <>{sasaran.nama && sasaran.nama + " · "}{formatRupiah(sasaran.total)}{infoBiaya}. </>}{keterangan}</DialogDescription>
      </DialogHeader>
      {aksi === "ulang" && <>
        {sasaran?.pesan_wallet && <PesanInduk gagal>{sasaran.pesan_wallet}</PesanInduk>}
        {opsi.galat ? <PesanInduk gagal>{opsi.galat}</PesanInduk> : <>
          <Isian label="Akun"><Pilihan cari label="Akun" value={akun} ubah={pilihAkun} disabled={sibuk || !opsi.data}
            opsi={[{ value: "", label: opsi.data?.akun.find(({ id }) => id === sasaran?.akun_id)?.nama ?? "Tetap akun semula" },
              ...(opsi.data?.akun ?? []).map(({ id, nama }) => ({ value: id, label: nama }))]} /></Isian>
          <Isian label="Kategori"><Pilihan cari label="Kategori" value={kategori} ubah={pilihKategori} disabled={sibuk || !opsi.data}
            opsi={[{ value: "", label: opsi.data?.kategori.find(({ id }) => id === sasaran?.kategori_id)?.nama ?? "Tetap kategori semula" },
              ...(opsi.data?.kategori ?? []).map(({ id, nama }) => ({ value: id, label: nama }))]} /></Isian>
        </>}
      </>}
      {aksi === "batal" && <Isian label="Alasan pembatalan"><Textarea value={alasan} maxLength={500}
        placeholder="Contoh: Jelaskan alasan pembatalan…"
        onChange={(e) => setAlasan(e.target.value)} disabled={sibuk} /></Isian>}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <Button type="button" variant={aksi === "batal" ? "destructive" : "default"}
          disabled={sibuk || (aksi === "batal" && !alasan.trim()) || (aksi === "ulang" && !opsi.data)}
          onClick={() => void jalankan()}>{label[aksi]}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
