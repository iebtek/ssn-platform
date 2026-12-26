"use client";

import { ikonAksi } from "../_bersama/tombol-aksi";
import { Button } from "@ssn/ui/components/button";
import { Button as TombolKolom } from "../../gaya/b/_ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ssn/ui/components/popover";

export const kolomBiasa = ["Jenis", "Kategori", "Satuan", "Min", "Awal", "Akhir", "Status"];
export const grupRincian = {
  Masuk: ["Faktur", "Hasil Produksi"],
  Keluar: ["Terjual", "Terbuang", "Pakai Produksi"],
  "Selisih Opname": ["Selisih Hitung", "Telat Input"],
};
export const namaGrup = Object.keys(grupRincian);
export const grupKolom = Object.fromEntries(
  Object.entries(grupRincian).flatMap(([nama, rincian]) =>
    [nama, ...rincian].map((k) => [k, nama]),
  ),
);

export function MenuKolom({
  kolom, rincian, ubahKolom, ubahRincian,
}: {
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
        <TombolKolom variant="outline" className="rupa-isian h-9 gap-1.5 px-2.5 [--ukuran-kontrol:0.8125rem] ms-auto">
          <ikonAksi.kolom className="size-3.5" />
          Kolom
        </TombolKolom>
      </PopoverTrigger>
      <PopoverContent aria-label="Pilihan kolom" align="end" className="grid w-75 max-w-[calc(100vw-2rem)] gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Kolom</h2>
        <div className="grid grid-cols-2 gap-1">
          {kolomBiasa.map((nama) => (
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
          <Button type="button" variant="link" className="h-auto px-0 py-1 text-sm"
            onClick={() => ubahRincian(semua ? [] : namaGrup)}>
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
              aria-labelledby={"rincian-nama-" + index}
              aria-describedby={"rincian-sub-" + index}
              checked={rincian.includes(nama)}
              onChange={(e) => ubahRincian(ubah(rincian, nama, e.target.checked))}
            />
            <span className="block h-5 w-9 rounded-full border bg-input after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-background after:transition-transform peer-checked:bg-sakelar peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
            </span>
            <span>
              <span id={"rincian-nama-" + index} className="block font-semibold">{nama}</span>
              <span id={"rincian-sub-" + index} className="block text-xs text-muted-foreground">{sub.join(", ")}</span>
            </span>
          </label>
        ))}
      </PopoverContent>
    </Popover>
  );
}
