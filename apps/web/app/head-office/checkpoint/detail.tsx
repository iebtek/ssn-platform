"use client";

import Link from "next/link";
import { useAkses } from "../../masuk/sesi";
import { useEffect, useState } from "react";
import { db } from "@ssn/db";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status } from "../../central-kitchen/_bersama/status";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { bucketFotoLogistik } from "./bukti";
import { formatKoordinat, jamLogistik, labelPeranLogistik, PopupLogistik } from "./popup";
import { rpcLogistik } from "./rpc";
import type { CatatanAntrean } from "./antrean";

type DokumenTiba = {
  id: string;
  nomor: string | null;
  po_outlet_id?: string | null;
  kirim_mutasi_id?: string | null;
  supplier?: string | null;
  status?: string;
  tanpa_bukti_serah?: boolean;
};

export type RingkasanTujuan = {
  nama: string;
  batas: string | null;
  status: string;
  waktu?: string;
  idCatatan?: string;
  antrean?: CatatanAntrean;
};
type Rincian = {
  foto?: string | null;
  alasan_lokasi?: string;
  penyebab_telat?: string;
  keterangan?: string;
  offline?: boolean;
  pencatat?: string;
  peran?: string | null;
  lintang?: number | null;
  bujur?: number | null;
  jarak_meter?: number | null;
  radius_meter?: number | null;
  dokumen?: DokumenTiba[];
};

export function StatusCheckpoint({ nilai }: { nilai: string }) {
  switch (nilai) {
    case "Tepat": return <Status nilai={nilai} varian="Selesai" />;
    case "Telat": return <Status nilai={nilai} varian="Gagal" />;
    case "Perlu dicek": return <Status nilai={nilai} varian="Menunggu" />;
    default: return <Status nilai={nilai} />;
  }
}

