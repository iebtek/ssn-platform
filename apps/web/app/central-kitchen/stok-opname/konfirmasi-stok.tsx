"use client";

import { InfoTelatInput, type useInfoTelatInput } from "../_bersama/info-telat-input";
import { GalatMuat } from "../_bersama/muat";
import { DialogHapus, DialogVoid } from "../_bersama/dialog-konfirmasi";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@ssn/ui/components/alert-dialog";

export type AksiDokumen = "void" | "final" | "hapus";

export function KonfirmasiStok({
  dialog, nama, nomor, alasanVoid, isiAlasan, tutup, kirim, sibuk,
  cekTelat, menungguDraf, infoTelat, galatDraf, ulangDraf,
}: {
  dialog: "" | "barang" | AksiDokumen;
  nama: string;
  nomor?: string;
  alasanVoid: string;
  isiAlasan: (nilai: string) => void;
  tutup: () => void;
  kirim: (aksi: AksiDokumen) => void;
  sibuk: boolean;
  cekTelat: boolean;
  menungguDraf: boolean;
  infoTelat: ReturnType<typeof useInfoTelatInput>;
  galatDraf: string;
  ulangDraf: () => void;
}) {
  return (
    <>
    <DialogVoid open={dialog === "void"} nama={nama} deskripsi="Pembatalan disimpan di riwayat dokumen."
      alasan={alasanVoid} isiAlasan={isiAlasan} sibuk={sibuk} tutup={tutup} konfirmasi={() => kirim("void")} labelAksi="Void dokumen" />
    <DialogHapus open={dialog === "hapus"} nama={"draf " + nama}
      identitas={[{ label: "Nomor", value: nomor }]}
      deskripsi={`Draf ${nomor ?? ""} akan dihapus permanen. Nomornya tidak akan dipakai ulang.`}
      sibuk={sibuk} tutup={tutup} konfirmasi={() => kirim("hapus")} />
    <AlertDialog
      open={dialog === "final"}
      onOpenChange={(o) => {
        if (!o) tutup();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Simpan final?</AlertDialogTitle>
          <AlertDialogDescription>Dokumen final memperbarui saldo stok.</AlertDialogDescription>
        </AlertDialogHeader>
        {galatDraf ? <GalatMuat galat={galatDraf} coba={ulangDraf} ulangGalatBiasa /> : menungguDraf
          ? <p role="status" className="text-sm">Memuat isi draf…</p>
          : cekTelat && <InfoTelatInput hasil={infoTelat} />}
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={sibuk || menungguDraf || !!galatDraf || (cekTelat && (infoTelat.menyegarkan || !!infoTelat.galat))}
            onClick={() => kirim("final")}
          >
            Ya, simpan
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
