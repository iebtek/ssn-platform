"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../gaya/b/_ui/dialog";
import { Angka } from "../../central-kitchen/bahan-baku/angka";
import { Isian } from "../../central-kitchen/_bersama/induk";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { hargaKeTeks, saluranTambahan, teksKeHarga, type HargaSaluran } from "../_bersama/produk-logika";

export function DialogHargaSaluran({
  nama,
  harga,
  boleh,
  ubah,
}: {
  nama: string;
  harga: HargaSaluran;
  boleh: boolean;
  ubah: (baru: HargaSaluran) => void;
}) {
  const [buka, setBuka] = useState(false);

  return (
    <>
      <TombolAksi
        type="button"
        aksi={boleh ? "ubah" : "lihat"}
        className="h-9 min-h-9 md:h-9 md:min-h-9"
        onClick={() => setBuka(true)}
      >
        {boleh ? "Harga saluran" : "Lihat harga"}
      </TombolAksi>
      <Dialog open={buka} onOpenChange={setBuka}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] min-w-0 sm:w-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {boleh ? "Harga saluran" : "Lihat harga"} · {nama || "Data baru"}
            </DialogTitle>
            <DialogDescription>Kosong mengikuti harga Kasir. Nilai Rp0 berarti gratis.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2 [&_input]:text-right">
            <Isian label="Kasir">
              <Angka uang value={hargaKeTeks(harga.kasir)} disabled ubah={() => undefined} />
            </Isian>
            {saluranTambahan.map((kanal) => {
              const kunci = kanal.toLowerCase() as keyof Omit<HargaSaluran, "kasir">;
              return (
                <Isian key={kanal} label={kanal}>
                  <Angka
                    uang
                    value={hargaKeTeks(harga[kunci])}
                    disabled={!boleh}
                    placeholder="Ikuti Kasir"
                    ubah={(nilai) => ubah({ ...harga, [kunci]: teksKeHarga(nilai) })}
                  />
                </Isian>
              );
            })}
          </div>
          <DialogFooter className="flex-wrap gap-2">
            <Button type="button" onClick={() => setBuka(false)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

