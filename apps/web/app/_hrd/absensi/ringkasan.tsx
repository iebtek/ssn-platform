"use client";

import { formatNamaOrang } from "@ssn/domain";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { Camera, CircleCheck } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { formHalaman, judulHalaman, Status } from "../../central-kitchen/_bersama/tabel";
import {
  kebutuhanAbsen, perluAlasanCepat, type AlasanCepat, type JenisAbsen, type StatusLokasi,
} from "../../../../../packages/domain/src/hrd/absensi";
import { judulAlasanLokasi, jamTampil, labelAbsen, labelLokasi, namaOutletAbsen, type HariAbsen, type HasilAbsen } from "./data";

export type SubjekAbsen = { id: string; nama: string; jenis: JenisAbsen };
export type IsianAbsen = { alasan_lokasi: string; alasan_wakil: string; sebab_cepat: AlasanCepat | null; alasan_cepat: string };

function RincianAbsen({ baris }: { baris: [string, ReactNode][] }) {
  return <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 text-base">
    {baris.map(([label, isi]) => <Fragment key={label}>
      <dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 break-words font-medium">{isi}</dd>
    </Fragment>)}
  </dl>;
}

export function RingkasanAbsen({ data, subjek, foto, lokasi, waktu, online, sibuk, galat, kode,
  bukaKamera, kembali, kirim, stepper }: {
  data: HariAbsen; subjek: SubjekAbsen; foto: Blob; lokasi: StatusLokasi | undefined;
  waktu: number; online: boolean; sibuk: boolean; galat: string; kode: string;
  bukaKamera: () => void; kembali: () => void; kirim: (isian: IsianAbsen) => void; stepper?: ReactNode;
}) {
  const [url, setUrl] = useState("");
  const [alasanLokasi, setAlasanLokasi] = useState("");
  const [alasanWakil, setAlasanWakil] = useState("");
  const [sebabCepat, setSebabCepat] = useState<AlasanCepat | "">("");
  const [alasanCepat, setAlasanCepat] = useState("");
  useEffect(() => {
    const alamat = URL.createObjectURL(foto);
    const mulai = window.setTimeout(() => setUrl(alamat), 0);
    return () => { window.clearTimeout(mulai); URL.revokeObjectURL(alamat); };
  }, [foto]);

  const wakil = subjek.id !== data.id;
  const jenis = subjek.jenis;
  const jam = jamTampil(waktu);
  const jadwal = data.jam_kerja;
  const cepat = kode === "P4603" || !!(jadwal && perluAlasanCepat(jenis, jam.replace(".", ":"),
    jadwal.jam_pulang.slice(0, 5), jadwal.batas_pulang_cepat_menit));
  const butuhLokasi = kode === "P4602" || (lokasi !== undefined && lokasi !== "dalam_radius");
  const wajib = kebutuhanAbsen({
    jenis, masuk: jenis === "pulang", pulang: false, foto: true, wakil, cepat, pengumuman: data.pengumuman > 0,
    lokasi: butuhLokasi ? "luar_radius" : "dalam_radius",
    alasanLokasi, alasanWakil, sebabCepat, alasanCepat,
  });
  const belumLengkap = !lokasi || Object.values(wajib).some(Boolean);
  const tahap = wakil ? "Absenkan teman" : labelAbsen(jenis);
  return <section className={formHalaman}>
    <KembaliInduk judul={wakil ? "pilih teman" : "Absen"} href="/outlet/absen/" kembali={kembali} />
    <h1 className={judulHalaman}>{tahap}</h1>
    {stepper}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <Card className={kartuIsian}>
        <div className="flex min-w-0 items-center gap-3 lg:flex-col lg:items-start">
          {url && /* eslint-disable-next-line @next/next/no-img-element */
            <img src={url} alt="Selfie untuk absen" className="size-20 shrink-0 rounded-lg object-cover lg:aspect-video lg:h-auto lg:max-h-64 lg:w-full lg:object-contain lg:bg-muted" />}
          <div className="min-w-0 space-y-2">
            <p className="break-words font-medium">{formatNamaOrang(subjek.nama)}</p>
            <Button size="sm" variant="outline" onClick={bukaKamera} disabled={sibuk}><Camera aria-hidden />Ambil ulang</Button>
          </div>
        </div>
      </Card>
      <div className="grid min-w-0 gap-4 lg:flex lg:flex-col lg:[&>*:last-child]:flex-1">
        <Card className={kartuIsian}>
          <h2 className="font-semibold">Ringkasan</h2>
          <RincianAbsen baris={[
            [wakil ? "Untuk" : "Nama", formatNamaOrang(subjek.nama)], ["Outlet", namaOutletAbsen(data)], [online ? "Jam server" : "Jam HP", jam],
            ...(wakil ? [["Jenis", labelAbsen(jenis)], ["Oleh", formatNamaOrang(data.nama)]] as [string, string][] : []),
            ["Lokasi", lokasi ? <Status nilai={labelLokasi[lokasi]} varian={lokasi === "dalam_radius" ? "Selesai" : "Menunggu"} /> : "Memeriksa lokasi…"],
          ]} />
        </Card>
        {cepat && <Card className={kartuIsian}>
          <h2 className="font-semibold">Pulang cepat</h2>
          <ToggleGroup type="single" value={sebabCepat} aria-label="Jenis alasan pulang cepat"
            onValueChange={(nilai) => { if (nilai === "Sakit" || nilai === "Izin") setSebabCepat(nilai); }}>
            <ToggleGroupItem value="Sakit">Sakit</ToggleGroupItem><ToggleGroupItem value="Izin">Izin</ToggleGroupItem>
          </ToggleGroup>
        </Card>}
        {cepat && sebabCepat === "Izin" && <KartuCatatan judul="Alasan izin" aria-required="true" maxLength={500}
          placeholder="Contoh: Perlu istirahat di rumah (minimal 3 karakter)…" value={alasanCepat} onChange={(e) => setAlasanCepat(e.target.value)} />}
        {butuhLokasi && <KartuCatatan judul={judulAlasanLokasi(lokasi)} aria-required="true" maxLength={500}
          placeholder="Contoh: Lokasi perangkat kurang akurat…" value={alasanLokasi}
          onChange={(e) => setAlasanLokasi(e.target.value)} />}
        {wakil && <KartuCatatan judul="Alasan absenkan teman" aria-required="true" maxLength={500}
          placeholder="Contoh: HP teman sedang bermasalah…" value={alasanWakil}
          onChange={(e) => setAlasanWakil(e.target.value)} />}
      </div>
    </div>
    <BilahAksi utama={<Button data-utama disabled={belumLengkap || sibuk} onClick={() => kirim({
      alasan_lokasi: butuhLokasi ? alasanLokasi : "", alasan_wakil: wakil ? alasanWakil : "",
      sebab_cepat: cepat ? sebabCepat || null : null, alasan_cepat: cepat && sebabCepat === "Izin" ? alasanCepat : "",
    })}>{sibuk ? "Mengirim…" : wakil ? "Kirim absen" : "Kirim"}</Button>} />
  </section>;
}

