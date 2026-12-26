"use client";

import { lazy, Suspense, useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Button as TombolFilter } from "../../gaya/b/_ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../gaya/b/_ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";
import { Pilihan } from "./pilihan";
import { namaiPenjagaFokus } from "./fokus";
import { bulan, hariIni, setelah, tanggal, urutHari } from "./tanggal-ck";

const Kalender = lazy(() => import("./kalender-grid"));

export type Periode = [mulai: string, sampai: string];

const singkat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const hariBulanSingkat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", timeZone: "UTC",
});
const lengkap = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "long", year: "numeric", timeZone: "UTC",
});
export function pilihanCepatTanggal(t: string): Record<string, Periode> {
  const senin = setelah(t, -urutHari(t));
  return {
    "Hari Ini": [t, t],
    Kemarin: [setelah(t, -1), setelah(t, -1)],
    "7 Hari Terakhir": [setelah(t, -6), t],
    "Minggu Ini": [senin, setelah(senin, 6)],
    "Minggu Lalu": [setelah(senin, -7), setelah(senin, -1)],
    "30 Hari Terakhir": [setelah(t, -29), t],
    "Bulan Ini": [bulan(t, 0), setelah(bulan(t, 1), -1)],
    "Bulan Lalu": [bulan(t, -1), setelah(bulan(t, 0), -1)],
  };
}

const mediaHp = "(max-width: 767px)";
function pantauLayar(ubah: () => void) {
  const media = matchMedia(mediaHp);
  media.addEventListener("change", ubah);
  return () => media.removeEventListener("change", ubah);
}
const layarHp = () => matchMedia(mediaHp).matches;
const layarAwal = () => false;
const kosong: Periode = ["", ""];

