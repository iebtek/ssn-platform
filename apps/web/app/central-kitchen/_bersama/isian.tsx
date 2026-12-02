"use client";
import { Pilihan } from "./pilihan";
import { namaiPenjagaFokus } from "../_bersama/fokus";
import { useState, type ReactNode } from "react";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "../../gaya/b/_ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "../../gaya/b/_ui/popover";
import { InputAngka } from "./input-angka";
import { Isian } from "./induk";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, parseNonNegativeNumber, toBase, type ItemUnits } from "@ssn/domain";

export { formatNumber } from "@ssn/domain";
export { formatRupiah } from "./format-rupiah";
const tanggalID = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});
export function formatTanggal(tanggal: string) {
  return tanggalID.format(new Date(tanggal + "T00:00:00Z"));
}
export function Harga({ boleh, children }: { boleh: boolean; children: ReactNode }) {
  return boleh ? children : null;
}
export type Pilihan = { id: string; nama: string; sku?: string; satuan?: string };
export function Pemilih({
  jenis,
  pilihan,
  nilai,
  pilih,
}: {
  jenis: "Bahan" | "Supplier";
  pilihan: Pilihan[];
  nilai: string;
  pilih: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = pilihan.find((item) => item.id === nilai);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button type="button" variant="outline" className={kelasPilih + " justify-between"} />}
      >
        <span className="sr-only">{jenis}: </span>
        <span className="truncate">
          {current
            ? [current.nama, current.satuan].filter(Boolean).join(" · ")
            : "Pilih " + jenis.toLowerCase()}
        </span>
      </PopoverTrigger>
      <PopoverContent
        ref={namaiPenjagaFokus}
        role="dialog"
        aria-label={"Pilih " + jenis}
        align="start"
        className="p-0"
      >
        <Command label={"Cari " + jenis}>
          <CommandInput
            aria-label={"Cari " + jenis}
            placeholder={jenis === "Bahan" ? "Cari nama atau SKU" : "Cari supplier"}
          />
          <CommandList aria-label={"Pilihan " + jenis}>
            <CommandEmpty>Tidak ditemukan.</CommandEmpty>
            {pilihan.map((item) => (
              <CommandItem
                key={item.id}
                value={[item.nama, item.sku, item.satuan, item.id].join(" ")}
                onSelect={() => {
                  pilih(item.id);
                  setOpen(false);
                }}
              >
                {[item.nama, item.sku, item.satuan].filter(Boolean).join(" · ")}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
export const kelasPilih =
  "h-8 max-w-full rounded-lg border border-input bg-transparent px-2.5 text-sm dark:bg-input/30";
export function JumlahSatuan({
  units,
  jumlah,
  satuan,
  ubah,
}: {
  units: ItemUnits;
  jumlah: string;
  satuan: string;
  ubah: (jumlah: string, satuan: string) => void;
}) {
  let hasil = "";
  if (jumlah.trim()) {
    try {
      const angka = parseNonNegativeNumber(jumlah);
      if (angka === undefined) throw new RangeError();
      if (satuan !== units.base) hasil = "= " + formatNumber(toBase(units, angka, satuan)) + " " + units.base;
    } catch {
      hasil = "Periksa jumlah dan satuan.";
    }
  }
  return (
    <div className="flex flex-wrap items-end gap-4">
      <Isian label="Jumlah">
        <InputAngka value={jumlah} ubah={(nilai) => ubah(nilai, satuan)} />
      </Isian>
      <Isian label="Satuan">
        <Pilihan value={satuan} ubah={(unit) => ubah(jumlah, unit)}
          opsi={[...new Set([units.base, ...Object.keys(units.conversions)])]
            .map((unit) => ({ value: unit, label: unit }))} />
      </Isian>
      {hasil && <output aria-label="Jumlah dasar" className="text-sm">{hasil}</output>}
    </div>
  );
}

export function SatuanTersimpan({ nilai }: { nilai: string }) {
  return (
    <span title={nilai} className="block h-9 w-44 truncate rounded-lg border border-input bg-input/25 px-2.5 text-base leading-[calc(--spacing(9)-2px)] text-muted-foreground md:text-sm dark:bg-input/40">
      {nilai || "—"}
    </span>
  );
}
