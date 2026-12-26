"use client";

import { CirclePlus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import {
  Faceted, FacetedBadge, FacetedClear, FacetedContent, FacetedEmpty,
  FacetedGroup, FacetedInput, FacetedItem, FacetedItemIndicator, FacetedList, FacetedTrigger,
} from "../../gaya/b/_ui/faceted";
import { Status } from "../../central-kitchen/_bersama/status";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import type { StatusStokOutlet } from "../_bersama/data-bahan";

export const kolomBiasa = ["Satuan", "Min", "Awal", "Akhir", "Status"];
export const grupRincian = {
  Masuk: ["Faktur", "Terima Mutasi"],
  Keluar: ["Terbuang", "Kirim Mutasi"],
  "Selisih Opname": ["Selisih Hitung", "Telat Input"],
};
export const namaGrup = Object.keys(grupRincian);
export const grupKolom = Object.fromEntries(
  Object.entries(grupRincian).flatMap(([nama, rincian]) => [nama, ...rincian].map((k) => [k, nama])),
);

export function BadgeStatusStok({ nilai }: { nilai: StatusStokOutlet | string }) {
  return <Status nilai={nilai} varian={nilai === "Di bawah Min" ? "Menipis" : undefined} />;
}

export function FilterStatusStok({
  values,
  selected,
  onChange,
}: {
  values: StatusStokOutlet[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <Faceted
      multiple
      value={selected}
      onValueChange={(v) => onChange(v ?? [])}
      items={values.map((v) => ({ label: v, value: v }))}
    >
      <FacetedTrigger
        render={
          <Button
            variant="outline"
            aria-label={selected.length ? undefined : "Filter Status"}
          />
        }
      >
        <CirclePlus />
        Status
        {selected.length > 0 && (
          selected.length === 1
            ? <BadgeStatusStok nilai={selected[0]} />
            : <FacetedBadge>{selected.length}</FacetedBadge>
        )}
      </FacetedTrigger>
      <FacetedContent aria-label="Status" align="start" className="w-60 max-w-[calc(100vw-1rem)]">
        <FacetedInput placeholder="Status" />
        <FacetedList>
          <FacetedEmpty>Tidak ditemukan.</FacetedEmpty>
          <FacetedGroup>
            {values.map((v) => (
              <FacetedItem key={v} value={v}>
                <span className="flex-1 truncate"><BadgeStatusStok nilai={v} /></span>
                <FacetedItemIndicator />
              </FacetedItem>
            ))}
          </FacetedGroup>
          <FacetedClear>Hapus filter</FacetedClear>
        </FacetedList>
      </FacetedContent>
    </Faceted>
  );
}

export function MenuKolomOutlet({
  daftarKolom,
  kolom,
  rincian,
  ubahKolom,
  ubahRincian,
}: {
  daftarKolom: string[];
  kolom: string[];
  rincian: string[];
  ubahKolom: (nilai: string[]) => void;
  ubahRincian: (nilai: string[]) => void;
}) {
  function ubah(daftar: string[], nama: string, aktif: boolean) {
    return aktif ? [...daftar, nama] : daftar.filter((k) => k !== nama);
  }
  const semua = rincian.length === namaGrup.length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="rupa-isian h-9 gap-1.5 px-2.5 [--ukuran-kontrol:0.8125rem] ms-auto">
          <ikonAksi.kolom className="size-3.5" />
          Kolom
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Pilihan kolom" align="end" className="grid w-75 max-w-[calc(100vw-2rem)] gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kolom</h2>
        <div className="grid grid-cols-2 gap-1">
          {daftarKolom.map((nama) => (
            <label key={nama} className="flex cursor-pointer items-center gap-2 rounded-md p-1.5 text-sm hover:bg-muted">
              <input
                className="size-4 accent-primary"
                type="checkbox"
                checked={kolom.includes(nama)}
                onChange={(e) => ubahKolom(ubah(kolom, nama, e.target.checked))}
              />
              {nama}
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between border-t pt-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Rincian</h2>
          <Button
            type="button"
            variant="link"
            className="h-auto px-0 py-1 text-sm"
            onClick={() => ubahRincian(semua ? [] : namaGrup)}
          >
            {semua ? "Sembunyikan semua" : "Tampilkan semua"}
          </Button>
        </div>
        {Object.entries(grupRincian).map(([nama, sub], index) => (
          <label key={nama} className="flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm hover:bg-muted">
            <span className="relative mt-0.5 shrink-0">
              <input
                type="checkbox"
                role="switch"
                className="peer sr-only"
                aria-labelledby={"rincian-outlet-nama-" + index}
                aria-describedby={"rincian-outlet-sub-" + index}
                checked={rincian.includes(nama)}
                onChange={(e) => ubahRincian(ubah(rincian, nama, e.target.checked))}
              />
              <span className="block h-5 w-9 rounded-full border bg-input after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-background after:transition-transform peer-checked:bg-sakelar peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
            </span>
            <span>
              <span id={"rincian-outlet-nama-" + index} className="block font-semibold">{nama}</span>
              <span id={"rincian-outlet-sub-" + index} className="block text-xs text-muted-foreground">{sub.join(", ")}</span>
            </span>
          </label>
        ))}
      </PopoverContent>
    </Popover>
  );
}
