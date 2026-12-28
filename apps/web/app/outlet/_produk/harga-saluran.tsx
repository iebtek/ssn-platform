"use client";

import { Switch } from "@ssn/ui/components/switch";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { Isian } from "../../central-kitchen/_bersama/induk";
import { hargaKeTeks, saluranTambahan, teksKeHarga, type HargaSaluran as HargaSaluranData } from "../_bersama/produk-logika";

export function HargaSaluran({ nama, harga, aktif, boleh, ubah, ubahAktif }: {
  nama: string;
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
        <Switch aria-label="Harga saluran" checked={aktif} disabled={!boleh} onCheckedChange={ubahAktif} />
      </div>
      {aktif && (
        <div className="grid gap-3 sm:grid-cols-2 [&_input]:text-right">
          {saluranTambahan.map((kanal) => {
            const kunci = kanal.toLowerCase() as keyof Omit<HargaSaluranData, "kasir">;
            return (
              <Isian key={kanal} label={kanal}>
                <Angka uang value={hargaKeTeks(harga[kunci])} disabled={!boleh} placeholder="Ikuti Kasir"
                  ubah={(nilai) => ubah({ ...harga, [kunci]: teksKeHarga(nilai) })} />
              </Isian>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const DialogHargaSaluran = HargaSaluran;
