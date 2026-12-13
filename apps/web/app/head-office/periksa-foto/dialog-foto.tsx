"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useEffect, useState } from "react";
import { db } from "@ssn/db";
import { ImageOff } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@ssn/ui/components/tabs";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { labelHari, labelJamWIB, labelOutlet, type BuktiAbsen, type FotoAbsen } from "./data";

export const labelJenisFoto = { masuk: "Masuk", pulang: "Pulang" } as const;

export function FotoPrivat({ bukti, besar = false }: { bukti: BuktiAbsen; besar?: boolean }) {
  const [foto, setFoto] = useState<{ jalur: string; url?: string }>();
  useEffect(() => {
    let aktif = true;
    void db().storage.from("hrd-absensi").createSignedUrl(bukti.foto, 120).then(({ data }) => {
      if (aktif) setFoto({ jalur: bukti.foto, url: data?.signedUrl });
    }, () => { if (aktif) setFoto({ jalur: bukti.foto }); });
    return () => { aktif = false; };
  }, [bukti.foto]);
  const url = foto?.jalur === bukti.foto ? foto.url : undefined;
  const [gagal, setGagal] = useState<string>();
  if (!url || gagal === url) return besar
    ? <div className="grid min-h-32 place-items-center rounded-lg bg-muted text-sm text-muted-foreground" role="status">
        {foto?.jalur !== bukti.foto ? "Memuat foto…" : "Foto belum bisa dibuka."}
      </div>
    : <ImageOff aria-hidden className="size-8 rounded-md border p-1 text-muted-foreground" />;
  // URL ditandatangani Storage privat dan hanya dipakai di layar yang memberi hak akses.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={besar ? "Foto " + labelJenisFoto[bukti.jenis] : ""}
    loading={besar ? "eager" : "lazy"} onError={() => setGagal(url)}
    className={besar ? "max-h-[46dvh] w-full rounded-md object-contain" : "size-8 shrink-0 rounded-md border object-cover"} />;
}

export function DialogFotoAbsen({ row, jenisAwal, bolehPutus, tutup, simpan, mintaTolak }: {
  row: FotoAbsen; jenisAwal: BuktiAbsen["jenis"]; bolehPutus: boolean; tutup: () => void;
  simpan: (row: FotoAbsen) => Promise<void>; mintaTolak: (row: FotoAbsen) => void;
}) {
  const [jenis, setJenis] = useState(jenisAwal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const ubah = bolehPutus && !row.terkunci;
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-xl">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>Foto absen · {formatNamaOrang(row.nama)}</DialogTitle>
        <DialogDescription>{labelOutlet(row.outlet_id,row.outlet)} · {labelHari(row.tanggal)}</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 gap-3 overflow-y-auto">
        <Tabs value={jenis} onValueChange={(v) => setJenis(v === "pulang" ? "pulang" : "masuk")}>
          <TabsList variant="line" aria-label="Foto Masuk dan Pulang" className="w-full justify-start border-b">
            {(["masuk","pulang"] as const).map((arah) => <TabsTrigger key={arah} value={arah}>
              {labelJenisFoto[arah]} {labelJamWIB(row[arah])}
            </TabsTrigger>)}
          </TabsList>
          {(["masuk","pulang"] as const).map((arah) => {
            const bukti = row.bukti.find((b) => b.jenis === arah);
            return <TabsContent key={arah} value={arah}>{bukti ? <FotoPrivat bukti={bukti} besar />
              : <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">Belum ada foto {labelJenisFoto[arah].toLowerCase()}.</p>}
            </TabsContent>;
          })}
        </Tabs>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <Button type="button" variant="outline" disabled={sibuk} onClick={tutup}>{ubah ? "Batal" : "Tutup"}</Button>
        {ubah && <>
          <TombolAksi aksi="batal" disabled={sibuk} onClick={() => mintaTolak(row)}>Tolak</TombolAksi>
          <TombolAksi aksi="setujui" utama className="max-sm:col-span-2" disabled={sibuk} onClick={async () => {
            setSibuk(true);
            setGalat("");
            try { await simpan(row); }
            catch (e) { setGalat(e instanceof Error ? e.message : "Putusan foto belum bisa disimpan."); }
            finally { setSibuk(false); }
          }}>OK</TombolAksi>
        </>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