export function AbsenTercatat({ data, kembali }: { data: HasilAbsen; kembali: () => void }) {
  const durasi = data.masuk ? Math.floor((Date.parse(data.waktu) - Date.parse(data.masuk)) / 60_000) : null;
  return <section className={formHalaman}>
    <KembaliInduk judul="Absen" href="/outlet/absen/" kembali={kembali} />
    <h1 className={judulHalaman}>Absen</h1>
    <Card role="status" className={kartuIsian}>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-success p-2 text-success-foreground"><CircleCheck aria-hidden /></span>
        <div><h2 className="text-lg font-semibold">Tercatat {jamTampil(data.waktu)}</h2>
          <p>{labelAbsen(data.jenis)}{durasi !== null && " · kerja " + Math.floor(durasi / 60) + " j " + durasi % 60 + " m"}</p>
        </div>
      </div>
      <RincianAbsen baris={[
        ...(data.nama_subjek ? [["Untuk", data.nama_subjek]] as [string, string][] : []),
        ...(data.masuk ? [["Masuk", jamTampil(data.masuk)], ["Pulang", jamTampil(data.waktu)]] as [string, string][] : []),
        ["Lokasi", labelLokasi[data.lokasi]], ...(data.offline ? [["Sumber waktu", "Offline"]] as [string, string][] : []),
      ]} />
    </Card>
  </section>;
}
