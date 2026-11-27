"use client";
import { useState, type ReactNode } from "react";
import { Command, CommandInput, CommandList, CommandItem, CommandEmpty } from "@ssn/ui/components/command";
import { Popover, PopoverContent, PopoverTrigger } from "@ssn/ui/components/popover";
import { Input } from "@ssn/ui/components/input";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, parseNonNegativeNumber, toBase, type ItemUnits } from "@ssn/domain";

export { formatNumber, formatRupiah } from "@ssn/domain";
const tanggalID = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });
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
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="max-w-full justify-start"
        >
          <span className="sr-only">{jenis}: </span>
          <span className="truncate">
            {current
              ? [current.nama, current.satuan].filter(Boolean).join(" · ")
              : "Pilih " + jenis.toLowerCase()}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label={"Pilih " + jenis} align="start" className="p-0">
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
export const kelasPilih = "h-9 max-w-full rounded-md border border-input bg-background px-3 text-sm";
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
      hasil = formatNumber(toBase(units, angka, satuan)) + " " + units.base;
    } catch {
      hasil = "Periksa jumlah dan satuan.";
    }
  }
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1">
        Jumlah
        <Input inputMode="decimal" value={jumlah} onChange={(e) => ubah(e.target.value, satuan)} />
      </label>
      <label className="grid">
        Satuan
        <select className={kelasPilih} value={satuan} onChange={(e) => ubah(jumlah, e.target.value)}>
          {[...new Set([units.base, ...Object.keys(units.conversions)])].map((unit) => (
            <option key={unit}>{unit}</option>
          ))}
        </select>
      </label>
      <output aria-label="Jumlah dasar" className="text-sm">
        {hasil}
      </output>
    </div>
  );
}
