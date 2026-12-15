"use client";

import { useCallback, useState } from "react";
import { cekGalatKantorPusat, pesanAbsensiKantorPusat, periksaKantorPusat } from "../akses-absensi";
import { useAkses } from "../../masuk/sesi";
import { Card } from "../../gaya/b/_ui/card";
import { AksesKaryawanCrew } from "../akses-karyawan";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ssn/ui/components/tabs";
import { Clock3 } from "lucide-react";
import { db } from "@ssn/db";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { IsiTabelKosong, judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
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

async function jadwalCrew(periksaHO: boolean) {
  const hasil = await db().rpc("hrd_jadwal_crew", {});
  await cekGalatKantorPusat(hasil.error, periksaHO);
  periksaRPCJadwal(hasil.error);
  return hasil.data as JadwalCrew & { outlet_lain?: JadwalCrew[] };
}

export default function JadwalCrewPage() {
  return <AksesKaryawanCrew judul="Jadwal"><JadwalCrewLayar /></AksesKaryawanCrew>;
}

function JadwalCrewLayar() {
  const periksaHO = periksaKantorPusat(useAkses());
  const ambil = useCallback(() => jadwalCrew(periksaHO), [periksaHO]);
  const jadwal = useMuatDaftar(ambil);
  const [halaman, setHalaman] = useState(1);
  const [pilihan, pilih] = useState("");
  const asal = jadwal.data;
  const daftar = asal ? [asal, ...asal.outlet_lain ?? []] : [];
  const data = daftar.find((item) => item.outlet_id === pilihan) ?? asal;
  const tabel = <>
    {data && <p className="min-w-0 text-sm text-muted-foreground wrap-break-word">{data.outlet_id} · {data.outlet}{data.berlaku_mulai
      ? " · Berlaku mulai " + tanggalJadwal(data.berlaku_mulai) : ""}</p>}
    <TabelCK key={data?.outlet_id} judul="Jadwal Outlet" kolom={["Nama", ...HARI_JADWAL, "Hari"]} kolomAngka={["Hari"]}
      page={halaman} setPage={setHalaman} memuat={jadwal.menyegarkan && !data}
      pesan={jadwal.galat && <span role="status">Jadwal tidak tersedia</span>}
      kosong={{ judul: "Belum ada jadwal terbit", catatan: "Jadwal akan muncul setelah HRD menerbitkannya." }}
      toolbar={data?.jam && <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Clock3 className="size-4" aria-hidden /> Jam Outlet <strong className="text-foreground">{jamJadwal(data.jam)}</strong>
      </p>}
      rows={(data?.anggota ?? []).map((orang) => ({ id: String(orang.id), sel: [
        <div key="nama">
          <TeksSel className="max-w-32 font-medium" bukaSaatDiketuk>{formatNamaOrang(orang.nama || "") || "ID belum dikenali"}</TeksSel>
          <span className="block text-xs text-muted-foreground">{orang.jabatan}</span>
        </div>,
        ...[...orang.pola].map((hari, i) => <TandaHari key={HARI_JADWAL[i]} nilai={hari} />),
        formatNumber(jumlahHariMasuk(orang.pola)),
      ] }))} />
  </>;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <h1 className={judulHalaman}>Jadwal</h1>
    {jadwal.galat === pesanAbsensiKantorPusat ? <Card className="@container flex-1 items-center justify-center"><IsiTabelKosong
      judul="Jadwal tidak tersedia"
      catatan="Akun ini tercatat sebagai karyawan Kantor Pusat. Jadwal di halaman ini hanya untuk tim Outlet dan Central Kitchen." /></Card> : <>
    {jadwal.galat && <GalatMuat galat={jadwal.galat} coba={jadwal.segarkan} ulangGalatBiasa />}
    {data && daftar.length > 1 ? <Tabs value={data.outlet_id} activationMode="manual"
      className="min-w-0" onValueChange={(nilai) => { pilih(nilai); setHalaman(1); }}>
      <div className="min-w-0 overflow-x-auto border-b">
        <TabsList variant="line" aria-label="Outlet">
          {daftar.map((item) => <TabsTrigger key={item.outlet_id} value={item.outlet_id}>
            {item.outlet_id} · {item.outlet}
          </TabsTrigger>)}
        </TabsList>
      </div>
      <TabsContent value={data.outlet_id} className="flex min-w-0 flex-col gap-4">{tabel}</TabsContent>
    </Tabs> : tabel}
    </>}
  </section>;
}
