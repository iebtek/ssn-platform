"use client";

import { jarakTabel } from "../_bersama/tabel-dasar";
import { formatNumber } from "@ssn/domain";
import { formatTanggal } from "../_bersama/isian";
import type { Bahan } from "./resep";
import { alamatProduksi } from "./detail";
import { LembarCetakAcuan } from "./lembar-cetak";
import type { Packing, Produk, Versi } from "./resep";

export function CetakResep({ produk, versi, semua, packing, bahan, kategori, kembali }: {
  produk: Produk; versi: Versi; semua: Produk[]; packing: Packing[]; bahan: Bahan[]; kategori?: string; kembali: () => void;
}) {
  const jenis = versi.status === "Draf" ? produk.jenis : versi.jenis ?? produk.jenis;
  const satuan = (versi.status === "Diganti" && versi.hargaAktivasi?.satuan) || produk.satuan;
  return <LembarCetakAcuan judul={"Kartu Resep · " + produk.nama} tujuan="Acuan Produksi"
    href={alamatProduksi} kembali={kembali} identitas={
      <div className="text-sm text-muted-foreground sm:text-right">
        <p>Versi {versi.nomor}{versi.status === "Draf" ? " · Draf" : ""}</p>
        {versi.dari && <p>Berlaku sejak {formatTanggal(versi.dari)}</p>}
      </div>
    }>
    <dl className="grid grid-cols-2 gap-3 rounded-md border p-3 text-sm sm:grid-cols-3">
      <div><dt>Hasil standar</dt><dd className="font-semibold">{formatNumber(versi.hasil)} {satuan} per batch</dd></div>
      <div><dt>Kategori</dt><dd className="font-semibold">{kategori || "—"}</dd></div>
      <div><dt>Toleransi waste</dt><dd className="font-semibold">{formatNumber(versi.toleransi)}%</dd></div>
    </dl>
    <div className="kartu-resep-tabel overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Takaran bahan">
      <table className={jarakTabel} aria-label="Takaran untuk 1 batch">
        <thead><tr>
          <th scope="col">No</th><th scope="col">Bahan</th>
          <th scope="col" data-angka>Takaran (1 batch)</th><th scope="col">Catatan</th>
        </tr></thead>
        <tbody>{versi.baris.map((baris, i) => {
          const sumber = bahan.find(({ id }) => id === baris.id) ?? semua.find(({ id }) => id === baris.id);
          return sumber && <tr key={baris.id}>
            <td>{i + 1}</td><td className="wrap-anywhere">{sumber.nama}</td>
            <td data-angka className="whitespace-nowrap">{formatNumber(baris.takaran)} {sumber.satuan}</td>
            <td className="wrap-anywhere">{baris.menyusut && "Berat sebelum diproses / Berat setelah diproses"}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {jenis === "Produk" && <section className="grid gap-2">
      <h2 className="font-semibold">Kemasan jual</h2>
      <div className="kartu-resep-tabel overflow-x-auto rounded-md border" tabIndex={0} role="region" aria-label="Rincian kemasan jual">
        <table className={jarakTabel} aria-label="Kemasan jual">
          <thead><tr>
            <th scope="col">Kemasan</th><th scope="col" data-angka>Isi per kemasan</th>
          </tr></thead>
          <tbody>{versi.kemasan.map(({ id, isi }) => {
            const acuan = packing.find((p) => p.id === id);
            return acuan && <tr key={id}>
              <td className="wrap-anywhere">{acuan.nama}</td>
              <td data-angka className="whitespace-nowrap">{formatNumber(isi)} {satuan}</td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>}
    <section className="grid gap-2">
      <h2 className="font-semibold">Catatan resep</h2>
      <p className="min-h-14 whitespace-pre-wrap rounded-md border p-3 text-sm">{versi.catatan || "—"}</p>
    </section>
  </LembarCetakAcuan>;
}
