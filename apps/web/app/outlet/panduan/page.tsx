"use client";

import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Eye } from "lucide-react";
import { buttonVariants } from "@ssn/ui/components/button";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK, judulHalaman, formHalaman } from "../../central-kitchen/_bersama/tabel";
import { DaftarHRD, JudulBarisHRD } from "../../_hrd/daftar-hrd";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksesKomunikasi, BacaSampaiAkhir, IsiDokumen, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarPanduan, teksGalat, waktu, type Panduan } from "../../_hrd/komunikasi-data";

const status = (p: Panduan) => p.dikonfirmasi ? "Sudah konfirmasi" : p.perlu_konfirmasi ? "Belum konfirmasi" : "Terkirim";

function Baca({ panduan, segarkan }: { panduan: Panduan; segarkan: () => void }) {
  const [akhir, aturAkhir] = useState(false), [sibuk, aturSibuk] = useState(false), [galat, aturGalat] = useState("");
  const router = useRouter();
  return <section className={formHalaman}>
    <KembaliInduk judul="Panduan" href="/outlet/panduan/" kembali={() => router.push("/outlet/panduan/")} />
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
  const [page, setPage] = useState(1);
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

  const rows = kelompok.flatMap((k) => tampil.filter((p) => p.kategori === k).map((p) => ({
    id: p.id,
    kelompok: { id: k, judul: k },
    sel: [
      <JudulBarisHRD key="judul" nama={p.judul} ringkas={"Diperbarui " + waktu(p.diperbarui)} />,
      <span key="status" data-hrd-status><StatusKonfirmasi nilai={status(p)} /></span>,
      <time key="waktu" data-hrd-hanya-tabel dateTime={p.diperbarui}>{waktu(p.diperbarui)}</time>,
    ],
    aksi: <Link data-hrd-aksi href={"/outlet/panduan/?id=" + p.id} aria-label={p.judul} title="Baca panduan"
      className={buttonVariants({ variant: "ghost", size: "icon" })}><Eye aria-hidden /></Link>,
  })));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header><h1 className={judulHalaman}>Panduan</h1>
      <p className="text-muted-foreground">Peraturan SN dan SOP · {semua.filter((p) => p.perlu_konfirmasi && !p.dikonfirmasi).length} belum dikonfirmasi</p></header>
    <DaftarHRD><TabelCK judul="Panduan" kolom={["Judul", "Status", "Diperbarui"]} rows={rows} aksi page={page} setPage={setPage}
      menyegarkan={data.menyegarkan} pesan={data.galat ? <GalatMuat galat={data.galat} coba={data.muat} /> : "Tidak ada panduan yang sesuai."}
      cari={<Input type="search" aria-label="Cari judul atau isi" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Kategori" values={kelompok} selected={kategori} onChange={(v) => { aturKategori(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={pilihStatus}
          statusBaris={semua.map(status)} onChange={(v) => { aturStatus(v); setPage(1); }} />
      </>} /></DaftarHRD>
  </section>;
}

export default function PanduanPage() {
  return <AksesKomunikasi teamOutlet peran={["owner","manager","hrd","crew"]}>
    <Suspense fallback={<GarisMemuat />}><PanduanDaftar /></Suspense>
  </AksesKomunikasi>;
}
