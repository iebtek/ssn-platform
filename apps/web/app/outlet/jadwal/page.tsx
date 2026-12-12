"use client";

import { useState } from "react";
import { Clock3 } from "lucide-react";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formHalaman, judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { HARI_JADWAL } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { jumlahHariMasuk } from "../../../../../packages/domain/src/hrd/jadwal";
import { jamJadwal, periksaRPCJadwal, tanggalJadwal, type JamJadwal } from "../../head-office/jadwal/data";
import { TandaHari } from "../../head-office/jadwal/tabel-pola";

type JadwalCrew = {
  outlet_id: string;
  outlet: string;
  berlaku_mulai: string | null;
  jam: JamJadwal | null;
  anggota: { id: number; nama: string; jabatan: string; pola: string }[];
};

async function jadwalCrew() {
  const hasil = await db().rpc("hrd_jadwal_crew", {});
  periksaRPCJadwal(hasil.error);
  return hasil.data as JadwalCrew;
}

export default function JadwalCrewPage() {
  const jadwal = useMuatDaftar(jadwalCrew);
  const [halaman, setHalaman] = useState(1);
  const data = jadwal.data;
  return <section className={formHalaman + " min-h-0 min-w-0"}>
    <h1 className={judulHalaman}>Jadwal</h1>
    {jadwal.galat && <GalatMuat galat={jadwal.galat} coba={jadwal.segarkan} ulangGalatBiasa />}
    {data && <p className="text-sm text-muted-foreground">{data.outlet_id} · {data.outlet}{data.berlaku_mulai
      ? " · Berlaku mulai " + tanggalJadwal(data.berlaku_mulai) : ""}</p>}
    <TabelCK judul="Jadwal Outlet" kolom={["Nama", ...HARI_JADWAL, "Hari"]} kolomAngka={["Hari"]}
      page={halaman} setPage={setHalaman} memuat={jadwal.menyegarkan && !data}
      pesan={<span role="status">{jadwal.galat ? "Jadwal tidak tersedia." : "Belum ada jadwal terbit untuk Outlet ini."}</span>}
      toolbar={data?.jam && <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock3 className="size-4" aria-hidden /> Jam Outlet <strong className="text-foreground">{jamJadwal(data.jam)}</strong>
      </p>}
      rows={(data?.anggota ?? []).map((orang) => ({ id: String(orang.id), sel: [
        <div key="nama">
          <TeksSel className="max-w-32 font-medium" bukaSaatDiketuk>{orang.nama || "ID belum dikenali"}</TeksSel>
          <span className="block text-xs text-muted-foreground">{orang.jabatan}</span>
        </div>,
        ...[...orang.pola].map((hari, i) => <TandaHari key={HARI_JADWAL[i]} nilai={hari} />),
        formatNumber(jumlahHariMasuk(orang.pola)),
      ] }))} />
  </section>;
}
