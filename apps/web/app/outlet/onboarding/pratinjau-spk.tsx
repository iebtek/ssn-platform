"use client";

import Link from "next/link";
import { useCallback, useRef, useState, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { isiTemplateSPK, type BlokDokumen } from "../../../../../packages/domain/src/hrd/komunikasi";
import { Card } from "../../gaya/b/_ui/card";
import { kartuIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, formHalaman } from "../../central-kitchen/_bersama/tabel";
import { useJejakDetail } from "../../_kerangka/workspace-shell";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { komunikasi, teksGalat } from "../../_hrd/komunikasi-data";
import { IsiDokumen } from "../../_hrd/komunikasi-ui";
import { bacaSPK, SalinanSPK } from "../../_hrd/salinan-spk";

type Template = { versi_id: string; isi: BlokDokumen[]; kolom: Parameters<typeof isiTemplateSPK>[1] };
const pratinjau = () => komunikasi<Template | null>("hrd_pratinjau_spk");

function FormSPK({ spk, selesai }: { spk: Template; selesai: () => void }) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const pen = useRef<{ id: number; x: number; y: number } | null>(null);
  const [dibaca, aturDibaca] = useState(false);
  const [bertanda, aturBertanda] = useState(false);
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");

  function gambar(e: PointerEvent<HTMLCanvasElement>, mulai = false) {
    const bidang = e.currentTarget;
    const ctx = bidang.getContext("2d");
    if (!ctx || sibuk || (!mulai && pen.current?.id !== e.pointerId)) return;
    if (mulai) {
      if (pen.current || e.button !== 0) return;
      bidang.setPointerCapture(e.pointerId);
    }
    const batas = bidang.getBoundingClientRect();
    const x = (e.clientX - batas.left) * bidang.width / batas.width;
    const y = (e.clientY - batas.top) * bidang.height / batas.height;
    const dari = pen.current ?? { x: x - 0.5, y };
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineWidth = 4;
    ctx.moveTo(dari.x, dari.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    pen.current = { id: e.pointerId, x, y };
    aturBertanda(true);
  }

  function hapus() {
    const bidang = kanvas.current;
    bidang?.getContext("2d")?.clearRect(0, 0, bidang.width, bidang.height);
    aturBertanda(false);
  }

  async function simpan() {
    if (!dibaca || !bertanda || !kanvas.current) return;
    aturSibuk(true);
    aturGalat("");
    try {
      await komunikasi("hrd_tandatangani_spk", { versi_id: spk.versi_id, kolom: spk.kolom, dibaca,
        png: kanvas.current.toDataURL("image/png").split(",")[1], perangkat: navigator.userAgent });
      selesai();
    } catch (e) {
      aturGalat(teksGalat(e));
    } finally {
      aturSibuk(false);
    }
  }

  return <>
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className={kartuIsian}>
        <p className="text-sm text-muted-foreground">Surat Perjanjian Kerja</p>
        <div className="grid gap-4 rounded-lg border bg-card p-4"><IsiDokumen isi={isiTemplateSPK(spk.isi, spk.kolom)} /></div>
      </Card>
      <Card className={kartuIsian}>
        <h2 className="font-semibold">Tanda tangan karyawan</h2>
        <label className="flex items-start gap-2"><input type="checkbox" checked={dibaca} disabled={sibuk}
          onChange={(e) => aturDibaca(e.target.checked)} />Saya sudah membaca seluruh isi SPK dan menyetujuinya.</label>
        <p id="petunjuk-tanda" className="text-sm text-muted-foreground">Tanda tangan dengan jari atau tetikus di kotak berikut.</p>
        <canvas ref={kanvas} width={640} height={240} role="img" aria-label="Bidang tanda tangan"
          aria-describedby="petunjuk-tanda" className="h-auto w-full touch-none rounded-lg border bg-white"
          onPointerDown={(e) => gambar(e, true)} onPointerMove={(e) => gambar(e)}
          onLostPointerCapture={() => { pen.current = null; }} />
        <p className="text-sm text-muted-foreground">Tanda tangan HRD sudah tercetak di SPK. Setelah ditandatangani, salinan tersedia di Data diri.</p>
      </Card>
    </div>
    <BilahAksi sekunder={[{ aksi: "hapus", label: "Hapus tanda tangan", disabled: !bertanda || sibuk, jalankan: hapus }]}
      utama={<TombolAksi aksi="simpan" utama disabled={!dibaca || !bertanda || sibuk} onClick={() => void simpan()}>Tanda tangani</TombolAksi>} />
  </>;
}

export function PratinjauSPK() {
  const hasil = useMuatDaftar(pratinjau);
  const salinan = useMuatDaftar(bacaSPK);
  const spk = hasil.data;
  const router = useRouter();
  const kembali = useCallback(() => router.push("/outlet/onboarding/"), [router]);
  useJejakDetail("Tanda tangan SPK", kembali);
  return <section className={formHalaman}>
    <Button className="w-fit px-0" variant="link" asChild><Link href="/outlet/onboarding/"><ArrowLeft aria-hidden />Kembali ke Onboarding</Link></Button>
    <header>
      <h1 className={judulHalaman}>Surat Perjanjian Kerja</h1>
      {spk && !salinan.data && <p className="text-muted-foreground">{spk.kolom.nama} · {spk.kolom.jabatan} · {spk.kolom.outlet} · mulai {formatTanggal(spk.kolom.tgl_mulai)}</p>}
    </header>
    {salinan.data ? <SalinanSPK spk={salinan.data} /> : hasil.galat || salinan.galat
      ? <GalatMuat galat={hasil.galat || salinan.galat || ""} coba={() => { hasil.muat(); salinan.muat(); }} />
      : hasil.menyegarkan || salinan.menyegarkan ? <GarisMemuat />
      : spk ? <FormSPK key={spk.versi_id} spk={spk} selesai={salinan.segarkan} />
      : <p>Pratinjau SPK belum tersedia. Hubungi HRD.</p>}
  </section>;
}
