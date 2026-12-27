"use client";

import { useId } from "react";
import { Button } from "@ssn/ui/components/button";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { wadahKeputusan, kepalaKeputusan, isiKeputusan, kakiKeputusan } from "../_bersama/dialog-keputusan";
import { Status } from "../_bersama/status";
import { tanggalTabel } from "../inventori-stok/tampilan";
import { InfoTelatInput, type useInfoTelatInput } from "../_bersama/info-telat-input";
import { GalatMuat } from "../_bersama/muat";
import { DialogHapus, DialogVoid } from "../_bersama/dialog-konfirmasi";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@ssn/ui/components/alert-dialog";

export type AksiDokumen = "void" | "final" | "hapus" | "setujui" | "tolak";

export function keputusanTerbuang(aksi: string) {
  return aksi === "setujui" || aksi === "tolak" ? aksi : undefined;
}

export function KonfirmasiStok({
  dialog, nama, nomor, alasanVoid, isiAlasan, tutup, kirim, sibuk,
  cekTelat, menungguDraf, infoTelat, galatDraf, ulangDraf, so, tanggal, galatKeputusan, rincianSiap,
}: {
  dialog: "" | "barang" | AksiDokumen;
  nama: string;
  nomor?: string;
  alasanVoid: string;
  isiAlasan: (nilai: string) => void;
  tutup: () => void;
  kirim: (aksi: AksiDokumen) => void;
  sibuk: boolean;
  so: boolean;
  rincianSiap: boolean;
  tanggal?: string;
  galatKeputusan: string;
  cekTelat: boolean;
  menungguDraf: boolean;
  infoTelat: ReturnType<typeof useInfoTelatInput>;
  galatDraf: string;
  ulangDraf: () => void;
}) {
  const keputusan = keputusanTerbuang(dialog);
  const tolak = keputusan === "tolak";
  const idAlasan = useId();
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
          <AlertDialogTitle>{so ? "Simpan final?" : "Ajukan dokumen?"}</AlertDialogTitle>
          <AlertDialogDescription>{so
            ? "Dokumen final memperbarui saldo stok."
            : "Stok baru berkurang setelah dokumen disetujui."}</AlertDialogDescription>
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
            {so ? "Ya, simpan" : "Ajukan"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <AlertDialog open={!!keputusan} onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
      <AlertDialogContent showCloseButton={!sibuk} className={wadahKeputusan}>
        <AlertDialogHeader className={kepalaKeputusan}>
          <AlertDialogTitle>{tolak ? "Tolak dokumen?" : "Setujui dokumen?"}</AlertDialogTitle>
          <Status nilai="Menunggu persetujuan" />
        </AlertDialogHeader>
        <div className={isiKeputusan}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
            {nomor && <><dt className="text-muted-foreground">Nomor</dt><dd>{nomor}</dd></>}
            {tanggal && <><dt className="text-muted-foreground">Tanggal</dt><dd>{tanggalTabel(tanggal)}</dd></>}
          </dl>
          <AlertDialogDescription>{tolak
            ? "Stok tetap. Pengaju bisa memperbaiki dan mengajukan kembali dokumen ini."
            : "Stok akan berkurang memakai tanggal dokumen."}</AlertDialogDescription>
          {tolak && <Field>
            <FieldLabel htmlFor={idAlasan}>Alasan penolakan</FieldLabel>
            <Textarea id={idAlasan} rows={3} placeholder="Contoh: Jelaskan alasan penolakan…" required disabled={sibuk}
              value={alasanVoid} onChange={(e) => isiAlasan(e.target.value)} />
          </Field>}
          {cekTelat && <InfoTelatInput hasil={infoTelat} />}
          {galatKeputusan && <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm">{galatKeputusan}</p>}
        </div>
        <AlertDialogFooter className={kakiKeputusan}>
          <AlertDialogCancel disabled={sibuk}>Batal</AlertDialogCancel>
          <Button type="button" variant={tolak ? "destructive" : "default"}
            disabled={sibuk || !rincianSiap || !keputusan || (tolak && !alasanVoid.trim()) || (!tolak && (infoTelat.menyegarkan || !!infoTelat.galat))}
            onClick={() => { if (keputusan) kirim(keputusan); }}>
            {tolak ? "Tolak" : "Setujui"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
