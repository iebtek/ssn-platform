"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { db } from "@ssn/db";
import { X } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../gaya/b/_ui/dialog";
import { GalatMuat } from "../central-kitchen/_bersama/muat";
import { formatRupiah } from "../central-kitchen/_bersama/isian";
import { galatFinance } from "./galat";

const PdfBukti = lazy(() => import("./pdf-bukti"));

export type BuktiPembayaran = { bukti: string; nomor: string; supplier: string; total: number };

export function DialogBukti({ pembayaran, tutup, bucket = "fin-bukti-bayar" }: { pembayaran: BuktiPembayaran; tutup: () => void; bucket?: string }) {
  const [url, aturUrl] = useState<string>();
  const [versi, aturVersi] = useState(0);
  const [galat, aturGalat] = useState("");
  const jalur = pembayaran.bukti;
  const pdf = jalur.toLowerCase().endsWith(".pdf");

  useEffect(() => {
    let aktif = true;
    void db().storage.from(bucket).createSignedUrl(jalur, 300).then(({ data, error }) => {
      if (error || !data) throw error ?? new Error();
      if (aktif) aturUrl(data.signedUrl);
    }).catch((e: unknown) => {
      if (aktif) aturGalat(galatFinance("buka bukti", e, "Bukti pembayaran belum bisa dibuka."));
    });
    return () => { aktif = false; };
  }, [bucket, jalur, versi]);

  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={false} className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
      <DialogHeader className="shrink-0 border-b px-4 py-4 pr-10">
        <DialogTitle>Bukti pembayaran</DialogTitle>
        <DialogClose render={<Button type="button" variant="ghost" size="icon-sm" className="absolute top-2 right-2"
          aria-label="Tutup bukti" />}><X aria-hidden /></DialogClose>
      </DialogHeader>
      <div className="grid min-h-0 gap-3 overflow-y-auto p-4">
        <DialogDescription className="break-words">
          {pembayaran.nomor} · {pembayaran.supplier} · {formatRupiah(pembayaran.total)}
        </DialogDescription>
        <div className="grid min-w-0 justify-items-center rounded-lg bg-sidebar p-3">
          {galat ? <GalatMuat galat={galat} coba={() => {
            aturGalat(""); aturUrl(undefined); aturVersi((v) => v + 1);
          }} ulangGalatBiasa /> : url ? pdf
            ? <Suspense fallback={<p role="status">Memuat PDF…</p>}>
                <PdfBukti url={url} gagal={() => aturGalat("PDF bukti pembayaran belum bisa ditampilkan.")} />
              </Suspense>
            // eslint-disable-next-line @next/next/no-img-element
            : <img src={url} alt="Foto bukti pembayaran" className="max-h-[65dvh] max-w-full object-contain"
                onError={() => aturGalat("Foto bukti pembayaran belum bisa ditampilkan.")} />
            : <p role="status" className="text-muted-foreground">Memuat bukti pembayaran…</p>}
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
