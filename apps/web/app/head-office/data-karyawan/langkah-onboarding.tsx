"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, RotateCcw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { komunikasi, teksGalat } from "../../_hrd/komunikasi-data";
import { labelKelompok, namaLangkah, tanggalOnboarding, type DetailOnboarding, type Langkah } from "../../_hrd/onboarding-data";
import { Card } from "../../gaya/b/_ui/card";

export function LangkahOnboarding({ data, id, nama, outlet, segarkan }: {
  data: DetailOnboarding; id: string; nama: string; outlet: string; segarkan: () => void;
}) {
  const [buka, aturBuka] = useState(false);
  const [konfirmasi, aturKonfirmasi] = useState<Langkah>();
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  const selesai = data.jumlah === 7;
  const tanggal = (nilai: string) => tanggalOnboarding.format(new Date(nilai));
  const label = konfirmasi?.tuntas ? "Batalkan centang" : "Centang";
  return <Card className="gap-3 p-4">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 className="font-semibold">{selesai && !buka ? "Onboarding selesai" : "Onboarding"}</h2>
      <p className="text-sm text-muted-foreground">{data.jumlah} dari 7 langkah · {data.selesai ? tanggal(data.selesai) : "mulai " + tanggal(data.mulai)}</p>
      {selesai && <Button variant="outline" size="sm" onClick={() => aturBuka(!buka)} aria-expanded={buka}>
        {buka ? "Tutup langkah" : "Lihat langkah"}
      </Button>}
    </div>
    {(!selesai || buka) && <>
      <div role="progressbar" aria-label="Kemajuan onboarding" aria-valuemin={0} aria-valuemax={7}
        aria-valuenow={data.jumlah} className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: (data.jumlah / 7 * 100) + "%" }} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
      {[false, true].map((pengelola) => <section key={String(pengelola)} className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3 className="text-sm font-semibold">{pengelola ? "Dicentang pengelola" : "Dikerjakan karyawan"}</h3>
          <p className="text-xs text-muted-foreground">{pengelola ? "HRD, Owner, Manager" : "Tercentang otomatis"}</p>
        </div>
        <ol className="mt-2 divide-y border-t">
          {data.langkah.filter((l) => (l.langkah >= 5) === pengelola).map((l) => {
            const nama = namaLangkah[l.langkah - 1];
            return <li key={l.langkah} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm">
              {l.tuntas ? <CircleCheck aria-label="Selesai" className="size-5 text-success-foreground" />
                : <span aria-label={"Langkah " + l.langkah + ", menunggu"} className="grid size-5 place-items-center rounded-full border text-xs">{l.langkah}</span>}
              <div>
                <p className="font-medium">{nama}</p>
                <p className="text-xs text-muted-foreground">
                  {l.total !== null && l.total > 0 && <>{l.dibaca ?? 0} dari {l.total} dokumen · </>}
                  {l.selesai ? tanggal(l.selesai) : "Belum"}
                </p>
              </div>
              {pengelola && <Button variant="outline" size={l.tuntas ? "icon-sm" : "sm"}
                aria-label={l.tuntas ? "Batalkan centang " + nama : "Centang " + nama}
                title={l.tuntas ? "Batalkan centang" : undefined}
                onClick={() => { aturGalat(""); aturKonfirmasi(l); }}>
                {l.tuntas ? <RotateCcw aria-hidden /> : <><CircleCheck aria-hidden />Centang</>}
              </Button>}
              {l.total === 0 && <p className="col-start-2 col-span-2 rounded-md bg-warning p-2 text-xs text-warning-foreground">
                Belum ada {l.langkah === 2 ? "Peraturan SN" : "SOP"} &quot;Ikut onboarding&quot; untuk {labelKelompok[data.kelompok]} ·{" "}
                <Link href="/head-office/dokumen/" className="underline">Atur dokumen</Link>
              </p>}
            </li>;
          })}
        </ol>
      </section>)}
    </div></>}
    <Dialog open={!!konfirmasi} onOpenChange={(tampil) => { if (!tampil && !sibuk) aturKonfirmasi(undefined); }}>
      {konfirmasi && <DialogContent>
        <DialogTitle>{label} {namaLangkah[konfirmasi.langkah - 1]}?</DialogTitle>
        <DialogDescription>{nama} · {outlet}. {konfirmasi.tuntas
          ? "Langkah ini kembali Belum, dan onboarding kembali Berjalan."
          : "Dicatat atas nama akunmu, tanggal hari ini."}</DialogDescription>
        {galat && <p role="alert" className="rounded-md bg-warning p-3 text-warning-foreground">{galat}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={sibuk} onClick={() => aturKonfirmasi(undefined)}>Batal</Button>
          <Button disabled={sibuk} onClick={async () => {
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
