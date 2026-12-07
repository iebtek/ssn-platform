"use client";

import Link from "next/link";
import { Eye } from "lucide-react";
import { StatusWallet } from "../../_finance/status-wallet";
import { bolehBayarSupplier } from "@ssn/domain/peran";
import { useAkses } from "../../masuk/sesi";
import { useEffect, useState } from "react";
import { Card } from "../../gaya/b/_ui/card";
import { Button } from "@ssn/ui/components/button";
import { GalatMuat } from "../../central-kitchen/_bersama/muat";
import { formatRupiah, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { buktiBayar, labelMetode, rpcBayar, type InfoBayar } from "./data";

export function KartuLunas({ id }: { id: string }) {
  const akses = useAkses();
  const laporan = akses.status === "aktif" && (bolehBayarSupplier(akses.peran) || akses.peran === "purchasing");
  const [info, setInfo] = useState<InfoBayar | null>();
  const [galat, setGalat] = useState<string>();
  const [versi, setVersi] = useState(0);
  const [tautan, setTautan] = useState("");
  useEffect(() => {
    let aktif = true;
    void rpcBayar<InfoBayar | null>("fin_info_bayar", { faktur: id }).then(async (hasil) => {
      if (!aktif) return;
      setInfo(hasil);
      if (!hasil) return;
      const url = await buktiBayar().createSignedUrl(hasil.bukti, 300);
      if (aktif && url.data) setTautan(url.data.signedUrl);
    }).catch((e: unknown) => { if (aktif) setGalat(e instanceof Error ? e.message : "Gagal memuat pembayaran."); });
    return () => { aktif = false; };
  }, [id, versi]);
  useEffect(() => {
    if (info?.status_wallet !== "belum_tercatat") return;
    let hidup = true;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void rpcBayar<InfoBayar | null>("fin_info_bayar", { faktur: id }).then((hasil) => {
        if (hidup && hasil) setInfo(hasil);
      }, () => {});
    }, 10_000);
    return () => { hidup = false; window.clearInterval(interval); };
  }, [id, info?.status_wallet]);
  if (galat != null) return <GalatMuat galat={galat} coba={() => { setGalat(undefined); setVersi(versi + 1); }} />;
  if (!info) return info === undefined ? <p role="status">Memuat informasi pembayaran…</p> : null;
  return <Card role="region" aria-label="Informasi pembayaran" className="gap-2 p-4 text-sm">
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
      <dt className="text-muted-foreground">Dibayar</dt>
      <dd className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span><strong>{formatTanggal(info.tanggal)}</strong> · {labelMetode[info.metode]} · oleh {info.pelaku} · {info.nomor}
          <span className="text-muted-foreground"> ({info.jumlah} Faktur, {formatRupiah(info.total)})</span></span>
        {tautan ? <a href={tautan} className="inline-flex items-center gap-1 text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] hover:underline" target="_blank" rel="noreferrer">
          <Eye className="size-4" aria-hidden />Lihat bukti</a> :
          <Button variant="link" size="sm" onClick={() => setVersi(versi + 1)}>Muat bukti</Button>}
      </dd>
      <dt className="text-muted-foreground">Wallet</dt>
      <dd className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span><StatusWallet status={info.status_wallet} />
          {info.status_wallet === "belum_tercatat" && <span className="text-muted-foreground"> · dikirim otomatis saat Wallet tersambung</span>}
          {info.pesan_wallet && <span className="text-muted-foreground"> · {info.pesan_wallet}</span>}</span>
        {laporan && <Link className="text-[color-mix(in_srgb,var(--primary)_65%,var(--foreground))] hover:underline" href="/head-office/laporan-pembayaran/">Laporan Pembayaran</Link>}
      </dd>
    </dl>
  </Card>;
}
