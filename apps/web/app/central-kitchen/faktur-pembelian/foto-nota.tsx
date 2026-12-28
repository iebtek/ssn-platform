"use client";

import { Camera, FileImage, ImagePlus, Trash2, ZoomIn } from "lucide-react";
import { useEffect, useState } from "react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { siapkanFoto } from "../stok-terbuang/berkas";
import { storageNota } from "./data-nota";

export async function unggahNota(files: File[]) {
  const { data } = await db().auth.getSession();
  if (!data.session) throw new Error("Sesi berakhir. Masuk kembali.");
  const id = data.session.user.id;
  const jalur: string[] = [];
  try {
    for (const file of files) {
      const foto = await siapkanFoto(file);
      if (!foto || foto.size > 2 * 1024 * 1024) throw new Error("Foto tidak bisa dibuka atau masih lebih dari 2 MB.");
      const path = id + "/" + crypto.randomUUID() + ".jpg";
      const { error } = await storageNota().upload(path, foto, { contentType: "image/jpeg" });
      if (error) throw new Error("Foto nota gagal diunggah.");
      jalur.push(path);
    }
    return jalur;
  } catch (error) {
    if (jalur.length) await storageNota().remove(jalur);
    throw error;
  }
}

export function GaleriNota({ foto, besar = false, hapus, barang = false, simpanan = storageNota }: {
  foto: string[];
  besar?: boolean;
  barang?: boolean;
  hapus?: (path: string) => void;
  simpanan?: typeof storageNota;
}) {
  const labelFoto = barang ? "Foto barang diterima" : "Foto nota";
  const [terpilih, pilih] = useState<string>();
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!foto.length) return;
    let aktif = true;
    void simpanan().createSignedUrls(foto, 300).then(({ data }) => {
      if (aktif && data) setUrls(Object.fromEntries(data.flatMap((f) => f.path && f.signedUrl ? [[f.path, f.signedUrl]] : [])));
    });
    return () => { aktif = false; };
  }, [foto, simpanan]);
  return (
    <>
      <div className={besar ? "grid gap-2" : "flex flex-wrap gap-2"}>
        {foto.map((path, i) => (
          <div key={path} className={besar ? "min-w-0" : "flex items-center gap-2 rounded-md border bg-card p-2"}>
            <Button type="button" variant="outline" disabled={!urls[path]} onClick={() => pilih(path)}
              aria-label={"Perbesar " + labelFoto.toLowerCase() + " " + (i + 1)} className={besar ? "h-auto w-full justify-start gap-3 p-2 max-sm:border-dashed sm:flex-col" : "h-11 gap-2"}>
              {urls[path] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls[path]} alt="" className={besar ? "size-14 shrink-0 rounded border object-cover sm:h-auto sm:max-h-72 sm:w-full sm:border-0 sm:object-contain" : "size-8 rounded object-cover"} />
              ) : <FileImage />}
              <span>{besar ? <>
                <span className="block text-left font-semibold sm:hidden">{labelFoto}{foto.length > 1 ? " " + (i + 1) : ""}</span>
                <span className="block whitespace-normal text-left text-xs text-muted-foreground sm:text-center">
                  <ZoomIn className="mr-1 inline size-4 max-sm:hidden" />Ketuk untuk memperbesar
                  <span className="max-sm:hidden"> · {i + 1} dari {foto.length} foto</span>
                </span>
              </> : labelFoto + " " + (i + 1)}</span>
            </Button>
            {hapus && <Button type="button" variant="ghost" size="icon" className="text-action-bahaya"
              onClick={() => hapus(path)} aria-label={"Hapus foto nota " + (i + 1)}><Trash2 /></Button>}
          </div>
        ))}
      </div>
      <Dialog open={!!terpilih} onOpenChange={(buka) => { if (!buka) pilih(undefined); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{barang ? labelFoto : "Foto nota supplier"}</DialogTitle><DialogDescription>Lampiran Faktur Pembelian</DialogDescription></DialogHeader>
          {terpilih && urls[terpilih] &&
            // eslint-disable-next-line @next/next/no-img-element
            <img src={urls[terpilih]} alt={barang ? labelFoto : "Nota supplier"} className="max-h-[70dvh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function FotoNota({ foto, baca, dariPO, sibuk, memproses, tambah, hapus, barang = false, simpanan }: {
  foto: string[];
  simpanan?: typeof storageNota;
  baca: boolean;
  dariPO: boolean;
  sibuk: boolean;
  memproses: boolean;
  barang?: boolean;
  tambah: (files: File[], ganti?: string) => void;
  hapus: (path: string) => void;
}) {
  return (
    <section id="foto-nota" tabIndex={-1} className="grid gap-2" aria-labelledby="judul-foto-nota">
      <h3 id="judul-foto-nota" className="font-medium">{barang ? "Foto barang diterima" : "Foto nota supplier"} {!baca && <span className="text-destructive">*</span>}</h3>
      {foto.length > 0 && <GaleriNota foto={foto} barang={barang} simpanan={simpanan} hapus={baca || sibuk ? undefined : hapus} />}
      {baca && !foto.length && <p className="text-sm text-muted-foreground">Tanpa nota</p>}
      {!baca && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed bg-card p-3">
          <Camera className="size-5 shrink-0" />
          <div className={"min-w-0 flex-1" + (simpanan ? " basis-56" : "")}>
            <p className="font-medium">{foto.length ? foto.length + " dari 5 foto" : barang ? "Ambil foto barang" : "Ambil foto nota"}</p>
            <p className="text-sm text-muted-foreground">{barang ? "Kamera atau pilih dari galeri." : dariPO && foto.length
              ? "Dibaca AI setelah Simpan Final." : "Kamera atau pilih dari galeri. Pastikan semua baris harga terlihat."}</p>
          </div>
          {foto.length === 1 && <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border bg-background px-3 text-[13.5px] font-medium focus-within:ring-2 focus-within:ring-ring max-sm:text-base has-disabled:opacity-50">
            Ganti foto
            <input type="file" accept="image/*" disabled={sibuk} className="sr-only" aria-label={barang ? "Ganti foto barang" : "Ganti foto nota"}
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (file) tambah([file], foto[0]);
              }} />
          </label>}
          {foto.length < 5 && ([{ kamera: true, judul: "Buka kamera", ikon: Camera },
            { kamera: false, judul: barang ? "Pilih foto barang" : "Pilih foto nota", ikon: ImagePlus }].map(({ kamera, judul, ikon: Ikon }) => (
            <label key={judul} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border bg-background px-3 text-[13.5px] font-medium focus-within:ring-2 focus-within:ring-ring max-sm:text-base has-disabled:opacity-50">
              <Ikon className="size-4" />{judul}
              <input type="file" accept="image/*" capture={kamera ? "environment" : undefined} multiple={!kamera}
                disabled={sibuk} className="sr-only" aria-label={judul} onChange={(e) => {
                  const files = Array.from(e.currentTarget.files ?? []);
                  e.currentTarget.value = "";
                  if (files.length) tambah(files);
                }} />
            </label>
          )))}
          {memproses && <p role="status" className="w-full text-sm text-muted-foreground">Memproses foto nota…</p>}
        </div>
      )}
    </section>
  );
}
