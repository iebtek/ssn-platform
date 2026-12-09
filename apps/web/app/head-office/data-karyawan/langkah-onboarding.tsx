"use client";

import { useCallback, useId, useState } from "react";
import Link from "next/link";
import { ChevronDown, CircleCheck, Eye, RotateCcw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { komunikasi, teksGalat } from "../../_hrd/komunikasi-data";
import { catatanBacaan, namaLangkah, tanggalOnboarding, type DetailOnboarding, type Langkah } from "../../_hrd/onboarding-data";
import { LembarSalinanSPK, PratinjauSalinanSPK, type SPKTersimpan } from "../../_hrd/salinan-spk";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Card } from "../../gaya/b/_ui/card";

export function LangkahOnboarding({ data, id, nama, outlet, segarkan }: {
  data: DetailOnboarding; id: string; nama: string; outlet: string; segarkan: () => void;
}) {
  const [buka, aturBuka] = useState(false);
  const [lihatSPK, aturLihatSPK] = useState(false);
  const idLangkah = useId();
  const [konfirmasi, aturKonfirmasi] = useState<Langkah>();
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const total = data.langkah.length;
  const selesai = data.jumlah === total;
  const tanggal = (nilai: string) => tanggalOnboarding.format(new Date(nilai));
  const label = konfirmasi?.tuntas ? "Batalkan centang" : "Centang";
  const tanggalSelesai = data.selesai && tanggal(data.selesai);
  return <Card role="region" aria-label="Onboarding" className="gap-3 bg-sidebar p-4">
    <div className={"flex items-center justify-between gap-2" + (selesai && !buka ? " max-sm:flex-col max-sm:items-start" : "")}>
      {selesai ? <>
        <h2 className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm font-semibold sm:text-base">
          {!buka && <CircleCheck aria-hidden className="my-auto size-4 shrink-0 text-success-foreground" />}
          {buka ? "Onboarding" : "Onboarding selesai"}
          <span className={"text-xs font-normal text-muted-foreground sm:text-sm" + (buka ? "" : " max-sm:basis-full")}>
            {buka ? "selesai " + total + " dari " + total : <><span className="max-sm:hidden">· </span>{total} dari {total} langkah</>}{tanggalSelesai && " · " + tanggalSelesai}
          </span>
        </h2>
        <Button variant="outline" size="sm" onClick={() => aturBuka(!buka)}
          aria-expanded={buka} aria-controls={idLangkah}>
          {buka ? "Tutup" : "Lihat langkah"}<ChevronDown aria-hidden className={buka ? "rotate-180" : undefined} />
        </Button>
      </> : <>
        <h2 className="text-base font-semibold">Onboarding</h2>
        <p className="text-right text-sm text-muted-foreground">{data.jumlah} dari {total} langkah · mulai {tanggal(data.mulai)}</p>
      </>}
    </div>
    {!selesai && <div role="progressbar" aria-label="Kemajuan onboarding" aria-valuemin={0} aria-valuemax={total}
      aria-valuenow={data.jumlah} className="h-2 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: (data.jumlah / total * 100) + "%" }} />
    </div>}
    <div id={idLangkah} hidden={selesai && !buka}>
      {(!selesai || buka) && <div className={"grid md:grid-cols-2 " + (selesai ? "gap-3" : "gap-y-6 md:gap-x-7")}>
      {(total > 4 ? [false, true] : [false]).map((pengelola) => <section key={String(pengelola)} className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="text-sm font-semibold">{pengelola ? "Dicentang pengelola" : "Dikerjakan karyawan"}</h3>
          <p className="text-xs text-muted-foreground">{pengelola ? "HRD, Owner, Manager" : selesai ? "Tercentang otomatis" : "tercentang otomatis"}</p>
        </div>
        <ol className="mt-2 divide-y border-t">
          {data.langkah.filter((l) => (l.langkah >= 5) === pengelola).map((l) => {
            const nama = l.nama_kategori ? "Baca " + l.nama_kategori : namaLangkah[l.langkah - 1];
            const tanpaDokumen = l.total === 0;
            return <li key={l.langkah} className={"grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-sm " + (selesai ? "py-2" : "min-h-14 py-3")}>
              {l.tuntas ? <span className="grid size-5 place-items-center rounded-full bg-success text-success-foreground">
                <CircleCheck aria-label="Selesai" className="size-3" />
              </span>
                : <span aria-label={"Langkah " + l.langkah + ", menunggu"} className="grid size-5 place-items-center rounded-full border text-xs">{l.langkah}</span>}
              <div>
                <p className="font-medium">{nama}</p>
                <p className="text-xs text-muted-foreground">
                  {tanpaDokumen ? catatanBacaan({ kelompok: data.kelompok, langkah: l.langkah, nama_kategori: l.nama_kategori ?? null }) :
                    <>
                      {l.total !== null && l.total > 0 && <>{l.dibaca ?? 0} dari {l.total} dokumen · </>}
                      {l.selesai ? (l.langkah === 4 ? "Ditandatangani " : "") + tanggal(l.selesai) : "Belum"}
                    </>}
                </p>
              </div>
              {l.langkah === 4 && data.spk && <Button variant="outline" size="sm" onClick={() => aturLihatSPK(true)}>
                <Eye aria-hidden />Lihat SPK
              </Button>}
              {pengelola && <Button variant="outline" size={l.tuntas ? "icon-sm" : "sm"}
                aria-label={l.tuntas ? "Batalkan centang " + nama : "Centang " + nama}
                title={l.tuntas ? "Batalkan centang" : undefined}
                onClick={() => { aturGalat(""); aturKonfirmasi(l); }}>
                {l.tuntas ? <RotateCcw aria-hidden /> : <><CircleCheck aria-hidden />Centang</>}
              </Button>}
              {tanpaDokumen && <Button asChild variant="outline" size="sm">
                <Link href="/head-office/dokumen/">Atur dokumen</Link>
              </Button>}
            </li>;
          })}
        </ol>
      </section>)}
    </div>}
    </div>
    {lihatSPK && <DialogSPK id={id} nama={nama} tutup={() => aturLihatSPK(false)} />}
    <Dialog open={!!konfirmasi} onOpenChange={(tampil) => { if (!tampil && !sibuk) aturKonfirmasi(undefined); }}>
      {konfirmasi && <DialogContent showCloseButton={false} className="max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none">
        <DialogTitle>{label} {namaLangkah[konfirmasi.langkah - 1]}?</DialogTitle>
        <DialogDescription>{nama} · {outlet}. {konfirmasi.tuntas
          ? "Langkah ini kembali Belum, dan onboarding kembali Berjalan."
          : "Dicatat atas nama akunmu, tanggal hari ini."}</DialogDescription>
        {galat && <p role="alert" className="rounded-md bg-warning p-3 text-warning-foreground">{galat}</p>}
        <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
          <Button variant="outline" disabled={sibuk} onClick={() => aturKonfirmasi(undefined)}>Batal</Button>
          <Button variant={konfirmasi.tuntas ? "outline" : "default"}
            className={konfirmasi.tuntas ? "border-destructive/40 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]" : undefined}
            disabled={sibuk} onClick={async () => {
            aturSibuk(true);
            try {
              await komunikasi("hrd_centang_onboarding", { id, langkah: konfirmasi.langkah, batal: konfirmasi.tuntas });
              aturKonfirmasi(undefined); segarkan();
            } catch (e) { aturGalat(teksGalat(e)); }
            finally { aturSibuk(false); }
          }}>{label}</Button>
        </DialogFooter>
      </DialogContent>}
    </Dialog>
  </Card>;
}


