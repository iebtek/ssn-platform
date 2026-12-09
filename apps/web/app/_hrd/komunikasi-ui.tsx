"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Status } from "../central-kitchen/_bersama/status";
import { Card } from "../gaya/b/_ui/card";
import { kartuIsian } from "../central-kitchen/_bersama/kartu-catatan";
import { useAkses } from "../masuk/sesi";
import type { BlokDokumen } from "../../../../packages/domain/src/hrd/komunikasi";
import { jabatan, type Outlet, type Sasaran, type Target } from "./komunikasi-data";

export function AksesKomunikasi({ peran, teamOutlet, children }: { peran: string[]; teamOutlet?: boolean; children: ReactNode }) {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  if (!peran.includes(akses.peran) && !(teamOutlet && akses.teamOutlet)) return <p role="alert">Halaman ini bukan untuk peranmu.</p>;
  return children;
}

const jenisSasaran = { semua: "Semua", outlet: "Outlet", jabatan: "Jabatan" };

export function PilihSasaran({ nilai, ubah, outlets, disabled }: {
  nilai: Target; ubah: (target: Target) => void; outlets: Outlet[]; disabled?: boolean;
}) {
  return <fieldset className="grid gap-3" disabled={disabled}>
    <legend className="mb-2 font-semibold">Penerima</legend>
    <div className="flex flex-wrap gap-2">
      {(Object.entries(jenisSasaran) as [Sasaran, string][]).map(([target, label]) =>
        <Button key={target} type="button" aria-pressed={nilai.target === target}
          variant={nilai.target === target ? "default" : "outline"} onClick={() => ubah({ target, sasaran: [] })}>{label}</Button>)}
    </div>
    {nilai.target !== "semua" && <div className="flex flex-wrap gap-3">
      {(nilai.target === "outlet" ? outlets : jabatan.map((id) => ({ id, nama: id }))).map(({ id,nama }) =>
        <label key={id} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={nilai.sasaran.includes(id)} onChange={(e) => ubah({ ...nilai,
            sasaran: e.target.checked ? [...nilai.sasaran, id] : nilai.sasaran.filter((item) => item !== id) })} />
          {nilai.target === "outlet" ? id + " · " + nama : nama}
        </label>)}
    </div>}
  </fieldset>;
}

export function StatusKonfirmasi({ nilai }: { nilai: "Terkirim" | "Belum konfirmasi" | "Sudah konfirmasi" }) {
  return <Status nilai={nilai} />;
}

export function BacaSampaiAkhir({ children, selesai, panduan }: {
  children: ReactNode; selesai: (akhir: boolean) => void; panduan?: boolean;
}) {
  const kotak = useRef<HTMLDivElement>(null);
  const isi = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wadah = kotak.current;
    const artikel = isi.current;
    if (!wadah || !artikel) return;
    function ukur() {
      if (wadah) selesai(wadah.scrollTop + wadah.clientHeight >= wadah.scrollHeight - 2);
    }
    const pengamat = new ResizeObserver(ukur);
    pengamat.observe(artikel);
    pengamat.observe(wadah);
    wadah.addEventListener("scroll", ukur, { passive: true });
    ukur();
    return () => {
      pengamat.disconnect();
      wadah.removeEventListener("scroll", ukur);
    };
  }, [selesai]);

  return <Card className={panduan ? "min-w-0 gap-0 py-0" : kartuIsian}>
    <div ref={kotak} tabIndex={0} role="region" aria-label="Isi bacaan"
      className={panduan ? "max-h-[55dvh] overflow-y-auto rounded-xl" : "max-h-[55dvh] overflow-y-auto"}>
      <div ref={isi} className={panduan ? "space-y-3.5 px-4 py-[18px] text-base leading-[1.75] sm:px-8 sm:py-7" : "grid gap-4"}>{children}</div>
    </div>
  </Card>;
}

export function LampiranPrivat({ bucket, berkas, nama, gambar }: {
  bucket: "hrd-dokumen" | "hrd-broadcast" | "hrd-spk"; berkas: string; nama: string; gambar?: boolean;
}) {
  const [tautan, aturTautan] = useState<{ berkas: string; alamat?: string }>();
  useEffect(() => {
    let aktif = true;
    void db().storage.from(bucket).createSignedUrl(berkas, 120).then(({ data }) => {
      if (aktif) aturTautan({ berkas, alamat: data?.signedUrl });
    });
    return () => { aktif = false; };
  }, [bucket, berkas]);
  if (tautan?.berkas !== berkas) return <p role="status">Memuat lampiran…</p>;
  if (!tautan.alamat) return <p role="status">Lampiran belum bisa dibuka.</p>;
  if (!gambar) return <a className="underline" target="_blank" rel="noopener noreferrer" href={tautan.alamat}>{nama}</a>;
  // URL sementara berasal dari bucket privat, bukan URL dari dokumen sumber.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={tautan.alamat} alt={nama} className="h-auto max-w-full rounded-md" />;
}

export function IsiDokumen({ isi, tampilkanTeks = (teks) => teks, panduan }: {
  isi: readonly BlokDokumen[]; tampilkanTeks?: (teks: string) => ReactNode; panduan?: boolean;
}) {
  return isi.map((blok, index) => {
    if (blok.jenis === "judul") {
      const Judul = blok.tingkat === 1 ? "h2" : blok.tingkat === 2 ? "h3" : "h4";
      return <Judul className={panduan ? "mt-8 text-xl leading-[1.35] font-bold first:mt-0" : "font-semibold"} key={index}>{tampilkanTeks(blok.teks)}</Judul>;
    }
    if (blok.jenis === "daftar") return <ul className={panduan ? "list-disc space-y-2.5 pl-5 marker:text-muted-foreground" : "list-disc space-y-1 pl-5"} key={index}>
      {blok.butir.map((butir,i) => <li key={i}>{tampilkanTeks(butir)}</li>)}
    </ul>;
    if (blok.jenis === "tabel") return <div key={index} role="region" aria-label="Tabel dalam dokumen" tabIndex={0} className="overflow-x-auto">
      <table className="w-full border-collapse bg-card"><tbody>
        {blok.baris.map((baris,i) => <tr key={i}>{baris.map((sel,j) => <td className="border p-2" key={j}>{tampilkanTeks(sel)}</td>)}</tr>)}
      </tbody></table>
    </div>;
    if (blok.jenis === "gambar") return <LampiranPrivat key={index} bucket="hrd-dokumen" berkas={blok.berkas} nama={blok.alt} gambar />;
    const contoh = panduan && /^Contoh(?:\s*:\s*|\s+)([\s\S]+)$/i.exec(blok.teks);
    if (contoh) return <div key={index} className="rounded-lg bg-muted px-4 py-3 text-[15px]">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Contoh</p>
      <p className="whitespace-pre-wrap wrap-break-word">{tampilkanTeks(contoh[1])}</p>
    </div>;
    return <p className="whitespace-pre-wrap wrap-break-word" key={index}>{tampilkanTeks(blok.teks)}</p>;
  });
}
