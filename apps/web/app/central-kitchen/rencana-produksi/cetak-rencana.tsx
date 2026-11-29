import { formatNumber } from "@ssn/domain";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import logo from "../../../../../docs/bahan-desain/logo-seblak-ngambek.png";
import { cariProduk, totalBahan } from "./contoh";
import { jumlahSatuan } from "./tampilan";
import { kebutuhanPacking, sisaRencana, varianRencana } from "./rencana-packing";
import type { Rencana, stokKini } from "../log-produksi/sesi";
import cetak from "../log-produksi/form.module.css";
import gaya from "./cetak-rencana.module.css";

export function CetakRencana({ rencana, saldo, waktuCetak }: {
  rencana: Rencana[];
  saldo: ReturnType<typeof stokKini>;
  waktuCetak: RefObject<HTMLTimeElement | null>;
}) {
  const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(rencana[0].tanggal + "T00:00:00Z"));
  const masak = totalBahan(rencana);
  const packing = kebutuhanPacking(rencana);
  const kelompok = [{ nama: "Bahan masak", baris: masak, awal: 0 }, { nama: "Bahan packing", baris: packing, awal: masak.length }];

  return createPortal(<article aria-label="Cetak Rencana Produksi" className={cetak.cetak + " " + gaya.rencana}>
    <header>
      <div className={gaya.kop}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="Seblak Ngambek" />
        <p>Central Kitchen</p>
      </div>
      <h1>Rencana Produksi</h1>
    </header>
    <dl>
      <div><dt>Tanggal produksi</dt><dd>{tanggal}</dd></div>
      <div><dt>Dibuat oleh</dt><dd>{rencana.find((r) => r.dibuatOleh)?.dibuatOleh ?? "—"}</dd></div>
      <div><dt>Dicetak</dt><dd><time ref={waktuCetak} /></dd></div>
    </dl>
    <h2>Produk yang dimasak</h2>
    <table aria-label="Produk yang dimasak">
      <thead><tr><th>No</th><th>Produk / Kemasan</th><th className={cetak.kanan}>Batch / Jumlah</th>
        <th className={cetak.kanan}>Hasil / Isi</th><th>PIC</th><th>Prioritas</th></tr></thead>
      {rencana.map((r, i) => {
        const p = cariProduk(r.produk);
        const sisa = sisaRencana(r);
        return <tbody key={r.id}>
          <tr className={gaya.kelompok}><td>{i + 1}</td><th scope="row">{p.nama}{p.jenis === "Sub Produk" && " (Sub Produk)"}</th>
            <td className={cetak.kanan}>{formatNumber(r.batch)} batch</td>
            <td className={cetak.kanan}>{jumlahSatuan(p.standar * r.batch, p.satuan)}</td><td>{r.pic || "—"}</td><td>{r.prioritas}</td></tr>
          {varianRencana(r).filter((v) => v.jumlah > 0).map((v) => <tr key={v.id}><td /><td className={gaya.varian}>{v.nama}</td>
            <td className={cetak.kanan}>{jumlahSatuan(v.jumlah, v.satuan)}</td>
            <td className={cetak.kanan}>{jumlahSatuan(v.total, p.satuan)}</td><td /><td /></tr>)}
          {p.jenis === "Produk" && sisa > 0 && <tr><td /><td className={gaya.varian}><i>Sisa belum dikemas</i></td>
            <td /><td className={cetak.kanan}>{jumlahSatuan(sisa, p.satuan)}</td><td /><td /></tr>}
        </tbody>;
      })}
    </table>
    <h2>Kebutuhan bahan (total semua batch)</h2>
    <table aria-label="Kebutuhan bahan">
      <thead><tr><th>No</th><th>Bahan</th><th className={cetak.kanan}>Butuh</th><th>Satuan</th><th className={cetak.kanan}>Stok CK</th><th>Cek</th></tr></thead>
      {kelompok.map((k) => <tbody key={k.nama}>
        <tr className={gaya.kelompok}><th colSpan={6} scope="rowgroup">{k.nama}</th></tr>
        {k.baris.map((r, i) => <tr key={r.id}><td>{k.awal + i + 1}</td><td>{r.nama}</td>
          <td className={cetak.kanan}>{formatNumber(r.butuh)}</td><td>{r.satuan}</td>
          <td className={cetak.kanan}>{formatNumber(saldo[r.id])}</td>
          <td>☐{saldo[r.id] < r.butuh && " kurang " + formatNumber(r.butuh - saldo[r.id])}</td></tr>)}
        {!k.baris.length && <tr><td colSpan={6}>—</td></tr>}
      </tbody>)}
    </table>
    <footer className={gaya.tandaTangan}><p>Disiapkan</p><p>Diperiksa</p></footer>
  </article>, document.body);
}
