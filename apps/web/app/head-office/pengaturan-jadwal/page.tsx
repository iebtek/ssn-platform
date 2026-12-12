"use client";

import { useState } from "react";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { bacaPengaturan } from "./data";
import { Denda } from "./denda";
import { Butuh } from "./butuh";
import { Omzet } from "./omzet";
import { JamKerja } from "./jam-kerja";
import { Kebutuhan } from "./kebutuhan";
import { TanggalMerahJadwal } from "./tanggal-merah";
import type { TabJadwal } from "./tabel-jadwal";

export default function PengaturanJadwalPage() {
  const hasil = useMuatDaftar(bacaPengaturan);
  const [tab, pilihTab] = useState<TabJadwal>("jam");
  const Layar = { jam: JamKerja, denda: Denda, kebutuhan: Kebutuhan, omzet: Omzet, butuh: Butuh, merah: TanggalMerahJadwal }[tab];
  return <section className={formHalaman + " min-h-0 min-w-0"}>
    <h1 className={judulHalaman}>Pengaturan jadwal</h1>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    {!hasil.data && hasil.menyegarkan && <GarisMemuat />}
    {hasil.data && <Layar tab={tab} pilihTab={pilihTab} data={hasil.data}
      segarkan={hasil.segarkan} menyegarkan={hasil.menyegarkan} />}
  </section>;
}
