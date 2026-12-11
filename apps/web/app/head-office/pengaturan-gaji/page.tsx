"use client";

import { useState } from "react";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { bacaPengaturanGaji } from "./data";
import { PerKaryawan } from "./per-karyawan";
import type { TabGaji } from "./tabel-pengaturan";
import { TarifUmum } from "./tarif-umum";

export default function PengaturanGaji() {
  const hasil = useMuatDaftar(bacaPengaturanGaji);
  const data = hasil.data;
  const [tab, pilihTab] = useState<TabGaji>("umum");
  const Tabel = tab === "umum" ? TarifUmum : PerKaryawan;

  return <section className={data?.boleh_ubah ? formHalaman + " min-h-0 min-w-0" : "flex min-h-0 min-w-0 flex-1 flex-col gap-4"}>
    <header>
      <h1 className={judulHalaman}>Pengaturan gaji</h1>
      <p className="text-muted-foreground">
        Dipakai Rekap gaji dan Payslip. Isian tarif khusus yang kosong mengikuti tarif umum.
      </p>
    </header>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    {!data && hasil.menyegarkan && <GarisMemuat />}
    {data && <Tabel key={data.periode} tab={tab} pilihTab={pilihTab}
      data={data} bolehUbah={data.boleh_ubah} menyegarkan={hasil.menyegarkan} segarkan={hasil.segarkan} />}
  </section>;
}
