"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "../../gaya/b/_ui/input";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { judulHalaman, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useAkses } from "../../masuk/sesi";
import { bacaFreelance } from "./data";
import { FormulirFreelance } from "./formulir";

function DaftarFreelance() {
  const router = useRouter();
  const muat = useMuatDaftar(bacaFreelance);
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const [formulir, setFormulir] = useState(false);
  const [pesan, setPesan] = useState("");
  const kata = cari.trim().toLowerCase();
  const rows = (muat.data ?? []).filter((orang) => orang.nama.toLowerCase().includes(kata)).map((orang) => ({
    id: orang.id,
    sel: [
      <TeksSel key="nama" bukaSaatDiketuk className="font-medium max-sm:max-w-24">{orang.nama}</TeksSel>,
      orang.outlet_daftar_id + "-" + orang.outlet_daftar,
      formatTanggal(orang.tanggal_daftar),
    ],
  }));

  if (formulir) return <FormulirFreelance kembali={() => {
    setFormulir(false);
    muat.segarkan();
  }} selesai={(nama) => {
    setCari(nama);
    setPage(1);
    setPesan("Freelance terdaftar.");
    setFormulir(false);
    muat.segarkan();
  }} />;

  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul="Absen" href="/outlet/absen/" kembali={() => router.push("/outlet/absen/")} />
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className={judulHalaman}>Freelance</h1>
      <TombolAksi aksi="tambah" utama disabled={!muat.data || !!muat.galat}
        onClick={() => { setPesan(""); setFormulir(true); }}>Daftar freelance baru</TombolAksi>
    </header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    <TabelCK judul="Freelance" kolom={["Nama", "Outlet terdaftar", "Tanggal daftar"]} rows={rows} toolbar={null}
      page={page} setPage={setPage} memuat={!muat.data && !muat.galat} menyegarkan={!!muat.data && muat.menyegarkan}
      pesan={muat.galat ? <GalatMuat galat={muat.galat} coba={muat.muat} ulangGalatBiasa /> : undefined}
      cari={<Input aria-label="Cari nama freelance" placeholder="Cari nama freelance" type="search" value={cari}
        onChange={(e) => { setCari(e.target.value); setPage(1); }} />} />
  </section>;
}

export default function Freelance() {
  const akses = useAkses();
  if (akses.status !== "aktif" || String(akses.peran) !== "crew" || !akses.teamOutlet) return null;
  return <DaftarFreelance />;
}
