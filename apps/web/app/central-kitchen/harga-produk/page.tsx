"use client";

import { BilahAksi } from "../_bersama/bilah-aksi";

import { AngkaBilah } from "../_bersama/angka-bilah";
import { bolehUbahHargaJual, marginPenjualan } from "@ssn/domain";
import { useState } from "react";
import { TombolAksi } from "../_bersama/tombol-aksi";
import { Input } from "../../gaya/b/_ui/input";
import { useAkses } from "../../masuk/sesi";
import { Angka } from "../bahan-baku/angka";
import { ProductFilter } from "../_bersama/filter";
import { formatRupiah } from "../_bersama/isian";
import { GalatMuat } from "../_bersama/muat";
import { PesanInduk } from "../_bersama/induk";
import { formHalaman, judulHalaman, TabelCK } from "../_bersama/tabel";
import { angka, jenisBarang, kategoriBarang, kelompokJual, type IdBarang } from "../penjualan-ke-outlet/nota";
import { useKatalogPenjualan } from "../penjualan-ke-outlet/sesi";
import { jenisItem, mutasiPenjualan } from "../penjualan-ke-outlet/data";

const judul = "Harga Produk";
const persentase = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function HargaProduk() {
  const akses = useAkses();
  const bolehUbah = akses.status === "aktif" && bolehUbahHargaJual(akses.peran);
  const sumber = useKatalogPenjualan();
  const katalog = sumber.data;
  const kategoriTersedia = kategoriBarang(katalog);
  const [baru, setBaru] = useState<Partial<Record<IdBarang, string>>>({});
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState<string[]>([]);
  const [kategori, setKategori] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pesan, setPesan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const perubahan = bolehUbah ? katalog.filter(({ id, harga: lama }) => {
    return baru[id] !== undefined && baru[id] !== (lama === null ? "" : String(lama));
  }) : [];
  const salah = perubahan.some(({ id }) => baru[id] !== "" && angka(baru[id]!) === undefined);

  async function simpan() {
    if (!bolehUbah || sibuk || salah || !perubahan.length) return;
    setSibuk(true);
    setGalat("");
    try {
      await mutasiPenjualan("ck_ubah_harga_jual", { baris: perubahan.map((b) => ({
        jenis_item: jenisItem(b), item_id: b.id, harga: angka(baru[b.id]!) ?? null,
      })) });
      sumber.segarkan();
      setBaru({});
      setPesan("Harga jual tersimpan.");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Harga jual belum bisa disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <section className={(perubahan.length ? formHalaman : "flex flex-1 flex-col gap-4") + " min-h-0 min-w-0 max-md:[&_[data-slot=table-container]]:max-h-[47dvh]"}>
      <header>
        <h1 className={judulHalaman}>{judul}</h1>
        <p className="hidden text-muted-foreground md:block">Harga jual untuk semua pembeli. Menjadi harga awal di Penjualan dan masih bisa diubah per baris.</p>
      </header>
      {sumber.galat && <GalatMuat galat="Harga Produk belum bisa dimuat." coba={sumber.segarkan} ulangGalatBiasa />}
      {galat && <PesanInduk gagal>{galat}</PesanInduk>}
      {bolehUbah && pesan && <PesanInduk>{pesan}</PesanInduk>}
      <TabelCK judul={judul} memuat={sumber.menyegarkan && !katalog.length} kolom={["Barang", "Satuan", "Modal", "Harga Jual", "Margin"]}
        kosong={{ judul: "Belum ada barang dijual", catatan: "Barang yang bisa dijual akan muncul di sini.",
          reset: !!(cari.trim() || jenis.length || kategori.length) && (() => {
            setCari(""); setJenis([]); setKategori([]); setPage(1);
          }) }}
        kolomAngka={["Modal", "Harga Jual", "Margin"]} sembunyiHP={["Satuan", "Modal"]}
        page={page} setPage={setPage}
        cari={<Input aria-label="Cari barang" type="search" placeholder="Cari barang…" value={cari}
          onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
        toolbar={<>
          <ProductFilter label="Jenis" values={jenisBarang} selected={jenis} onChange={(v) => { setJenis(v); setPage(1); }} />
          <ProductFilter label="Kategori" values={kategoriTersedia} selected={kategori} onChange={(v) => { setKategori(v); setPage(1); }} />
        </>}
        rows={kelompokJual(cari, jenis, kategori, katalog).flatMap((g) => g.barang.map((b) => {
          const lama = b.harga;
          const nilai = (bolehUbah ? baru[b.id] : undefined) ?? (lama === null ? "" : String(lama));
          const nominal = angka(nilai);
          const hitung = nominal === undefined || b.modal === null ? undefined : marginPenjualan(nominal, b.modal);
          const margin = hitung && Number(hitung.nominal);
          const berubah = perubahan.some(({ id }) => id === b.id);
          const diBawah = margin !== undefined && margin < 0;
          const persen = hitung?.persen != null ? persentase.format(Number(hitung.persen)) + "%" : "—";
          const nama = b.jenis === "Produk" ? b.varian : b.nama;
          const jumlah = g.jumlah + (g.produk ? " varian" : " barang");
          return { id: b.id, berubah, kelompok: {
            id: g.id,
            judul: g.nama,
            keterangan: <>{g.produk ? <span className="hidden md:inline">Produk · {g.kategori} · </span> :
              <span className="hidden md:inline">dijual apa adanya · </span>}{jumlah}</>,
          }, sel: [
            <div key="barang" className="min-w-0 leading-tight">
              <span className="flex max-w-32 items-center gap-1 max-md:text-[13px] md:max-w-none" title={nama}>
                <span className="hidden truncate md:block">{nama}</span><span className="truncate md:hidden">{nama}</span>
                {berubah && <span className="size-1.5 shrink-0 rounded-full bg-warning-foreground" aria-label="Harga berubah" />}
              </span>
              {b.jenis === "Bahan Baku" && <span className="hidden text-xs text-muted-foreground md:block">{b.kategori}</span>}
              <span className="block text-xs text-muted-foreground md:hidden">Modal {b.modal === null ? "—" : formatRupiah(b.modal, b.jenis === "Bahan Baku")}</span>
            </div>,
            b.satuan, b.modal === null ? "—" : formatRupiah(b.modal, b.jenis === "Bahan Baku"),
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
      {perubahan.length > 0 && <BilahAksi label="Harga berubah" ringkasan={<AngkaBilah label="Harga berubah" nilai={perubahan.length + " barang"} />}
          sekunder={[{ aksi: "batal", label: "Batal", jalankan: () => setBaru({}) }]}
          utama={<TombolAksi aksi="simpan" utama onClick={simpan} disabled={sibuk || salah}>
            <span className="md:hidden">Simpan</span><span className="hidden md:inline">Simpan perubahan</span>
          </TombolAksi>} />}
    </section>
  );
}
