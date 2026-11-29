"use client";

import { useState } from "react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "../../gaya/b/_ui/input";
import { Angka } from "../bahan-baku/angka";
import { ProductFilter } from "../_bersama/filter";
import { formatRupiah } from "../_bersama/isian";
import { PesanInduk } from "../_bersama/induk";
import { judulHalaman, ringkasanKelas, TabelCK, tombolUtamaHP } from "../_bersama/tabel";
import { angka, katalogJual, type IdBarang } from "../penjualan-ke-outlet/contoh";
import { hargaJual, simpanHarga, usePenjualanContoh } from "../penjualan-ke-outlet/sesi";

const judul = "Harga Produk";
const jenisBarang = ["Produk", "Bahan Baku"];
const kategoriBarang = [...new Set(katalogJual.map((b) => b.kategori))];
const persentase = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function HargaProduk() {
  const { harga } = usePenjualanContoh();
  const [baru, setBaru] = useState<Partial<Record<IdBarang, string>>>({});
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState<string[]>([]);
  const [kategori, setKategori] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pesan, setPesan] = useState("");
  const perubahan = katalogJual.filter(({ id }) => {
    const lama = hargaJual(id, harga);
    return baru[id] !== undefined && baru[id] !== (lama === null ? "" : String(lama));
  });
  const salah = perubahan.some(({ id }) => baru[id] !== "" && angka(baru[id]!) === undefined);

  function simpan() {
    if (salah || !perubahan.length) return;
    simpanHarga(Object.fromEntries(perubahan.map(({ id }) => [id, angka(baru[id]!) ?? null])));
    setBaru({});
    setPesan("Harga jual tersimpan.");
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col gap-4">
      <header>
        <h1 className={judulHalaman}>{judul}</h1>
        <p className="hidden text-muted-foreground md:block">Harga jual untuk semua pembeli. Menjadi harga awal di Penjualan dan masih bisa diubah per baris.</p>
      </header>
      {pesan && <PesanInduk>{pesan}</PesanInduk>}
      <TabelCK judul={judul} kolom={["Barang", "Kategori", "Satuan", "Modal", "Harga Jual", "Margin"]}
        kolomAngka={["Modal", "Harga Jual", "Margin"]} sembunyiHP={["Kategori", "Satuan", "Modal", "Margin"]}
        ringkas page={page} setPage={setPage}
        cari={<Input aria-label="Cari barang" type="search" placeholder="Cari barang…" value={cari}
          onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <ProductFilter label="Jenis" values={jenisBarang} selected={jenis} onChange={(v) => { setJenis(v); setPage(1); }} />
          <ProductFilter label="Kategori" values={kategoriBarang} selected={kategori} onChange={(v) => { setKategori(v); setPage(1); }} />
        </>}
        rows={katalogJual.filter((b) => b.nama.toLowerCase().includes(cari.trim().toLowerCase()) &&
          (!jenis.length || jenis.includes(b.jenis)) && (!kategori.length || kategori.includes(b.kategori))).map((b) => {
          const lama = hargaJual(b.id, harga);
          const nilai = baru[b.id] ?? (lama === null ? "" : String(lama));
          const nominal = angka(nilai);
          const margin = nominal === undefined ? undefined : nominal - b.modal;
          const berubah = perubahan.includes(b);
          const diBawah = margin !== undefined && margin < 0;
          const persen = nominal && margin !== undefined ? persentase.format(100 * margin / nominal) + "%" : "—";
          return { id: b.id, berubah, sel: [
            <div key="barang" className="min-w-0 leading-tight">
              <span className="flex max-w-40 items-center gap-1 md:max-w-none" title={b.nama}>
                <span className="hidden truncate md:block">{b.nama}</span><span className="truncate md:hidden">{b.nama.replace("[Contoh] ", "")}</span>
                {berubah && <span className="size-1.5 shrink-0 rounded-full bg-warning-foreground" aria-label="Harga berubah" />}
              </span>
              <span className="hidden text-xs text-muted-foreground md:block">{b.jenis}</span>
              <span className="block text-xs text-muted-foreground md:hidden">Modal {formatRupiah(b.modal)}</span>
            </div>,
            b.kategori, b.satuan, formatRupiah(b.modal),
            <div key="harga" className={"ml-auto w-28 md:w-32 [&_input]:text-right [&_input]:placeholder:text-xs " + (diBawah ? "[&_input]:border-destructive" : "")}>
              <label htmlFor={"harga-jual-" + b.id} className="sr-only">Harga Jual {b.nama}</label>
              <Angka id={"harga-jual-" + b.id} value={nilai} desimal={3}
                placeholder="Belum ada harga" ubah={(v) => { setPesan(""); setBaru((asal) => ({ ...asal, [b.id]: v })); }} />
            </div>,
            <div key="margin" className={diBawah ? "text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]" : ""}>
              {margin === undefined ? "—" : formatRupiah(margin)}
              {margin !== undefined && <span className={"block text-xs " + (diBawah ? "" : "text-muted-foreground")}>
                {diBawah ? "di bawah modal" : persen}
              </span>}
            </div>,
          ] };
        })} />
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
