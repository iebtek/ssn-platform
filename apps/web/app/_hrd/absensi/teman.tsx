"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useState } from "react";
import Link from "next/link";
import { Camera, LogIn, LogOut } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { Input } from "../../gaya/b/_ui/input";
import { TabelCK, Status, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { jamJadwal, labelAbsen, namaOutletAbsen, type HariAbsen, type KirimanAbsen, type TemanAbsen } from "./data";
import { Stepper } from "./stepper";

const alurTeman = [
  { judul: "Pilih teman", keterangan: "Pilih aksi masuk atau pulang." },
  { judul: "Selfie teman", keterangan: "Pastikan wajah teman terlihat jelas." },
  { judul: "Kirim", keterangan: "Periksa ringkasan dan isi alasan." },
];
const ikonAksiAbsen = { masuk: LogIn, pulang: LogOut };

export function LangkahTeman({ aktif }: { aktif: number }) {
  return <Stepper langkah={alurTeman} aktif={aktif} />;
}

export function DaftarTemanAbsen({ data, antrean, kembali, dariBeranda, pilih }: {
  data: HariAbsen; antrean: KirimanAbsen[]; kembali: () => void; dariBeranda: boolean; pilih: (teman: TemanAbsen) => void;
}) {
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);
  const jadwal = data.jam_kerja;
  const rows = data.teman.filter((teman) => teman.nama.toLowerCase().includes(cari.trim().toLowerCase())).map((teman) => {
    const IkonAksi = ikonAksiAbsen[teman.jenis];
    const aksi = labelAbsen(teman.jenis);
    const tertunda = antrean.some((a) => a.subjek_id === teman.id && !a.ditolak);
    const tertahan = teman.jenis === "pulang" && data.pengumuman > 0;
    return {
      id: teman.id,
      sel: [
        <div key="nama">
          <TeksSel bukaSaatDiketuk className="font-medium max-sm:max-w-24">{formatNamaOrang(teman.nama)}</TeksSel>
          <p className="text-xs text-muted-foreground">{teman.jabatan}</p>
        </div>,
        tertunda ? <Status key="status" nilai="Tertunda" varian="Menunggu" /> : <Status key="status"
          nilai={teman.jenis === "masuk" ? "Belum dicatat" : "Berjalan"} />,
        jadwal ? (teman.jenis === "masuk" ? "Masuk " + jamJadwal(jadwal.jam_masuk) : "Pulang " + jamJadwal(jadwal.jam_pulang)) : "—",
      ],
      aksi: <Tooltip><TooltipTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" aria-label={aksi + " " + teman.nama}
          disabled={tertunda || tertahan} onClick={() => pilih(teman)}><IkonAksi aria-hidden /></Button>
      </TooltipTrigger><TooltipContent>{aksi}</TooltipContent></Tooltip>,
    };
  });
  const adaPulangTertahan = data.pengumuman > 0 && data.teman.some((teman) => teman.jenis === "pulang");
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul={dariBeranda ? "Beranda Crew" : "Absen"} href={dariBeranda ? "/outlet/" : "/outlet/absen/"} kembali={kembali} />
    <h1 className={judulHalaman}>Absenkan teman</h1>
    <LangkahTeman aktif={0} />
    <h2 className="font-semibold">Pilih teman · {namaOutletAbsen(data)}</h2>
    {adaPulangTertahan && <p className="rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      <Link href="/outlet/pengumuman/" className="font-semibold underline">Konfirmasi pengumuman wajib</Link> untuk membuka aksi pulang.
    </p>}
    <TabelCK judul="Pilih teman" kolom={["Nama", "Status", "Jam Outlet"]} rows={rows} aksi page={page} setPage={setPage} toolbar={null}
      kosong={{ judul: "Belum ada teman yang bisa dipilih", catatan: "Teman yang bisa diabsenkan akan muncul di sini.",
        reset: !!cari.trim() && (() => { setCari(""); setPage(1); }) }}
      cari={<Input type="search" aria-label="Cari nama" placeholder="Cari nama" value={cari} onChange={(e) => {
        setCari(e.target.value); setPage(1);
      }} />} />
    <Button asChild variant="outline" className="w-full sm:w-fit">
      <Link href="/outlet/freelance/">Freelance</Link>
    </Button>
    <p className="flex items-start gap-2 rounded-lg border bg-muted p-3 text-sm">
      <Camera aria-hidden className="size-4 shrink-0" />Selfie harus memperlihatkan wajah teman yang diabsenkan. HRD dapat melihat siapa yang mengirim.
    </p>
  </section>;
}
