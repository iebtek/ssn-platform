"use client";

import { Camera, Megaphone, Radio, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { Button } from "@ssn/ui/components/button";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { gradasiKartuRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { formHalaman, judulHalaman, Status } from "../../central-kitchen/_bersama/tabel";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { aksiAbsen, type JenisAbsen } from "../../../../../packages/domain/src/hrd/absensi";
import { jamJadwal, jamTampil, labelAbsen, namaOutletAbsen, type HariAbsen, type KirimanAbsen } from "./data";

export function AbsenDepan({ data, online, antrean, waktu, sibuk, mulai, daftar, ulang, tutupDitolak }: {
  data: HariAbsen; online: boolean; antrean: KirimanAbsen[]; waktu: number; sibuk: boolean;
  mulai: (jenis: JenisAbsen) => void; daftar: () => void; ulang: () => void; tutupDitolak: (id: string) => void;
}) {
  const jenis = aksiAbsen(!!data.masuk, !!data.pulang);
  const tertahan = jenis === "pulang" && data.pengumuman > 0;
  const tertunda = antrean.some((a) => a.subjek_id === data.id && !a.ditolak);
  const adaTertunda = antrean.some((a) => !a.ditolak);
  const jadwal = data.jam_kerja;
  return <section className={formHalaman}>
    <header><h1 className={judulHalaman}>Absen</h1>
      <p className="text-sm text-muted-foreground">{formatTanggal(data.tanggal)} · {namaOutletAbsen(data)}</p>
    </header>
    {!online && <p role="status" className="flex items-start gap-2 rounded-lg border bg-muted p-3 text-sm">
      <Radio aria-hidden className="size-4 shrink-0" /><span><strong>Sinyal hilang.</strong> Absen disimpan di HP dan dikirim otomatis saat online, maksimal 3 hari.</span>
    </p>}
    {tertahan && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      <Megaphone aria-hidden className="size-4" />
      <span>Konfirmasi {data.pengumuman} pengumuman wajib sebelum absen pulang.</span>
      <Link className="font-medium underline" href="/outlet/pengumuman/">Buka Pengumuman</Link>
    </div>}
    {adaTertunda && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      <span role="status">Absen tertunda sampai server menerima kiriman.</span>
      {online && <Button size="sm" variant="outline" disabled={sibuk} onClick={ulang}>Coba kirim ulang</Button>}
    </div>}
    {antrean.filter((a) => a.ditolak).map((a) => <div key={a.id} role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/35 bg-card p-3 text-sm">
      <span>{labelAbsen(a.jenis)} gagal. {a.ditolak}</span>
      <Button variant="outline" size="sm" onClick={() => tutupDitolak(a.id)}>Tutup pemberitahuan</Button>
    </div>)}
    <section className={kartuIsian + " " + gradasiKartuRingkas + " grid gap-4 rounded-xl md:grid-cols-2 md:items-center"}>
      <div className="min-w-0 space-y-2">
        <h2 className="font-semibold">Jam kerja hari ini</h2>
        <p className="text-3xl font-bold tabular-nums">{jadwal ? jamJadwal(jadwal.jam_masuk) + " – " + jamJadwal(jadwal.jam_pulang) : "Belum diatur"}</p>
        {data.pulang ? <Status nilai="Pulang tercatat" varian="Selesai" /> : data.masuk
          ? <Status nilai={"Masuk " + jamTampil(data.masuk)} varian="Berjalan" />
          : <Status nilai="Belum absen" varian="Belum dicatat" />}
        <p className="text-sm text-muted-foreground">{online ? "Jam server " : "Jam HP "}{jamTampil(waktu)}</p>
      </div>
      {jenis && <Button size="lg" className="min-h-11 w-full" onClick={() => mulai(jenis)}
        disabled={!jadwal || sibuk || tertunda || tertahan}><Camera aria-hidden />{labelAbsen(jenis)}</Button>}
    </section>
    <div className="grid gap-2 sm:grid-cols-2">
      <Button variant="outline" className="min-h-11" disabled={!jadwal} onClick={daftar}><Users aria-hidden />Absenkan teman</Button>
      <Button variant="outline" className="min-h-11" disabled><UserPlus aria-hidden />Freelance · Segera hadir</Button>
    </div>
  </section>;
}
