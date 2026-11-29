"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Button } from "@ssn/ui/components/button";
import { labelPeran } from "@ssn/domain/peran";
import { formatNumber } from "@ssn/domain";
import { useAkses } from "../../masuk/sesi";
import { formatTanggal } from "../_bersama/isian";
import { hariIni } from "../_bersama/tanggal-ck";
import { tombolUtamaHP } from "../_bersama/tabel";
import { bahanContoh, sumberContoh } from "./contoh";
import { alamatProduksi } from "./detail";
import { Kembali, tandaPrototipe } from "./form";
import type { Packing, Produk, Versi } from "./resep";
import "./cetak.css";

export function CetakResep({ produk, versi, semua, packing, kategori, kembali }: {
  produk: Produk; versi: Versi; semua: Produk[]; packing: Packing[]; kategori?: string; kembali: () => void;
}) {
  const akses = useAkses();
  const awal = useRef<HTMLElement>(null);
  useEffect(() => {
    awal.current?.scrollIntoView({ block: "start" });
  }, []);
  const peran = akses.status === "aktif" ? labelPeran[akses.peran] : "Central Kitchen";
  const jenis = versi.status === "Draf" ? produk.jenis : versi.jenis ?? produk.jenis;
  const satuan = (versi.status === "Diganti" && versi.hargaAktivasi?.satuan) || produk.satuan;
  const isi = <article className="kartu-resep mx-auto grid w-full max-w-3xl min-w-0 gap-5 rounded-lg border bg-card p-4 md:p-6">
    <header className="flex flex-wrap justify-between gap-3 border-b-2 pb-3">
      <div>
        <p className="text-xs font-semibold">SEBLAK NGAMBEK · CENTRAL KITCHEN</p>
        <h1 className="text-xl font-bold tracking-tight">Kartu Resep · {produk.nama}</h1>
      </div>
      <div className="text-sm text-muted-foreground">
        <p>Versi {versi.nomor}{versi.status === "Draf" ? " · Draf" : ""}</p>
        {versi.dari && <p>Berlaku sejak {formatTanggal(versi.dari)}</p>}
      </div>
    </header>
    <dl className="grid grid-cols-2 gap-3 rounded-md border p-3 text-sm sm:grid-cols-3">
      <div><dt>Hasil standar</dt><dd className="font-semibold">{formatNumber(versi.hasil)} {satuan} per batch</dd></div>
      <div><dt>Kategori</dt><dd className="font-semibold">{kategori || "—"}</dd></div>
      <div><dt>Toleransi waste</dt><dd className="font-semibold">{formatNumber(versi.toleransi)}%</dd></div>
    </dl>
    <div className="kartu-resep-tabel overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Takaran bahan">
      <table aria-label="Takaran untuk 1, 2, dan 3 batch">
        <thead><tr><th scope="col">No</th><th scope="col">Bahan</th>
          {[1, 2, 3].map((n) => <th key={n} scope="col" className="text-right">{n} batch</th>)}
          <th scope="col">Catatan</th></tr></thead>
        <tbody>{versi.baris.map((baris, i) => {
          const sumber = sumberContoh.find(({ id }) => id === baris.id) ?? semua.find(({ id }) => id === baris.id);
          return sumber && <tr key={baris.id}><td>{i + 1}</td><td>{sumber.nama}</td>
            {[1, 2, 3].map((n) => <td key={n} className="text-right whitespace-nowrap">{formatNumber(baris.takaran * n)} {sumber.satuan}</td>)}
            <td>{baris.menyusut && "Berat sebelum diproses / Berat setelah diproses"}</td></tr>;
        })}</tbody>
      </table>
    </div>
    {jenis === "Produk" && <section className="grid gap-2">
      <h2 className="font-semibold">Kemasan jual</h2>
      <div className="kartu-resep-tabel overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Rincian kemasan jual">
        <table aria-label="Bahan packing">
          <thead><tr>
            <th scope="col">Kemasan / Bahan packing</th>
            <th scope="col" className="text-right">Jumlah</th>
            <th scope="col">Satuan</th>
          </tr></thead>
          {versi.kemasan.map(({ id, isi }) => {
            const acuan = packing.find((p) => p.id === id);
            return acuan && <tbody key={id}>
              <tr className="kelompok-kemasan bg-muted">
                <th scope="rowgroup" className="wrap-anywhere">{acuan.nama}</th>
                <td colSpan={2} className="text-right whitespace-nowrap">Isi {formatNumber(isi)} {satuan}</td>
              </tr>
              {acuan.baris.map(({ id, takaran }) => {
                const bahan = bahanContoh.find((b) => b.id === id);
                return bahan && <tr key={id}>
                  <td className="indentasi-bahan-packing wrap-anywhere">{bahan.nama}</td>
                  <td className="text-right whitespace-nowrap">{formatNumber(takaran)}</td>
                  <td className="whitespace-nowrap">{bahan.satuan}</td>
                </tr>;
              })}
            </tbody>;
          })}
        </table>
      </div>
    </section>}
    <section className="grid gap-2">
      <h2 className="font-semibold">Catatan resep</h2>
      <p className="min-h-14 whitespace-pre-wrap rounded-md border p-3 text-sm">{versi.catatan || "—"}</p>
    </section>
    <footer className="grid grid-cols-2 gap-4 pt-8 text-sm">
      <p className="border-t pt-2">Dicetak {formatTanggal(hariIni())} · {peran}</p>
      <p className="border-t pt-2 text-right">Disetujui · Owner / Manager</p>
    </footer>
  </article>;
  return <section ref={awal} className="grid min-w-0 gap-4">
    {tandaPrototipe}
    <div className="flex items-center justify-between">
      <Kembali href={alamatProduksi} tujuan="Acuan Produksi" aksi={kembali} />
      <Button className={tombolUtamaHP} onClick={() => window.print()}>Cetak</Button>
    </div>
    {isi}
    {createPortal(<div className="kartu-resep-cetak">{isi}</div>, document.body)}
  </section>;
}