export function DialogTujuan({ tujuan, infoDokumen, fokus, tutup }: {
  tujuan: RingkasanTujuan;
  infoDokumen?: Record<string, { nomor: string; supplier: string | null }>;
  fokus?: HTMLElement | null;
  tutup: () => void;
}) {
  const [ambil] = useState(() => () => tujuan.idCatatan
    ? rpcLogistik<Rincian>("hrd_detail_checkpoint", { id: tujuan.idCatatan }) : Promise.resolve(undefined));
  const rincian = useMuatDaftar(ambil);
  const data = rincian.data ?? tujuan.antrean;
  const fotoServer = rincian.data?.foto;
  const [tautan, setTautan] = useState("");
  const [galat, setGalat] = useState("");
  const [lokal, setLokal] = useState("");
  const tampilLokasi = !!tujuan.antrean || (!!rincian.data && ("lintang" in rincian.data || "foto" in rincian.data));
  const akses = useAkses();
  const bukaPO = akses.status === "aktif" && ["owner","manager","purchasing"].includes(akses.peran);
  const bukaKirimMutasi = akses.status === "aktif" && ["owner", "manager", "purchasing", "finance"].includes(akses.peran);
  const dokumenServer = rincian.data?.dokumen ?? [];
  const dokumenAntrean = tujuan.antrean?.dokumen ?? [];
  useEffect(() => () => { if (lokal) URL.revokeObjectURL(lokal); }, [lokal]);
  return <PopupLogistik judul={tujuan.nama} keterangan="Checkpoint Logistik" fokus={fokus} tutup={tutup}>
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
      <dt>Batas tiba</dt><dd>{tujuan.batas ? tujuan.batas.slice(0, 5).replace(":", ".") + " WIB" : "Di luar jadwal"}</dd>
      <dt>{tujuan.antrean ? "Disimpan di perangkat" : "Dicatat"}</dt>
      <dd>{tujuan.waktu ? jamLogistik.format(new Date(tujuan.waktu)) + " WIB" : "—"}</dd>
      {rincian.data?.pencatat && <><dt>Pencatat</dt><dd className="wrap-anywhere">{rincian.data.pencatat}</dd></>}
      {rincian.data?.peran && <><dt>Peran</dt><dd>{labelPeranLogistik(rincian.data.peran)}</dd></>}
      <dt>Status</dt><dd><StatusCheckpoint nilai={tujuan.status} />{rincian.data?.offline && " · Offline"}</dd>
      {data?.penyebab_telat && <><dt>Penyebab telat</dt><dd>{data.penyebab_telat}</dd></>}
      {data?.keterangan && <><dt>Keterangan</dt><dd className="wrap-anywhere">{data.keterangan}</dd></>}
      {tampilLokasi && <><dt>Lokasi</dt><dd className="wrap-anywhere">{formatKoordinat(data?.lintang, data?.bujur, rincian.data?.jarak_meter, rincian.data?.radius_meter)}</dd></>}
      {data?.alasan_lokasi && <><dt>Alasan lokasi</dt><dd className="wrap-anywhere">{data.alasan_lokasi}</dd></>}
    </dl>
    {tujuan.idCatatan && rincian.menyegarkan && <GarisMemuat />}
    {rincian.galat && <GalatMuat galat={rincian.galat} coba={rincian.muat} ulangGalatBiasa />}
    {tautan || lokal ? <a href={tautan || lokal} className="w-fit text-sm underline" target="_blank" rel="noreferrer">Buka foto bukti</a> :
      (fotoServer || tujuan.antrean?.foto) && <TombolAksi aksi="lihat" onClick={async () => {
        if (tujuan.antrean) { setLokal(URL.createObjectURL(tujuan.antrean.foto)); return; }
        if (!fotoServer) return;
        const { data } = await db().storage.from(bucketFotoLogistik).createSignedUrl(fotoServer, 60);
        if (data) { setTautan(data.signedUrl); setGalat(""); }
        else setGalat("Foto sudah kedaluwarsa atau belum dapat dibuka.");
      }}>Siapkan foto bukti</TombolAksi>}
    {dokumenServer.length > 0 && <section aria-label="Dokumen saat tiba" className="grid gap-1 text-sm">
      <h3 className="font-semibold">Dokumen saat tiba</h3>
      <ul className="divide-y">
        {dokumenServer.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span className="min-w-0 wrap-anywhere">{item.nomor ?? item.id}{item.supplier ? " · " + item.supplier : ""}</span>
          <span className="inline-flex flex-wrap items-center gap-1">
            <Status nilai={item.status ?? "Diserahkan"} varian={item.status === "Diserahkan" ? "Selesai" : "Diproses"} />
            {item.tanpa_bukti_serah && <Status nilai="Tanpa bukti serah" varian="Perlu dicek" />}
            {bukaPO && item.po_outlet_id && <Link className="text-action-primary hover:underline"
              href={"/outlet/purchase-order/?id=" + encodeURIComponent(item.po_outlet_id)}>Buka PO Outlet</Link>}
            {bukaKirimMutasi && item.kirim_mutasi_id && <Link className="text-action-primary hover:underline"
              href={"/outlet/kirim-mutasi/?id=" + encodeURIComponent(item.kirim_mutasi_id)}>Buka Kirim Mutasi</Link>}
          </span>
        </li>)}
      </ul>
    </section>}
    {!tujuan.idCatatan && dokumenAntrean.length > 0 && <section aria-label="Dokumen saat tiba" className="grid gap-1 text-sm">
      <h3 className="font-semibold">Dokumen saat tiba</h3>
      <ul className="divide-y">
        {dokumenAntrean.map((item) => {
          const info = infoDokumen?.[item.id];
          const label = info ? info.nomor + (info.supplier ? " · " + info.supplier : "") : item.id;
          return <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span className="min-w-0 wrap-anywhere">{label}</span>
            {item.diserahkan
              ? <Status nilai="Menunggu kirim" varian="Menunggu" />
              : <span className="inline-flex flex-wrap items-center gap-1">
                <Status nilai="Belum diserahkan" varian="Diproses" />
                {item.alasan && <span className="text-muted-foreground">{item.alasan}</span>}
              </span>}
          </li>;
        })}
      </ul>
    </section>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
  </PopupLogistik>;
}
