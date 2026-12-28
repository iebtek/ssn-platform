"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Camera, Check, RotateCcw, X } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../../gaya/b/_ui/dialog";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { kecilkanFoto } from "../../central-kitchen/stok-terbuang/kompres-foto";
import type { PosisiAbsen } from "./data";

export function bacaPosisiAbsen(): Promise<PosisiAbsen | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve({
      lintang: coords.latitude, bujur: coords.longitude, akurasi: coords.accuracy,
    }), () => resolve(null), { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 });
  });
}

async function potretSelfie(video: HTMLVideoElement) {
  const kanvas = document.createElement("canvas");
  const skala = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
  kanvas.width = Math.round(video.videoWidth * skala);
  kanvas.height = Math.round(video.videoHeight * skala);
  const grafis = kanvas.getContext("2d");
  if (!grafis || !kanvas.width || !kanvas.height) throw new Error("Kamera belum siap.");
  grafis.drawImage(video, 0, 0, kanvas.width, kanvas.height);
  const gambar = await new Promise<Blob | null>((resolve) => kanvas.toBlob(resolve));
  if (!gambar) throw new Error("Selfie belum berhasil diambil.");
  return kecilkanFoto(new File([gambar], "selfie.png", { type: "image/png" }));
}

export function KameraAbsen({ label, batal, gagal, ambilUlang, pakai }: {
  label: string; batal: () => void; gagal: () => void; ambilUlang: () => void; pakai: (foto: Blob) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [siap, setSiap] = useState(false);
  const [foto, setFoto] = useState<{ berkas: Blob; url: string }>();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const saatGagal = useEffectEvent(gagal);
  const aktif = useRef(false);

  useEffect(() => {
    let dibatalkan = false;
    aktif.current = true;
    let aliran: MediaStream | undefined;
    async function buka() {
      try {
        aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (dibatalkan || !video.current) {
          aliran.getTracks().forEach((t) => t.stop());
          return;
        }
        video.current.srcObject = aliran;
        void video.current.play().catch(() => { if (!dibatalkan) saatGagal(); });
      } catch {
        if (!dibatalkan) saatGagal();
      }
    }
    void buka();
    return () => {
      dibatalkan = true;
      aktif.current = false;
      aliran?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url); }, [foto]);

  async function potret() {
    if (!video.current || !siap || sibuk) return;
    setSibuk(true);
    try {
      const berkas = await potretSelfie(video.current);
      if (aktif.current) setFoto({ berkas, url: URL.createObjectURL(berkas) });
    } catch {
      if (aktif.current) setGalat("Selfie belum berhasil diambil. Coba lagi.");
    } finally {
      if (aktif.current) setSibuk(false);
    }
  }

  return <Dialog open onOpenChange={(buka) => { if (!buka) batal(); }}>
    <DialogContent showCloseButton={false}
      className="inset-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col overflow-hidden rounded-none bg-foreground p-0 text-background sm:max-w-none">
      <video ref={video} muted autoPlay playsInline aria-hidden className={"absolute inset-0 size-full object-cover -scale-x-100" + (foto ? " invisible" : "")}
        onPlaying={() => setSiap(true)} />
      {foto && /* eslint-disable-next-line @next/next/no-img-element */
        <img src={foto.url} alt="Pratinjau selfie" className="absolute inset-0 size-full object-contain" />}
      <div className="relative grid grid-cols-[auto_1fr_auto] items-start gap-2 p-4">
        <Button size="icon" variant="secondary" aria-label="Tutup kamera" onClick={batal}><X aria-hidden /></Button>
        <DialogTitle className="justify-self-center rounded-lg bg-card px-3 py-2 text-center text-foreground">{label}</DialogTitle>
        <span aria-hidden className="size-9" />
      </div>
      <DialogDescription className="sr-only">Ambil selfie dari kamera depan untuk mencatat kehadiran.</DialogDescription>
      {!foto && <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="aspect-square w-3/5 max-w-xs rounded-full border-2 border-background/90 shadow-sm" />
      </div>}
      <div className="relative mt-auto grid justify-items-center gap-3 p-4 pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]">
        {galat && <p role="alert" className="rounded-lg bg-card p-2 text-foreground">{galat}</p>}
        {foto ? <>
          <p className="rounded-lg bg-card px-3 py-2 text-foreground">Pastikan wajah terlihat jelas.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => { setFoto(undefined); setGalat(""); ambilUlang(); }}><RotateCcw aria-hidden />Ambil ulang</Button>
            <Button onClick={() => pakai(foto.berkas)}><Check aria-hidden />Pakai foto</Button>
          </div>
        </> : <>
          {!siap && <p role="status" className="rounded-lg bg-card px-3 py-2 text-foreground">Membuka kamera depan…</p>}
          <Button size="icon" variant="secondary" className="size-14 rounded-full" aria-label="Potret" disabled={!siap || sibuk} onClick={potret}>
            <Camera aria-hidden className="size-6" />
          </Button>
        </>}
      </div>
    </DialogContent>
  </Dialog>;
}

export function IzinKameraAbsen({ kembali, coba }: { kembali: () => void; coba: () => void }) {
  return <section className={formHalaman}>
    <KembaliInduk judul="Absen" href="/outlet/absen/" kembali={kembali} />
    <header><h1 className={judulHalaman}>Izinkan kamera</h1>
      <p className="text-sm text-muted-foreground">Absen memerlukan selfie dari kamera depan.</p>
    </header>
    <div className={kartuIsian + " grid gap-3 rounded-xl"}>
      <h2 className="font-semibold">Chrome di Android</h2>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Ketuk ikon setelan situs di kiri alamat.</li><li>Buka Izin, lalu ubah Kamera ke Izinkan.</li>
      </ol>
      <h2 className="font-semibold">Safari di iPhone</h2>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Ketuk menu halaman di kiri alamat, lalu Pengaturan Situs Web.</li><li>Pilih Kamera, lalu Izinkan.</li>
      </ol>
    </div>
    <BilahAksi utama={<Button data-utama onClick={coba}><RotateCcw aria-hidden />Coba lagi</Button>} />
  </section>;
}
