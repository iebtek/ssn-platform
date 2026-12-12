"use client";

import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { Button } from "@ssn/ui/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksesKomunikasi, BacaSampaiAkhir, IsiDokumen, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarPanduan, teksGalat, waktu, type Panduan } from "../../_hrd/komunikasi-data";

const status = (p: Panduan) => p.dikonfirmasi ? "Sudah konfirmasi" : p.perlu_konfirmasi ? "Belum konfirmasi" : "Terkirim";

function Baca({ panduan, segarkan }: { panduan: Panduan; segarkan: () => void }) {
  const [akhir, aturAkhir] = useState(false), [sibuk, aturSibuk] = useState(false), [galat, aturGalat] = useState("");
  const [tercatat, aturTercatat] = useState(false);
  const router = useRouter();
  return <section className={formHalaman}>
    <KembaliInduk judul="Panduan" href="/outlet/panduan/" kembali={() => router.push("/outlet/panduan/")} />
    <div className="mx-auto flex min-w-0 w-full max-w-[720px] flex-1 flex-col gap-4">
      <header className="space-y-2">
        <h1 className="text-2xl leading-tight font-bold sm:text-[28px]">{panduan.judul}</h1>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
          <span>{panduan.kategori} · diperbarui <time dateTime={panduan.diperbarui}>{waktu(panduan.diperbarui)}</time></span>
          <Status nilai="Terbit" varian="Tampil" />
        </div>
      </header>
      {panduan.catatan_perubahan && <div className="rounded-lg border bg-warning px-4 py-3 text-sm text-warning-foreground">
        <p className="font-semibold">Yang berubah</p><p>{panduan.catatan_perubahan}</p>
      </div>}
      {galat && <p role="alert" className="rounded-lg border bg-warning p-3 text-warning-foreground">{galat}</p>}
      <BacaSampaiAkhir selesai={aturAkhir} panduan><IsiDokumen isi={panduan.isi} panduan /></BacaSampaiAkhir>
      {panduan.dikonfirmasi || tercatat
        ? <BilahAksi ringkasan={<p role="status" className="text-sm text-success-foreground">
          Konfirmasi tercatat{panduan.dikonfirmasi && <> <time dateTime={panduan.dikonfirmasi}>{waktu(panduan.dikonfirmasi)}</time></>}
        </p>} />
        : (panduan.wajib || panduan.ikut_onboarding) &&
          <BilahAksi ringkasan={<p className="text-[13px] text-muted-foreground">
            {akhir ? "Anda sudah sampai akhir dokumen" : "Gulir sampai akhir untuk konfirmasi"}
          </p>}
            utama={<TombolAksi aksi="simpan" utama disabled={!akhir || sibuk} onClick={async () => {
              aturSibuk(true); aturGalat("");
              try {
                await komunikasi("hrd_konfirmasi_panduan", { id: panduan.id, versi_id: panduan.versi_id });
                aturTercatat(true);
                segarkan();
              } catch (e) { aturGalat(teksGalat(e)); }
              finally { aturSibuk(false); }
            }}>Saya paham</TombolAksi>} />}
    </div>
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
      <TeksSel key="judul" bukaSaatDiketuk className="font-medium max-sm:max-w-20">{p.judul}</TeksSel>,
      <StatusKonfirmasi key="status" nilai={status(p)} />,
      <time key="waktu" dateTime={p.diperbarui}>{waktu(p.diperbarui)}</time>,
    ],
    aksi: <Tooltip>
      <TooltipTrigger asChild>
        <Button asChild variant="ghost" size="icon" className="size-8">
          <Link href={"/outlet/panduan/?id=" + p.id} aria-label={p.judul}><ikonAksi.lihat aria-hidden /></Link>
        </Button>
      </TooltipTrigger>
      <TooltipContent>Lihat</TooltipContent>
    </Tooltip>,
  })));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header><h1 className={judulHalaman}>Panduan</h1>
      <p className="text-muted-foreground">Peraturan SN dan SOP · {semua.filter((p) => p.perlu_konfirmasi && !p.dikonfirmasi).length} belum dikonfirmasi</p></header>
    <TabelCK judul="Panduan" kolom={["Judul", "Status", "Diperbarui"]} rows={rows} aksi page={page} setPage={setPage}
      menyegarkan={data.menyegarkan} pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      kosong={{ judul: "Belum ada panduan", catatan: "Panduan yang tersedia untuk peranmu akan muncul di sini.",
        reset: !!(cari.trim() || kategori.length || pilihStatus.length) && (() => { aturCari(""); aturKategori([]); aturStatus([]); setPage(1); }) }}
      cari={<Input type="search" aria-label="Cari judul atau isi" placeholder="Cari judul atau isi…" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Kategori" values={kelompok} selected={kategori} onChange={(v) => { aturKategori(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={pilihStatus}
          statusBaris={semua.map(status)} onChange={(v) => { aturStatus(v); setPage(1); }} />
      </>} />
  </section>;
}

export default function PanduanPage() {
  return <AksesKomunikasi teamOutlet peran={["owner","manager","hrd","crew"]}>
    <Suspense fallback={<GarisMemuat />}><PanduanDaftar /></Suspense>
  </AksesKomunikasi>;
}
