"use client";
import { useCallback, useState } from "react";
import { labelOutlet } from "@ssn/domain";
import { Button } from "@ssn/ui/components/button";
import { formatNumber, formatRupiah, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { SelBarang } from "../../central-kitchen/_bersama/sel-barang";
import { TabelCK, Status, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { Kartu } from "./kartu";
import { CetakFaktur } from "./cetak";
import { LencanaPemeriksaan } from "./lencana";
import { daftarFaktur, labelCek, rpcFaktur, tindakan, statusFaktur, type AksiFaktur } from "./data";

const label: Record<AksiFaktur, string> = { lihat: "Lihat detail", ubah: "Ubah", final: "Simpan Final", hapus: "Hapus", void: "Void", cetak: "Cetak", cek: "Cek harga" };
const ikon: Record<AksiFaktur, typeof ikonAksi[keyof typeof ikonAksi]> = { lihat: ikonAksi.lihat, ubah: ikonAksi.ubah, final: ikonAksi.simpan, hapus: ikonAksi.hapus, void: ikonAksi.void, cetak: ikonAksi.cetak, cek: ikonAksi.lihat };
const pemeriksaan = ["Perlu cek harga", "Harga sudah dicek", "Menunggu baca"];
const muatOpsi = () => rpcFaktur("outlet_opsi_faktur", {});

export function Daftar({ outlet, bolehUbah, periksa, buka, pesan }: {
  outlet: string; bolehUbah: boolean; periksa: boolean; buka: (id: string, aksi: AksiFaktur, po?: string) => void; pesan: string;
}) {
  const [cari, setCari] = useState("");
  const [[awal, akhir], setPeriode] = useState<[string, string]>(["", ""]);
  const [pemasok, setPemasok] = useState<string[]>([]);
  const [status, setStatus] = useState<string[]>([]);
  const [cek, setCek] = useState<string[]>([]);
  const [tanpa, setTanpa] = useState(false);
  const [halaman, setHalaman] = useState(1);
  const [cetak, setCetak] = useState("");
  const opsi = useMuatDaftar(muatOpsi);
  const ambil = useCallback(() => daftarFaktur({ outlet_id: outlet, cari, awal: awal || undefined, akhir: akhir || undefined,
    supplier: pemasok, status, cek, tanpa_nota: tanpa }), [outlet, cari, awal, akhir, pemasok, status, cek, tanpa]);
  const hasil = useMuatDaftar(ambil);
  const data = hasil.data?.daftar ?? [];
  const semua = outlet === "semua";
  const galat = hasil.galat || opsi.galat;
  const supplier = [{ id: "CK", nama: "Central Kitchen" }, ...(opsi.data?.supplier ?? [])];
  const disaring = !!(cari || awal || akhir || pemasok.length || status.length || cek.length || tanpa);
  const maks = data.reduce((n, d) => Math.max(n, tindakan(d, bolehUbah, periksa).length), 1);
  function reset() {
    setCari(""); setPeriode(["", ""]); setPemasok([]); setStatus([]); setCek([]); setTanpa(false); setHalaman(1);
  }
  const buat = bolehUbah && <TombolAksi aksi="tambah" utama disabled={!hasil.data || !!galat} onClick={() => buka("", "ubah")}>Buat dokumen</TombolAksi>;
  return <section className="flex min-h-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div><h1 className={judulHalaman}>Faktur Pembelian</h1>
        <p className="text-muted-foreground">Penerimaan barang dari supplier</p></div>
      {buat}
    </header>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {bolehUbah && !galat && <Kartu outlet={outlet} periksa={periksa} cek={hasil.data?.perlu_cek ?? []} memuat={!hasil.data} buka={buka} />}
    <TabelCK judul="Faktur Pembelian"
      kolom={["Nomor", "Tanggal", ...(semua ? ["Outlet"] : []), "Supplier", "Barang", "Total barang", "Total", "Pemeriksaan", "Status"]}
      kolomAngka={["Total barang", "Total"]} aksi page={halaman} setPage={setHalaman}
      memuat={!hasil.data && !galat} menyegarkan={!!hasil.data && hasil.menyegarkan}
      pesan={galat ? <GalatMuat galat={galat} coba={() => { hasil.muat(); opsi.muat(); }} ulangGalatBiasa /> : undefined}
      cari={<Input type="search" aria-label="Cari dokumen" placeholder="Cari nomor, supplier, atau barang…" value={cari}
        onChange={(e) => { setCari(e.target.value); setHalaman(1); }} />}
      toolbar={<>
        <RentangTanggal semuaTanggal nilai={[awal, akhir]} ubah={(a, b) => { setPeriode([a, b]); setHalaman(1); }} />
        <ProductFilter label="Supplier" values={supplier.map((s) => s.nama)}
          selected={supplier.filter((s) => pemasok.includes(s.id)).map((s) => s.nama)}
          onChange={(v) => { setPemasok(supplier.filter((s) => v.includes(s.nama)).map((s) => s.id)); setHalaman(1); }} />
        <ProductFilter label="Status" values={[...statusFaktur]}
          statusBaris={statusFaktur.flatMap((s) => Array<string>(hasil.data?.status[s] ?? 0).fill(s))}
          selected={status} onChange={(v) => { setStatus(v); setHalaman(1); }} />
        <ProductFilter label="Pemeriksaan" values={pemeriksaan.map((v) => labelCek(v)!)} selected={cek.map((v) => labelCek(v)!)}
          onChange={(v) => { setCek(pemeriksaan.filter((p) => v.includes(labelCek(p)!))); setHalaman(1); }} />
        <Button type="button" className="h-9" variant={tanpa ? "secondary" : "outline"} aria-pressed={tanpa}
          onClick={() => { setTanpa(!tanpa); setHalaman(1); }}>Tanpa nota</Button>
        {disaring && <Button type="button" className="h-9" variant="ghost" onClick={reset}>Reset</Button>}
      </>}
      kosong={{ judul: "Belum ada Faktur Pembelian", catatan: "Dokumen penerimaan barang akan tampil di sini.", aksi: buat, reset: disaring && reset }}
      rows={(galat ? [] : data).map((d) => ({
        id: d.id,
        sel: [<TeksSel key="n" bukaSaatDiketuk>{d.nomor}</TeksSel>, formatTanggal(d.tanggal),
          ...(semua ? [<TeksSel key="o" bukaSaatDiketuk>{labelOutlet(d.outlet_id, d.outlet_nama)}</TeksSel>] : []),
          <TeksSel key="s" bukaSaatDiketuk>{d.supplier_nama}</TeksSel>, <SelBarang key="b" barang={d.barang} cari={cari} />,
          formatNumber(d.barang.length), formatRupiah(d.total), <LencanaPemeriksaan key="p" d={d} />, <Status key="st" nilai={d.status} />],
        aksi: <AksiBaris nama={d.nomor} jumlahMaks={maks} tindakan={tindakan(d, bolehUbah, periksa).map((a) => ({
          nama: label[a], ikon: ikon[a], jalankan: () => a === "cetak" ? setCetak(d.id) : buka(d.id, a) }))} />,
      }))} />
    {cetak && <CetakFaktur id={cetak} tutup={() => setCetak("")} />}
  </section>;
}
