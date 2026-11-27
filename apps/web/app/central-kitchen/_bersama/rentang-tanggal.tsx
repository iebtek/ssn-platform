"use client";

import { useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Button as TombolFilter } from "../../gaya/b/_ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../gaya/b/_ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";
import { namaiPenjagaFokus } from "./fokus";

export type Periode = [mulai: string, sampai: string];

const tanggal = (iso: string) => new Date(iso + "T00:00:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);
const hariIni = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
const setelah = (awal: string, hari: number) => {
  const d = tanggal(awal);
  d.setUTCDate(d.getUTCDate() + hari);
  return iso(d);
};
const bulan = (awal: string, selisih: number) => {
  const d = tanggal(awal.slice(0, 7) + "-01");
  d.setUTCMonth(d.getUTCMonth() + selisih);
  return iso(d);
};
const urutHari = (d: string) => (tanggal(d).getUTCDay() + 6) % 7;
const singkat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const hariBulanSingkat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "short", timeZone: "UTC",
});
const lengkap = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit", month: "long", year: "numeric", timeZone: "UTC",
});
const untukPembaca = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});
const judulBulan = new Intl.DateTimeFormat("id-ID", {
  month: "long", year: "numeric", timeZone: "UTC",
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

function Kalender({ awal, rentang, pilih }: { awal: string; rentang: Periode; pilih: (d: string) => void }) {
  const offset = urutHari(awal);
  const hariTerakhir = bulan(awal, 1);
  const jumlahHari = Number(setelah(hariTerakhir, -1).slice(-2));
  const sel = Math.ceil((offset + jumlahHari) / 7) * 7;
  const [dari, sampai] = rentang;
  const akhir = sampai || dari;
  return (
    <section className="min-w-0 text-center" aria-label={judulBulan.format(tanggal(awal))}>
      <h2 className="mb-2 px-8 font-semibold">{judulBulan.format(tanggal(awal))}</h2>
      <div className="grid grid-cols-7 text-sm">
        {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => (
          <span key={h} className="mb-1 text-muted-foreground">{h}</span>
        ))}
        {Array.from({ length: sel }, (_, i) => {
          const hari = setelah(awal, i - offset);
          const luar = hari < awal || hari >= hariTerakhir;
          const terpilih = !luar && hari >= dari && hari <= akhir;
          const ujung = terpilih && (hari === dari || hari === akhir);
          const pita = terpilih && dari !== akhir;
          return (
            <div key={hari} className={"my-0.5 flex min-w-0 justify-center " + (pita
              ? "bg-primary/15 " + (hari === dari || i % 7 === 0 ? "rounded-l-full " : "")
                + (hari === akhir || i % 7 === 6 ? "rounded-r-full" : "") : "")}>
              {luar ? (
                <span aria-hidden="true" className="grid size-8 place-items-center text-muted-foreground">
                  {Number(hari.slice(-2))}
                </span>
              ) : (
                <button type="button" aria-label={untukPembaca.format(tanggal(hari))}
                  aria-pressed={terpilih}
                  onClick={() => pilih(hari)}
                  className={"size-8 rounded-full focus-visible:outline-2 focus-visible:outline-ring " +
                    (ujung ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                  {Number(hari.slice(-2))}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function PemilihKalender({
  nilai,
  ubah,
  semuaTanggal = false,
  satuTanggal = false,
  id,
  disabled,
}: {
  nilai: Periode;
  ubah: (mulai: string, sampai: string) => void;
  semuaTanggal?: boolean;
  satuTanggal?: boolean;
  id?: string;
  disabled?: boolean;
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
    ubah(...rentang);
    aturTerbuka(false);
  }
  const teks = nilai[0] && nilai[1] ? ringkasRentang(nilai) : "Tanggal";
  const judul = satuTanggal ? "Pilih tanggal" : "Pilih rentang tanggal";
  const drafTampil = [...new Set(draft.filter(Boolean))]
    .map((d) => lengkap.format(tanggal(d))).join(" - ");
  const teksTombol = hp && !satuTanggal && nilai[0] && nilai[1] ? ringkasHP(nilai) : teks;
  const trigger = (
    <TombolFilter id={id} type="button" variant="outline" disabled={disabled}
      className={satuTanggal ? "w-full justify-start bg-background text-base md:text-sm dark:bg-background disabled:bg-input/50 dark:disabled:bg-input/80" : "whitespace-nowrap border-dashed"}
      aria-label={satuTanggal ? undefined : "Filter Tanggal" + (teksTombol === "Tanggal" ? "" : " · " + teksTombol)}>
      <CalendarDays />
      {teksTombol}
    </TombolFilter>
  );
  const isi = (
    <>
      <div className={"grid min-w-0 gap-3 " + (satuTanggal ? "" : "md:grid-cols-[auto_1fr] md:gap-4")}>
        {!satuTanggal && <div aria-label="Rentang cepat" role="group"
          className="flex min-w-0 gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:border-r md:pr-3">
          {Object.entries(pilihanCepatTanggal(hariIni())).map(([nama, rentang]) => {
            const aktif = draft[0] === rentang[0] && draft[1] === rentang[1];
            return (
              <Button key={nama} type="button" size="sm" variant="ghost" aria-pressed={aktif}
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
            aria-label="Bulan berikutnya" onClick={() => aturBulan(bulan(bulanAwal, 1))}>
            <ChevronRight />
          </Button>
          {(hp || satuTanggal ? [bulanAwal] : [bulanAwal, bulan(bulanAwal, 1)]).map((m) => (
            <Kalender key={m} awal={m} rentang={draft} pilih={(hari) => {
              if (satuTanggal) terapkan([hari, hari]);
              else if (!draft[0] || draft[1]) aturDraft([hari, ""]);
              else aturDraft(hari < draft[0] ? [hari, draft[0]] : [draft[0], hari]);
            }} />
          ))}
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
