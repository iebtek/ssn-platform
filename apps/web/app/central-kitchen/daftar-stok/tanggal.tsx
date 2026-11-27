"use client";
import { useState } from "react";
import { CirclePlus, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogTitle } from "../../gaya/b/_ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../gaya/b/_ui/popover";
import { hariIni } from "./data";
type Rentang = [string, string];
const hari = (iso: string) => new Date(iso + "T00:00:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);
function geser(t: string, n: number) {
  const d = hari(t);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
function bulan(t: string, n: number) {
  const d = hari(t.slice(0, 7) + "-01");
  d.setUTCMonth(d.getUTCMonth() + n);
  return iso(d);
}
export function pilihanCepat(t: string): Record<string, Rentang> {
  const senin = geser(t, -((hari(t).getUTCDay() + 6) % 7));
  return {
    "Hari Ini": [t, t],
    Kemarin: [geser(t, -1), geser(t, -1)],
    "7 Hari Terakhir": [geser(t, -6), t],
    "Minggu Ini": [senin, geser(senin, 6)],
    "Minggu Lalu": [geser(senin, -7), geser(senin, -1)],
    "30 Hari Terakhir": [geser(t, -29), t],
    "Bulan Ini": [bulan(t, 0), geser(bulan(t, 1), -1)],
    "Bulan Lalu": [bulan(t, -1), geser(bulan(t, 0), -1)],
  };
}
function label(t: string) {
  return hari(t).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function ringkas([a, b]: Rentang) {
  return a ? label(a) + (b ? " – " + label(b) : " – …") : "Semua tanggal";
}
export function FilterTanggal({
  nilai,
  ubah,
}: {
  nilai: Rentang;
  ubah: (a: string, b: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [hp, setHp] = useState(false),
    [draft, setDraft] = useState<Rentang>(nilai),
    [awal, setAwal] = useState(hariIni);
  function buka() {
    setHp(matchMedia("(max-width: 639px)").matches);
    setDraft(nilai);
    setAwal(bulan(nilai[0] || hariIni(), 0));
    setOpen(true);
  }
  const trigger = (
    <Button
      variant="outline"
      size="sm"
      className="border-dashed"
      aria-label={"Filter Tanggal" + (nilai[0] ? " · " + ringkas(nilai) : "")}
    >
      <CirclePlus />
      {nilai[0] ? ringkas(nilai) : "Tanggal"}
    </Button>
  );
  const isi = (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1">
        {Object.entries(pilihanCepat(hariIni())).map(([nama, r]) => (
          <Button
            size="sm"
            variant="ghost"
            key={nama}
            onClick={() => {
              setDraft(r);
              setAwal(bulan(r[0], 0));
            }}
          >
            {nama}
          </Button>
        ))}
      </div>
      <div className="flex justify-between">
        <Button
          size="icon"
          variant="outline"
          aria-label="Bulan sebelumnya"
          onClick={() => setAwal(bulan(awal, -1))}
        >
          <ChevronLeft />
        </Button>
        <Button
          size="icon"
          variant="outline"
          aria-label="Bulan berikutnya"
          onClick={() => setAwal(bulan(awal, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="flex gap-4">
        {(hp ? [awal] : [awal, bulan(awal, 1)]).map((m) => (
          <div key={m} className="flex-1 text-center">
            <strong>
              {hari(m).toLocaleDateString("id-ID", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </strong>
            <div className="grid grid-cols-7 gap-px text-sm">
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => (
                <span key={h}>{h}</span>
              ))}
              {Array.from({ length: (hari(m).getUTCDay() + 6) % 7 }, (_, i) => (
                <span key={"s" + i} />
              ))}
              {Array.from(
                { length: hari(geser(bulan(m, 1), -1)).getUTCDate() },
                (_, i) => {
                  const t = geser(m, i);
                  return (
                    <button
                      key={t}
                      aria-label={label(t)}
                      aria-pressed={
                        t >= draft[0] && t <= (draft[1] || draft[0])
                      }
                      className="rounded py-1 hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      onClick={() =>
                        setDraft(
                          !draft[0] || draft[1]
                            ? [t, ""]
                            : t < draft[0]
                              ? [t, draft[0]]
                              : [draft[0], t],
                        )
                      }
                    >
                      {i + 1}
                    </button>
                  );
                },
              )}
            </div>
          </div>
        ))}
      </div>
      <p>{ringkas(draft)}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="ghost"
          onClick={() => {
            ubah("", "");
            setOpen(false);
          }}
        >
          Hapus filter
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)}>
          Batal
        </Button>
        <Button
          disabled={!draft[1]}
          onClick={() => {
            ubah(...draft);
            setOpen(false);
          }}
        >
          Terapkan
        </Button>
      </div>
    </div>
  );
  return (
    <>
      <Popover
        open={open && !hp}
        onOpenChange={(o) => {
          if (!o) setOpen(false);
          else buka();
        }}
      >
        <PopoverTrigger render={trigger} />
        <PopoverContent
          aria-label="Pilih rentang tanggal"
          className="w-[35rem]"
          align="start"
        >
          {isi}
        </PopoverContent>
      </Popover>
      <Dialog open={open && hp} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>Pilih rentang tanggal</DialogTitle>
          {isi}
        </DialogContent>
      </Dialog>
    </>
  );
}