function DialogSPK({ id, nama, tutup }: { id: string; nama: string; tutup: () => void }) {
  const ambil = useCallback(() => komunikasi<SPKTersimpan | null>("hrd_spk_karyawan", { id }), [id]);
  const hasil = useMuatDaftar(ambil);
  const salinan = hasil.menyegarkan || hasil.galat ? null : hasil.data;
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-3xl">
      <div className="space-y-1 px-4 pt-4 pb-3 sm:px-6">
        <DialogTitle>Salinan SPK</DialogTitle>
        <DialogDescription>{nama}</DialogDescription>
      </div>
      <div className="min-w-0 overflow-y-auto px-4 sm:px-6 max-sm:[&_.ck-info-cetak]:grid-cols-1
        max-sm:[&_.ck-kop-cetak]:flex-col max-sm:[&_.ck-kop-cetak]:items-start
        max-sm:[&_.ck-kop-cetak_h1]:text-left">
        {hasil.galat ? <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />
          : hasil.menyegarkan ? <GarisMemuat />
          : salinan ? <><PratinjauSalinanSPK spk={salinan} /><LembarSalinanSPK spk={salinan} /></> : <p>Salinan SPK belum tersedia.</p>}
      </div>
      <DialogFooter className="border-t bg-card p-4 sm:px-6 max-sm:grid max-sm:grid-cols-2">
        <Button variant="outline" onClick={tutup}>Tutup</Button>
        {salinan && <Button onClick={() => window.print()}>Cetak SPK</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
