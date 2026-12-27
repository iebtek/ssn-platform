"use client";

import { formatNamaOrang } from "@ssn/domain";
import { useEffect, useState, type ReactNode } from "react";
import { Camera, CircleCheck } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { lokasiAbsen } from "../../../../../packages/domain/src/hrd/absensi";
import { jarakMeterLogistik } from "../../../../../packages/domain/src/logistik";
import { KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { KartuCatatan, kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { formHalaman, judulHalaman, Status } from "../../central-kitchen/_bersama/tabel";
import { Card } from "../../gaya/b/_ui/card";
import { bacaPosisiAbsen, IzinKameraAbsen, KameraAbsen } from "../../_hrd/absensi/kamera";
import { jamTampil, labelAbsen, judulAlasanLokasi, labelLokasi, namaOutletAbsen, type HariAbsen, type PosisiAbsen } from "../../_hrd/absensi/data";
import { LabelShiftFreelance } from "./status";
import type { HasilFreelance, KirimanFreelance, SubjekFreelance } from "./data";

export function ShiftFreelance({ subjek, hari, sibuk, kembali, kirim, stepper }: {
  subjek: SubjekFreelance; hari: HariAbsen; sibuk: boolean; kembali: () => void;
  kirim: (data: KirimanFreelance) => Promise<void>; stepper?: (langkah: number) => ReactNode;
}) {
  const [tahap, setTahap] = useState<"kamera" | "izin" | "ringkasan">("kamera");
  const [gps, setGps] = useState<PosisiAbsen | null>();
  const [foto, setFoto] = useState<Blob>();
  const [url, setUrl] = useState("");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState("");
  const [ulangGps, setUlangGps] = useState(0);
  const label = labelAbsen(subjek.jenis);
  const jarak = gps && hari.titik ? jarakMeterLogistik(gps, hari.titik) : null;
  const lokasi = gps === undefined ? undefined : lokasiAbsen(jarak, hari.titik?.radius_meter ?? null);
  const wajibAlasan = lokasi !== undefined && lokasi !== "dalam_radius";

  useEffect(() => {
    let aktif = true;
    void bacaPosisiAbsen().catch(() => null).then((posisi) => { if (aktif) setGps(posisi); });
    return () => { aktif = false; };
  }, [ulangGps]);
  useEffect(() => {
    if (!foto) return;
    const alamat = URL.createObjectURL(foto);
    const mulai = window.setTimeout(() => setUrl(alamat), 0);
    return () => { clearTimeout(mulai); URL.revokeObjectURL(alamat); };
  }, [foto]);

  function ulangPosisi() {
    if (gps === null) {
      setGps(undefined);
      setUlangGps((n) => n + 1);
    }
  }
  function batalKamera() {
    if (foto) setTahap("ringkasan");
    else kembali();
  }
  async function kirimShift() {
    if (!foto || gps === undefined || sibuk) return;
    const id = crypto.randomUUID();
    setGalat("");
    try {
      await kirim({ id, shift_id: subjek.shift_id ?? id, subjek, foto, gps, alasan, waktuHP: Date.now() });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Absen belum bisa disimpan.");
    }
  }

  if (tahap === "izin") return <IzinKameraAbsen kembali={batalKamera} coba={() => setTahap("kamera")} />;
  return <>
    <section className={formHalaman}>
      <KembaliInduk judul="Freelance" href="/outlet/freelance/" kembali={() => { if (!sibuk) kembali(); }} />
      <h1 className={judulHalaman}>{label} freelance</h1>
      {stepper?.(tahap === "ringkasan" ? 2 : 1)}
      {foto && <>
        {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          <Card className={kartuIsian}>
            <div className="flex min-w-0 items-center gap-3 lg:flex-col lg:items-start">
              {url && /* eslint-disable-next-line @next/next/no-img-element */
                <img src={url} alt="Selfie freelance" className="size-20 shrink-0 rounded-lg object-cover lg:aspect-video lg:h-auto lg:max-h-64 lg:w-full lg:object-contain lg:bg-muted" />}
              <div className="min-w-0 space-y-2">
                <p className="break-words font-medium">{formatNamaOrang(subjek.nama)}</p>
                <Button size="sm" variant="outline" disabled={sibuk}
                  onClick={() => { ulangPosisi(); setTahap("kamera"); }}><Camera aria-hidden />Ambil ulang</Button>
              </div>
            </div>
          </Card>
          <div className="grid min-w-0 gap-4 lg:flex lg:flex-col lg:[&>*:last-child]:flex-1">
            <Card className={kartuIsian}>
              <h2 className="font-semibold">Ringkasan</h2>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 text-base">
                <dt className="text-muted-foreground">Untuk</dt><dd className="break-words font-medium">{formatNamaOrang(subjek.nama)}</dd>
                <dt className="text-muted-foreground">Outlet</dt><dd className="break-words font-medium">{namaOutletAbsen(hari)}</dd>
                <dt className="text-muted-foreground">Oleh</dt><dd className="break-words font-medium">{formatNamaOrang(hari.nama)}</dd>
                <dt className="text-muted-foreground">Lokasi</dt><dd>{lokasi
                  ? <Status nilai={labelLokasi[lokasi]} varian={lokasi === "dalam_radius" ? "Selesai" : "Menunggu"} />
                  : "Memeriksa lokasi…"}</dd>
              </dl>
            </Card>
            {wajibAlasan && <KartuCatatan judul={judulAlasanLokasi(lokasi)} aria-required="true" maxLength={500}
              placeholder="Contoh: Lokasi perangkat kurang akurat…"
              value={alasan} onChange={(e) => setAlasan(e.target.value)} />}
          </div>
        </div>
        <BilahAksi label="Aksi absen freelance" utama={<Button data-utama
          disabled={!lokasi || sibuk || (wajibAlasan && !alasan.trim())} onClick={() => void kirimShift()}>
          {sibuk ? "Mengirim…" : "Kirim " + label.toLowerCase()}
        </Button>} />
      </>}
    </section>
    {tahap === "kamera" && <KameraAbsen label={label + " · " + formatNamaOrang(subjek.nama)}
      batal={batalKamera} gagal={() => setTahap("izin")} ambilUlang={ulangPosisi}
      pakai={(gambar) => { setFoto(gambar); setTahap("ringkasan"); }} />}
  </>;
}

export function FreelanceTercatat({ hasil, kembali }: { hasil: HasilFreelance; kembali: () => void }) {
  return <section className={formHalaman}>
    <KembaliInduk judul="Freelance" href="/outlet/freelance/" kembali={kembali} />
    <h1 className={judulHalaman}>Freelance</h1>
    <Card role="status" className={kartuIsian}>
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-success p-2 text-success-foreground"><CircleCheck aria-hidden /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Tercatat {jamTampil(hasil.waktu)}</h2>
          <p className="break-words">{labelAbsen(hasil.jenis)} · {formatNamaOrang(hasil.nama)}</p>
        </div>
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-2 text-base">
        <dt className="text-muted-foreground">Outlet</dt><dd className="break-words font-medium">{hasil.outlet_id}-{hasil.outlet}</dd>
        <dt className="text-muted-foreground">Status</dt><dd><LabelShiftFreelance status={hasil.status} /></dd>
        <dt className="text-muted-foreground">Lokasi</dt><dd>{labelLokasi[hasil.lokasi]}</dd>
        {hasil.offline && <><dt className="text-muted-foreground">Sumber waktu</dt><dd>Offline</dd></>}
      </dl>
    </Card>
    <BilahAksi label="Aksi hasil absen" utama={<Button data-utama onClick={kembali}>Ke daftar freelance</Button>} />
  </section>;
}
