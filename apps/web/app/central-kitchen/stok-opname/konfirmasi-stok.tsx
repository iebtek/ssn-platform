"use client";

import { InfoTelatInput, type useInfoTelatInput } from "../_bersama/info-telat-input";
import { GalatMuat } from "../_bersama/muat";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@ssn/ui/components/alert-dialog";

export type AksiDokumen = "void" | "final" | "hapus";

export function KonfirmasiStok({
  dialog, nomor, alasanVoid, isiAlasan, tutup, kirim, sibuk,
  cekTelat, menungguDraf, infoTelat, galatDraf, ulangDraf,
}: {
  dialog: "" | "barang" | AksiDokumen;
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
    <AlertDialog
      open={dialog === "final" || dialog === "void" || dialog === "hapus"}
      onOpenChange={(o) => {
        if (!o) tutup();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {dialog === "void"
              ? "Void dokumen"
              : dialog === "hapus"
                ? "Hapus draf?"
                : "Simpan final?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {dialog === "void"
              ? "Pembatalan disimpan di riwayat dokumen."
              : dialog === "hapus"
                ? `Draf ${nomor} akan dihapus permanen. Nomornya tidak akan dipakai ulang.`
                : "Dokumen final memperbarui saldo stok."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {galatDraf ? <GalatMuat galat={galatDraf} coba={ulangDraf} ulangGalatBiasa /> : menungguDraf
          ? <p role="status" className="text-sm">Memuat isi draf…</p>
          : cekTelat && <InfoTelatInput hasil={infoTelat} />}
        {dialog === "void" && (
          <Field>
            <FieldLabel htmlFor="alasan-void">Alasan Void</FieldLabel>
            <Textarea
              id="alasan-void"
              className={"min-h-30 bg-background dark:bg-background"}
              rows={4}
              value={alasanVoid}
              onChange={(e) => isiAlasan(e.target.value)}
            />
          </Field>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={sibuk || (dialog === "void" && !alasanVoid.trim()) ||
              menungguDraf || !!galatDraf || (cekTelat && (infoTelat.menyegarkan || !!infoTelat.galat))}
            onClick={() => {
              if (dialog === "void" || dialog === "hapus" || dialog === "final")
                void kirim(dialog);
            }}
          >
            {dialog === "void"
              ? "Void dokumen"
              : dialog === "hapus"
                ? "Ya, hapus"
                : "Ya, simpan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
