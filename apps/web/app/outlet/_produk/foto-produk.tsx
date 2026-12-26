"use client";

import { useEffect, useState } from "react";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { db } from "@ssn/db";
import { storageFotoProduk } from "../_bersama/data-produk";

async function kecilkanFoto(file: File): Promise<Blob> {
  const gambar = await createImageBitmap(file);
  const skala = Math.min(1, 540 / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.max(1, Math.round(gambar.width * skala));
  kanvas.height = Math.max(1, Math.round(gambar.height * skala));
  kanvas.getContext("2d")!.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  gambar.close();
  return new Promise((resolve, reject) => {
    kanvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("GAGAL_BLOB"))), "image/jpeg", 0.8);
  });
}

export function FotoProduk({
  fotoPath,
  boleh,
  membaca,
  setMembaca,
  setGalat,
  ubah,
}: {
  fotoPath: string | null;
  boleh: boolean;
  membaca: boolean;
  setMembaca: (v: boolean) => void;
  setGalat: (pesan: string) => void;
  ubah: (path: string | null) => void;
}) {
  const [url, setUrl] = useState<{ path: string; url: string } | null>(null);

  useEffect(() => {
    if (!fotoPath) return;
    let aktif = true;
    void storageFotoProduk()
      .createSignedUrl(fotoPath, 3600)
      .then(({ data }) => {
        if (aktif && data?.signedUrl) setUrl({ path: fotoPath, url: data.signedUrl });
      });
    return () => {
      aktif = false;
    };
  }, [fotoPath]);

  const tampil = fotoPath && url?.path === fotoPath ? url.url : null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Foto</p>
      <div className="flex items-center gap-3 md:flex-col md:items-stretch md:gap-2">
        {tampil ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tampil} alt="Foto produk" className="size-28 shrink-0 rounded-lg border object-cover md:size-44" />
        ) : (
          <div
            className="flex size-28 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed
              bg-background p-2 text-center text-xs text-muted-foreground md:size-44"
          >
            <ImageIcon aria-hidden="true" className="size-6" />
            {fotoPath ? "Memuat foto…" : "Belum ada foto"}
          </div>
        )}
        {boleh && (
          <div className="flex w-40 min-w-0 gap-2 md:w-44">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="min-h-11 flex-1 cursor-pointer focus-within:ring-2 focus-within:ring-ring md:min-h-0"
            >
              <label>
                <Upload aria-hidden="true" />
                {membaca ? "Mengunggah…" : fotoPath ? "Ganti foto" : "Pilih foto"}
                <input
                  type="file"
                  className="sr-only"
                  disabled={membaca}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    e.target.value = "";
                    setMembaca(true);
                    setGalat("");
                    try {
                      const blob = await kecilkanFoto(file);
                      const { data: sesi } = await db().auth.getUser();
                      const uid = sesi.user?.id;
                      if (!uid) throw new Error("Sesi tidak ditemukan.");
                      const jalur = `${uid}/${crypto.randomUUID()}.jpg`;
                      const { error } = await storageFotoProduk().upload(jalur, blob, {
                        contentType: "image/jpeg",
                        upsert: false,
                      });
                      if (error) throw new Error("Foto gagal diunggah.");
                      ubah(jalur);
                    } catch (err) {
                      setGalat(err instanceof Error ? err.message : "Foto gagal dibaca. Pilih gambar JPG, PNG, atau WebP.");
                    } finally {
                      setMembaca(false);
                    }
                  }}
                />
              </label>
            </Button>
            {fotoPath && (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="max-md:size-11"
                disabled={membaca}
                aria-label="Hapus foto"
                onClick={() => ubah(null)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

