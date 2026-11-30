"use client";

import { bolehUbahHargaJual, marginPenjualan } from "@ssn/domain";
import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import { Angka } from "../bahan-baku/angka";
import { ProductFilter } from "../_bersama/filter";
import { formatRupiah } from "../_bersama/isian";
import { GalatMuat } from "../_bersama/muat";
import { PesanInduk } from "../_bersama/induk";
import { judulHalaman, ringkasanKelas, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { angka, jenisBarang, kategoriBarang, katalogJual, kelompokJual, type IdBarang } from "../penjualan-ke-outlet/contoh";
import { hargaJual, simpanHarga, useBahanOutlet, usePenjualanContoh } from "../penjualan-ke-outlet/sesi";

const judul = "Harga Produk";
const persentase = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function HargaProduk() {
  const akses = useAkses();
  const bolehUbah = akses.status === "aktif" && bolehUbahHargaJual(akses.peran);
  const { harga } = usePenjualanContoh();
  const bahan = useBahanOutlet();
  const katalog = [...katalogJual, ...bahan.data];
  const kategoriTersedia = kategoriBarang(katalog);
  const [baru, setBaru] = useState<Partial<Record<IdBarang, string>>>({});
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState<string[]>([]);
  const [kategori, setKategori] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pesan, setPesan] = useState("");
  const perubahan = bolehUbah ? katalog.filter(({ id }) => {
    const lama = hargaJual(id, harga);
    return baru[id] !== undefined && baru[id] !== (lama === null ? "" : String(lama));
  }) : [];
  const salah = perubahan.some(({ id }) => baru[id] !== "" && angka(baru[id]!) === undefined);

  function simpan() {
    if (!bolehUbah || salah || !perubahan.length) return;
    simpanHarga(Object.fromEntries(perubahan.map(({ id }) => [id, angka(baru[id]!) ?? null])));
    setBaru({});
    setPesan("Harga jual tersimpan.");
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-4 max-md:[&_[data-slot=table-container]]:max-h-[47dvh]">
      <header>
        <p className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">Prototipe · harga belum tersimpan di database</p>
        <h1 className={judulHalaman}>{judul}</h1>
        <p className="hidden text-muted-foreground md:block">Harga jual untuk semua pembeli. Menjadi harga awal di Penjualan dan masih bisa diubah per baris.</p>
      </header>
      {bahan.galat && <GalatMuat galat="Bahan Baku untuk Outlet belum bisa dimuat." coba={bahan.segarkan} ulangGalatBiasa />}
      {bolehUbah && pesan && <PesanInduk>{pesan}</PesanInduk>}
      <TabelCK judul={judul} kolom={["Barang", "Satuan", "Modal", "Harga Jual", "Margin"]}
        kolomAngka={["Modal", "Harga Jual", "Margin"]} sembunyiHP={["Satuan", "Modal"]}
        page={page} setPage={setPage}
        cari={<Input aria-label="Cari barang" type="search" placeholder="Cari barang…" value={cari}
          onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <ProductFilter label="Jenis" values={jenisBarang} selected={jenis} onChange={(v) => { setJenis(v); setPage(1); }} />
          <ProductFilter label="Kategori" values={kategoriTersedia} selected={kategori} onChange={(v) => { setKategori(v); setPage(1); }} />
        </>}
        rows={kelompokJual(cari, jenis, kategori, bahan.data).flatMap((g) => g.barang.map((b) => {
          const lama = hargaJual(b.id, harga);
          const nilai = (bolehUbah ? baru[b.id] : undefined) ?? (lama === null ? "" : String(lama));
          const nominal = angka(nilai);
          const hitung = nominal === undefined || b.modal === null ? undefined : marginPenjualan(nominal, b.modal);
          const margin = hitung && Number(hitung.nominal);
          const berubah = perubahan.some(({ id }) => id === b.id);
          const diBawah = margin !== undefined && margin < 0;
          const persen = hitung?.persen != null ? persentase.format(Number(hitung.persen)) + "%" : "—";
          const nama = b.jenis === "Produk" ? b.varian : b.nama;
          const jumlah = g.jumlah + (g.kategori ? " varian" : " barang");
          return { id: b.id, berubah, kelompok: {
            id: g.id,
            judul: g.kategori ? <><span className="hidden md:inline">[Contoh] </span>{g.id}</> : g.id,
            keterangan: <>{g.kategori ? <span className="hidden md:inline">Produk · {g.kategori} · </span> :
              <span className="hidden md:inline">dijual apa adanya · </span>}{jumlah}</>,
          }, sel: [
            <div key="barang" className="min-w-0 leading-tight">
              <span className="flex max-w-32 items-center gap-1 max-md:text-[13px] md:max-w-none" title={nama}>
                <span className="hidden truncate md:block">{nama}</span><span className="truncate md:hidden">{nama.replace("[Contoh] ", "")}</span>
                {berubah && <span className="size-1.5 shrink-0 rounded-full bg-warning-foreground" aria-label="Harga berubah" />}
              </span>
              {b.jenis === "Bahan Baku" && <span className="hidden text-xs text-muted-foreground md:block">{b.kategori}</span>}
              <span className="block text-xs text-muted-foreground md:hidden">Modal {b.modal === null ? "—" : formatRupiah(b.modal)}</span>
            </div>,
            b.satuan, b.modal === null ? "—" : formatRupiah(b.modal),
            bolehUbah ? <div key="harga" className={"ml-auto w-24 md:w-32 [&_input]:text-right [&_input]:placeholder:text-[0.65rem] md:[&_input]:placeholder:text-xs " + (diBawah ? "[&_input]:border-destructive" : "")}>
              <label htmlFor={"harga-jual-" + b.id} className="sr-only">Harga Jual {b.nama}</label>
              <Angka id={"harga-jual-" + b.id} value={nilai} desimal={3}
                placeholder="Belum ada harga" ubah={(v) => { setPesan(""); setBaru((asal) => ({ ...asal, [b.id]: v })); }} />
            </div> : lama === null ? "—" : formatRupiah(lama),
            <div key="margin" className={diBawah ? "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]" : ""}>
              <span className="md:hidden">{persen}</span>
              <span className="hidden md:inline">{margin === undefined ? "—" : formatRupiah(margin)}</span>
              {margin !== undefined && <span className={"hidden text-xs md:block " + (diBawah ? "" : "text-muted-foreground")}>
                {diBawah ? "di bawah modal" : persen}
              </span>}
            </div>,
          ] };
        }))} />
      {perubahan.length > 0 && <section className={ringkasanKelas} aria-label="Harga berubah">
        <p className="flex items-center justify-between gap-6 text-sm md:justify-start">Harga berubah <strong>{perubahan.length} barang</strong></p>
        <div className="grid grid-cols-2 gap-2 md:flex">
          <Button variant="outline" onClick={() => setBaru({})}>Batal</Button>
          <Button className={tombolUtamaHP} onClick={simpan} disabled={salah}>
            <span className="md:hidden">Simpan</span><span className="hidden md:inline">Simpan perubahan</span>
          </Button>
        </div>
      </section>}
    </section>
  );
}
