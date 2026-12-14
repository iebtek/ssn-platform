"use client";

import { useEffect, useState } from "react";
import { db } from "@ssn/db";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { bucketFotoLogistik } from "./bukti";
import { rpcLogistik } from "./rpc";
import type { CatatanAntrean } from "./antrean";

export type RingkasanTujuan = {
  nama: string;
  batas: string | null;
  status: string;
  waktu?: string;
  idCatatan?: string;
  antrean?: CatatanAntrean;
};
type Rincian = { foto?: string | null; alasan_lokasi?: string; penyebab_telat?: string; keterangan?: string; offline?: boolean };
const jam = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function StatusCheckpoint({ nilai }: { nilai: string }) {
  switch (nilai) {
    case "Tepat": return <Status nilai={nilai} varian="Selesai" />;
    case "Telat": return <Status nilai={nilai} varian="Gagal" />;
    case "Perlu dicek": return <Status nilai={nilai} varian="Menunggu" />;
    default: return <Status nilai={nilai} />;
  }
}

export function DialogTujuan({ tujuan, tutup }: { tujuan: RingkasanTujuan; tutup: () => void }) {
  const [ambil] = useState(() => () => tujuan.idCatatan
    ? rpcLogistik<Rincian>("hrd_detail_checkpoint", { id: tujuan.idCatatan }) : Promise.resolve(undefined));
  const rincian = useMuatDaftar(ambil);
  const data = rincian.data ?? tujuan.antrean;
  const fotoServer = rincian.data?.foto;
  const [tautan, setTautan] = useState("");
  const [galat, setGalat] = useState("");
  const [lokal, setLokal] = useState("");
  useEffect(() => () => { if (lokal) URL.revokeObjectURL(lokal); }, [lokal]);
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent className="max-h-[85dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{tujuan.nama}</DialogTitle>
        <DialogDescription>Checkpoint Logistik</DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        <dt>Batas tiba</dt><dd>{tujuan.batas ? tujuan.batas.slice(0, 5).replace(":", ".") + " WIB" : "Di luar jadwal"}</dd>
        <dt>{tujuan.antrean ? "Disimpan di perangkat" : "Dicatat"}</dt>
        <dd>{tujuan.waktu ? jam.format(new Date(tujuan.waktu)) + " WIB" : "—"}</dd>
        <dt>Status</dt><dd><StatusCheckpoint nilai={tujuan.status} />{rincian.data?.offline && " · Offline"}</dd>
        {data?.alasan_lokasi && <><dt>Alasan lokasi</dt><dd className="wrap-anywhere">{data.alasan_lokasi}</dd></>}
        {data?.penyebab_telat && <><dt>Penyebab telat</dt><dd>{data.penyebab_telat}</dd></>}
        {data?.keterangan && <><dt>Keterangan</dt><dd className="wrap-anywhere">{data.keterangan}</dd></>}
      </dl>
      {tujuan.idCatatan && rincian.menyegarkan && <GarisMemuat />}
      {rincian.galat && <GalatMuat galat={rincian.galat} coba={rincian.muat} ulangGalatBiasa />}
      {tautan || lokal ? <a href={tautan || lokal} className="text-sm underline" target="_blank" rel="noreferrer">Buka foto bukti</a> :
        (fotoServer || tujuan.antrean?.foto) && <TombolAksi aksi="lihat" onClick={async () => {
          if (tujuan.antrean) { setLokal(URL.createObjectURL(tujuan.antrean.foto)); return; }
          if (!fotoServer) return;
          const { data } = await db().storage.from(bucketFotoLogistik).createSignedUrl(fotoServer, 60);
          if (data) { setTautan(data.signedUrl); setGalat(""); }
          else setGalat("Foto sudah kedaluwarsa atau belum dapat dibuka.");
        }}>Siapkan foto bukti</TombolAksi>}
      {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    </DialogContent>
  </Dialog>;
}
