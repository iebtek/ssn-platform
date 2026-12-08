"use client";

import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import type { HasilSinkronDokumen } from "./komunikasi-data";

export function DialogHasilSinkronDokumen({ hasil, sibuk, tutup }: {
  hasil: readonly HasilSinkronDokumen[]; sibuk: boolean; tutup: () => void;
}) {
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogTitle>Hasil sinkron</DialogTitle>
      <DialogDescription>{sibuk ? "Menyinkronkan kategori…" : "Ringkasan per kategori"}</DialogDescription>
      <ul className="grid max-h-[55dvh] gap-2 overflow-y-auto text-sm">{hasil.map((item) =>
        <li key={item.id} className="rounded-lg border p-3"><strong>{item.nama}</strong><p>{item.galat ??
          (item.jumlah === undefined ? "Sumber belum diisi." : item.jumlah + " Google Docs · " + (item.dilewati ?? 0) + " file dilewati")}</p></li>)}</ul>
      <DialogFooter><Button disabled={sibuk} onClick={tutup}>Tutup</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
