"use client";

import { Switch } from "@ssn/ui/components/switch";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { Isian } from "../../central-kitchen/_bersama/induk";
import { formatRupiahProduk, hargaKeTeks, saluranTambahan, teksKeHarga, type HargaSaluran as HargaSaluranData } from "../_bersama/produk-logika";

export function HargaSaluran({ harga, aktif, boleh, ubah, ubahAktif }: {
  harga: HargaSaluranData;
  aktif: boolean;
  boleh: boolean;
  ubah: (baru: HargaSaluranData) => void;
  ubahAktif: (aktif: boolean) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex min-h-9 items-center justify-between gap-3">
        <span className="text-sm font-medium">Harga saluran</span>
        <Switch className="h-9" aria-label="Harga saluran" checked={aktif} disabled={!boleh} onCheckedChange={ubahAktif} />
      </div>
      {aktif && (
        <div className="grid gap-3 sm:grid-cols-2 [&_input]:text-right">
          {saluranTambahan.map((kanal) => {
            const kunci = kanal.toLowerCase() as keyof Omit<HargaSaluranData, "kasir">;
            const nilai = harga[kunci];
            return boleh ? (
              <Isian key={kanal} label={kanal}>
                <Angka uang value={hargaKeTeks(nilai)} placeholder="Ikuti Kasir"
                  ubah={(baru) => ubah({ ...harga, [kunci]: teksKeHarga(baru) })} />
              </Isian>
            ) : (
              <div key={kanal} className="flex items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2 text-sm">
                <span className="text-muted-foreground">{kanal}</span>
                <span className="font-medium tabular-nums">
                  {nilai === null || nilai === undefined ? "Ikuti Kasir" : formatRupiahProduk(nilai)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const DialogHargaSaluran = HargaSaluran;
