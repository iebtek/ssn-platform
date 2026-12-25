"use client";

import { Switch } from "@ssn/ui/components/switch";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../_bersama/kartu-catatan";
import { GalatMuat, useMuatDaftar } from "../_bersama/muat";
import { PilihTanggal } from "../_bersama/pilih-tanggal";
import { daftarOutletPembeli } from "../data-pembeli/data";
import type { Nota } from "./nota";

export function KartuPengantaran({ nota, edit, outletId, hari, ubah }: {
  nota: Nota;
  edit: boolean;
  outletId: string;
  hari: string;
  ubah: (isi: Partial<Nota>) => void;
}) {
  const outlet = useMuatDaftar(daftarOutletPembeli);
  const tujuan = outlet.data?.find((o) => o.id === outletId);
  const namaTujuan = tujuan?.nama ?? "outlet pembeli";
  const diantar = !!nota.antar || (nota.diantar ?? true);
  const tanggal = nota.antar?.tanggal || nota.ambilKapan || tujuan?.tanggal || "";

  return <Card className={kartuIsian}>
    <h2 className="font-semibold">Pengantaran</h2>
    {outlet.galat && <GalatMuat galat={outlet.galat} coba={outlet.muat} />}
    <div className="flex items-start gap-3">
      <Switch id="diantar" checked={diantar} disabled={!edit} aria-describedby="diantar-keterangan"
        onCheckedChange={(nilai) => ubah({ diantar: nilai })} />
      <div className="grid min-w-0 gap-0.5 text-sm">
        <label htmlFor="diantar" className="flex min-h-8 items-center font-medium">Diantar Logistik</label>
        <p id="diantar-keterangan" className="text-muted-foreground">
          {!diantar ? "Outlet mengambil sendiri. Tidak ada tugas Logistik."
            : nota.antar ? "Ambil di Central Kitchen, antar ke " + namaTujuan + "."
            : "Saat disimpan Final, tugas antar dibuat otomatis: ambil di Central Kitchen, antar ke " + namaTujuan + "."}
        </p>
      </div>
    </div>
    {diantar && <div className="grid gap-2 text-sm sm:max-w-xs">
      <label htmlFor="ambil-kapan">Ambil kapan</label>
      <PilihTanggal id="ambil-kapan" nilai={tanggal} min={hari} disabled={!edit}
        ubah={(ambilKapan) => ubah({ ambilKapan })} />
      {edit && <p className="text-xs text-muted-foreground">
        {nota.ambilKapan ? "Diganti manual." : "Otomatis mengikuti rute terdekat ke outlet, bisa diganti."}
      </p>}
    </div>}
  </Card>;
}
