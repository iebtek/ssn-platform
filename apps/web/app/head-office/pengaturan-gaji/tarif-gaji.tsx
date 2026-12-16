"use client";

import { Activity, useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GarisMemuat } from "../../central-kitchen/_bersama/muat";
import { formHalaman } from "../../central-kitchen/_bersama/tabel";
import { useMuatPanel } from "../komponen-gaji/muat-panel";
import { bacaPengaturanGaji } from "./data";
import { PerKaryawan } from "./per-karyawan";
import type { TabGaji } from "./tabel-pengaturan";
import { TarifUmum } from "./tarif-umum";

export function TarifGaji({ aktif, tab, pilihTab }: { aktif: boolean; tab: TabGaji; pilihTab: (tab: TabGaji) => void }) {
  const hasil = useMuatPanel(aktif, bacaPengaturanGaji);
  const data = hasil.data;
  const [versi, setVersi] = useState({ umum: 0, karyawan: 0 });

  function pindahTab(tujuan: TabGaji) {
    setVersi((lama) => ({ ...lama, [tab]: lama[tab] + 1 }));
    pilihTab(tujuan);
  }

  return <Activity mode={aktif ? "visible" : "hidden"}><section className={data?.boleh_ubah ? formHalaman + " min-h-0 min-w-0" : "flex min-h-0 min-w-0 flex-1 flex-col gap-4"}>
    <header>
      <p className="text-muted-foreground">
        Dipakai Rekap gaji dan Payslip. Isian tarif khusus yang kosong mengikuti tarif umum.
      </p>
    </header>
    {hasil.galat && <PesanInduk gagal>
      {hasil.galat}<Button type="button" variant="link" onClick={hasil.segarkan}>Coba lagi</Button>
    </PesanInduk>}
    {!data && hasil.menyegarkan && <GarisMemuat />}
    {data && <Activity key={"umum:" + data.periode + ":" + data.boleh_ubah + ":" + versi.umum} mode={tab === "umum" ? "visible" : "hidden"}>
      <TarifUmum aktif={aktif && tab === "umum"} tab="umum" pilihTab={pindahTab} data={data} bolehUbah={data.boleh_ubah}
        menyegarkan={hasil.menyegarkan} gagalMuat={!!hasil.galat}
        segarkan={hasil.segarkan} cabutAkses={hasil.cabutAkses} />
    </Activity>}
    {data && <Activity key={"karyawan:" + data.periode + ":" + data.boleh_ubah + ":" + versi.karyawan} mode={tab === "karyawan" ? "visible" : "hidden"}>
      <PerKaryawan aktif={aktif && tab === "karyawan"} tab="karyawan" pilihTab={pindahTab} data={data} bolehUbah={data.boleh_ubah}
        menyegarkan={hasil.menyegarkan} gagalMuat={!!hasil.galat}
        segarkan={hasil.segarkan} cabutAkses={hasil.cabutAkses} />
    </Activity>}
  </section></Activity>;
}
