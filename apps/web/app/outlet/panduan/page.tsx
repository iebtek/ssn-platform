"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { BilahFilter } from "../../central-kitchen/_bersama/bilah-filter";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, formHalaman } from "../../central-kitchen/_bersama/tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksesKomunikasi, BacaSampaiAkhir, IsiDokumen, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarPanduan, teksGalat, waktu, type Panduan } from "../../_hrd/komunikasi-data";

const status = (p: Panduan) => p.dikonfirmasi ? "Sudah konfirmasi" : p.perlu_konfirmasi ? "Belum konfirmasi" : "Terkirim";

function Baca({ panduan, segarkan }: { panduan: Panduan; segarkan: () => void }) {
  const [akhir, aturAkhir] = useState(false), [sibuk, aturSibuk] = useState(false), [galat, aturGalat] = useState("");
  return <section className={formHalaman}>
    <Link className="w-fit underline" href="/outlet/panduan/">Kembali ke Panduan</Link>
    <header><h1 className={judulHalaman}>{panduan.judul}</h1>
      <p className="text-muted-foreground">{panduan.kategori} · diperbarui {waktu(panduan.diperbarui)}</p></header>
    {panduan.catatan_perubahan && <div className="rounded-lg bg-warning p-3 text-warning-foreground">
      <p className="font-semibold">Yang berubah</p><p>{panduan.catatan_perubahan}</p>
    </div>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    <div className="max-w-3xl"><BacaSampaiAkhir selesai={aturAkhir}><IsiDokumen isi={panduan.isi} /></BacaSampaiAkhir></div>
    {panduan.dikonfirmasi && <p role="status">Konfirmasi tercatat {waktu(panduan.dikonfirmasi)}.</p>}
    {(panduan.wajib || panduan.ikut_onboarding) && !panduan.dikonfirmasi &&
      <BilahAksi ringkasan={<p>{akhir ? "" : "Gulir sampai akhir untuk konfirmasi"}</p>}
        utama={<TombolAksi aksi="simpan" utama disabled={!akhir || sibuk} onClick={async () => {
          aturSibuk(true); aturGalat("");
          try {
            await komunikasi("hrd_konfirmasi_panduan", { id: panduan.id, versi_id: panduan.versi_id });
            segarkan();
          } catch (e) { aturGalat(teksGalat(e)); }
          finally { aturSibuk(false); }
        }}>Saya paham</TombolAksi>} />}
  </section>;
}

function PanduanDaftar() {
  const data = useMuatDaftar(daftarPanduan);
  const id = useSearchParams().get("id");
  const [cari, aturCari] = useState(""), [kategori, aturKategori] = useState<string[]>([]), [pilihStatus, aturStatus] = useState<string[]>([]);
  const semua = data.data ?? [];
  const panduan = semua.find((p) => p.id === id);
  if (id) {
    if (panduan) return <Baca key={panduan.versi_id} panduan={panduan} segarkan={data.segarkan} />;
    if (data.menyegarkan) return <GarisMemuat />;
    return <GalatMuat galat={data.galat ?? "Panduan tidak ditemukan."} coba={data.muat} />;
  }

  const kelompok = [...new Set(semua.map((p) => p.kategori))];
  const kata = cari.trim().toLowerCase();
  const tampil = semua.filter((p) => (!kategori.length || kategori.includes(p.kategori)) &&
    (!pilihStatus.length || pilihStatus.includes(status(p))) &&
    (p.judul + " " + p.isi.map((blok) => {
      switch (blok.jenis) {
        case "gambar": return blok.alt;
        case "daftar": return blok.butir.join(" ");
        case "tabel": return blok.baris.flat().join(" ");
        default: return blok.teks;
      }
    }).join(" ")).toLowerCase().includes(kata));

  return <section className="grid min-w-0 gap-4">
    <header><h1 className={judulHalaman}>Panduan</h1>
      <p className="text-muted-foreground">Peraturan SN dan SOP · {semua.filter((p) => p.perlu_konfirmasi && !p.dikonfirmasi).length} belum dikonfirmasi</p></header>
    <BilahFilter kolom={null} label="Pencarian dan filter Panduan"
      cari={<Input type="search" aria-label="Cari judul atau isi" value={cari} onChange={(e) => aturCari(e.target.value)} />}
      filter={<>
        <ProductFilter label="Kategori" values={kelompok} selected={kategori} onChange={aturKategori} />
        <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={pilihStatus}
          statusBaris={semua.map(status)} onChange={aturStatus} />
      </>} />
    {data.menyegarkan && <GarisMemuat />}
    {data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
    {!data.menyegarkan && !data.galat && !tampil.length && <p className="text-muted-foreground">Tidak ada panduan yang sesuai.</p>}
    {kelompok.map((k) => {
      const rows = tampil.filter((p) => p.kategori === k);
      return rows.length > 0 && <Card key={k} className="gap-0 py-0">
        <h2 className="bg-muted px-4 py-2 text-sm font-semibold">{k}</h2>
        <ul className="divide-y">{rows.map((p) => <li key={p.id}>
          <Link href={"/outlet/panduan/?id=" + p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-muted">
            <span className="grid gap-1"><span className="font-medium">{p.judul}</span>
              <span className="text-xs text-muted-foreground">Diperbarui {waktu(p.diperbarui)}</span></span>
            <StatusKonfirmasi nilai={status(p)} />
          </Link>
        </li>)}</ul>
      </Card>;
    })}
  </section>;
}

export default function PanduanPage() {
  return <AksesKomunikasi teamOutlet peran={["owner","manager","hrd","crew"]}>
    <Suspense fallback={<GarisMemuat />}><PanduanDaftar /></Suspense>
  </AksesKomunikasi>;
}