export function PemilihKalender({
  nilai,
  ubah,
  semuaTanggal = false,
  satuTanggal = false,
  pilihTahun = false,
  min,
  maks,
  id,
  disabled,
  classNamePemicu,
  labelFilter = "Tanggal",
}: {
  nilai: Periode;
  ubah: (mulai: string, sampai: string) => void;
  semuaTanggal?: boolean;
  satuTanggal?: boolean;
  pilihTahun?: boolean;
  min?: string;
  maks?: string;
  id?: string;
  disabled?: boolean;
  classNamePemicu?: string;
  labelFilter?: string;
}) {
  const hp = useSyncExternalStore(pantauLayar, layarHp, layarAwal);
  const [terbuka, aturTerbuka] = useState(false);
  const [draft, aturDraft] = useState<Periode>(nilai);
  const [bulanAwal, aturBulan] = useState(() => bulan(nilai[0] || hariIni(), 0));
  function buka(buka: boolean) {
    if (buka) {
      aturDraft(nilai);
      aturBulan(bulan(nilai[0] || hariIni(), 0));
    }
    aturTerbuka(buka);
  }
  function terapkan(rentang: Periode) {
    if (maks && rentang.some((hari) => hari > maks)) return;
    ubah(...rentang);
    aturTerbuka(false);
  }
  const terisi = !!nilai[0] && !!nilai[1];
  const teks = terisi ? ringkasRentang(nilai) : labelFilter;
  const judul = satuTanggal ? "Pilih tanggal" : "Pilih rentang tanggal";
  const drafTampil = [...new Set(draft.filter(Boolean))]
    .map((d) => lengkap.format(tanggal(d))).join(" - ");
  const teksTombol = hp && !satuTanggal && nilai[0] && nilai[1] ? ringkasHP(nilai) : teks;
  const trigger = (
    <TombolFilter id={id} type="button" variant="outline" disabled={disabled}
      className={"rupa-isian h-9 " + (satuTanggal ? "w-full justify-start bg-background font-normal dark:bg-background disabled:bg-input/50 dark:disabled:bg-input/80" : "whitespace-nowrap border-dashed")
        + (classNamePemicu ? " " + classNamePemicu : "")}
      aria-label={satuTanggal ? undefined : "Filter " + labelFilter + (terisi ? " · " + teksTombol : "")}>
      <CalendarDays className="size-3.5" />
      {teksTombol}
    </TombolFilter>
  );
  const tahunIni = Number(hariIni().slice(0, 4));
  const tahunKalender = bulanAwal.slice(0, 4);
  const isi = terbuka && (
    <>
      {pilihTahun && <Pilihan label="Tahun kalender" value={tahunKalender}
        ubah={(tahun) => aturBulan(tahun + bulanAwal.slice(4))}
        opsi={Array.from({ length: 101 }, (_, i) => String(tahunIni + 1 - i)).map((tahun) => ({ label: tahun, value: tahun }))} />}
      <div className={"grid min-w-0 gap-3 " + (satuTanggal ? "" : "md:grid-cols-[auto_1fr] md:gap-4")}>
        {!satuTanggal && <div aria-label="Rentang cepat" role="group"
          className="flex min-w-0 gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:border-r md:pr-3">
          {Object.entries(pilihanCepatTanggal(hariIni())).map(([nama, rentang]) => {
            const aktif = draft[0] === rentang[0] && draft[1] === rentang[1];
            return (
              <Button key={nama} type="button" size="sm" variant="ghost" aria-pressed={aktif} disabled={!!maks && rentang[1] > maks}
                className="shrink-0 justify-start aria-pressed:bg-primary/15"
                onClick={() => {
                  aturDraft(rentang);
                  aturBulan(bulan(rentang[0], 0));
                }}>
                {nama}
              </Button>
            );
          })}
        </div>}
        <div className={"relative grid min-w-0 gap-4 " + (satuTanggal ? "" : "md:grid-cols-2")}>
          <Button type="button" variant="outline" size="icon" className="absolute top-0 left-0 size-6"
            aria-label="Bulan sebelumnya" onClick={() => aturBulan(bulan(bulanAwal, -1))}>
            <ChevronLeft />
          </Button>
          <Button type="button" variant="outline" size="icon" className="absolute top-0 right-0 size-6"
            aria-label="Bulan berikutnya" disabled={!!maks && bulanAwal >= bulan(maks, 0)} onClick={() => aturBulan(bulan(bulanAwal, 1))}>
            <ChevronRight />
          </Button>
          <Suspense fallback={<p>Memuat kalender…</p>}>
            {(hp || satuTanggal ? [bulanAwal] : [bulanAwal, bulan(bulanAwal, 1)]).map((m) => (
              <Kalender key={m} awal={m} rentang={draft} min={min} maks={maks} pilih={(hari) => {
                if (satuTanggal) terapkan([hari, hari]);
                else if (!draft[0] || draft[1]) aturDraft([hari, ""]);
                else aturDraft(hari < draft[0] ? [hari, draft[0]] : [draft[0], hari]);
              }} />
            ))}
          </Suspense>
        </div>
      </div>
      {!satuTanggal && <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <div className="text-sm">
          <p role="status">{drafTampil || "Semua tanggal"}</p>
          {semuaTanggal && (nilai[0] || draft[0]) && (
            <button type="button" className="text-muted-foreground underline hover:text-foreground"
              onClick={() => terapkan(kosong)}>Hapus filter</button>
          )}
        </div>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="outline" onClick={() => aturTerbuka(false)}>Batal</Button>
          <Button type="button" disabled={!draft[1]} onClick={() => terapkan(draft)}>Terapkan</Button>
        </div>
      </footer>}
    </>
  );
  return hp ? (
    <Dialog open={terbuka} onOpenChange={buka}>
      <DialogTrigger render={trigger} />
      <DialogContent ref={namaiPenjagaFokus} className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>{judul}</DialogTitle>
        {isi}
      </DialogContent>
    </Dialog>
  ) : (
    <Popover open={terbuka} onOpenChange={buka}>
      <PopoverTrigger render={trigger} />
      <PopoverContent align="start" aria-label={judul}
        className={(satuTanggal ? "w-72" : "w-[41rem]") + " max-w-[calc(100vw-2rem)]"}>
        {isi}
      </PopoverContent>
    </Popover>
  );
}

export function ringkasRentang(nilai: Periode) {
  return nilai[0] ? [...new Set(nilai.filter(Boolean))].map((d) => singkat.format(tanggal(d))).join(" – ") : "Semua tanggal";
}

export function RentangTanggal(props: {
  nilai: Periode;
  ubah: (mulai: string, sampai: string) => void;
  semuaTanggal?: boolean;
  labelFilter?: string;
}) {
  return <PemilihKalender {...props} />;
}

function ringkasHP([mulai, akhir]: Periode) {
  if (mulai === akhir) return singkat.format(tanggal(akhir));
  const [tahun, , hari] = mulai.split("-");
  const akhirTampil = singkat.format(tanggal(akhir));
  if (mulai.slice(0, 7) === akhir.slice(0, 7)) return Number(hari) + "–" + akhirTampil;
  const bagianAwal = tahun === akhir.slice(0, 4)
    ? hariBulanSingkat.format(tanggal(mulai))
    : singkat.format(tanggal(mulai));
  return bagianAwal + " – " + akhirTampil;
}
