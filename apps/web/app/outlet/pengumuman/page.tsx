"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { BilahFilter } from "../../central-kitchen/_bersama/bilah-filter";
import { Pagination } from "../../central-kitchen/_bersama/pagination";
import { Card } from "../../gaya/b/_ui/card";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksesKomunikasi, BacaSampaiAkhir, LampiranPrivat, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarPengumuman, teksGalat, waktu, type Pengumuman } from "../../_hrd/komunikasi-data";
import { pengumumanDiperbarui } from "../../_hrd/lonceng-pengumuman";
import { alamatPengumuman } from "../../_hrd/pengingat";

const status = (p: Pengumuman) => !p.wajib ? "Terkirim" : p.dikonfirmasi ? "Sudah konfirmasi" : "Belum konfirmasi";
const namaPeran = { owner: "Management", manager: "Manager", hrd: "HRD" };

function Baca({ pesan, segarkan }: { pesan: Pengumuman; segarkan: () => void }) {
  const [akhir, aturAkhir] = useState(false), [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState(""), [waktuKonfirmasi, aturWaktu] = useState<string>();
  const tunggu = pesan.wajib && !pesan.dikonfirmasi && !waktuKonfirmasi;
  useEffect(() => {
    if (pesan.dibaca) return;
    void komunikasi("hrd_baca_broadcast", { id: pesan.id })
      .then(() => window.dispatchEvent(new Event(pengumumanDiperbarui))).catch((e) => aturGalat(teksGalat(e)));
  }, [pesan.id, pesan.dibaca]);
  return <section className={formHalaman}>
    <Link href={"/outlet/pengumuman/" + (waktuKonfirmasi ? "?dikonfirmasi=" + pesan.id : "")} className="w-fit underline">Kembali ke Pengumuman</Link>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className={judulHalaman}>{pesan.judul}</h1>
        <p className="text-muted-foreground">{namaPeran[pesan.pengirim_peran]} · {waktu(pesan.dikirim)}</p></div>
      <StatusKonfirmasi nilai={status(pesan)} />
    </header>
    {pesan.batas && <p className="text-sm text-muted-foreground">Wajib · batas {pesan.batas}</p>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    {waktuKonfirmasi && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">Terima kasih, konfirmasi tercatat {waktu(waktuKonfirmasi)}.</p>}
    <div className="max-w-3xl">
      <BacaSampaiAkhir selesai={aturAkhir}>
        <p className="whitespace-pre-wrap wrap-break-word">{pesan.isi}</p>
        {pesan.lampiran && <LampiranPrivat bucket="hrd-broadcast" berkas={pesan.lampiran}
          nama={pesan.lampiran_nama ?? "Buka lampiran"} gambar={pesan.lampiran_mime?.startsWith("image/")} />}
      </BacaSampaiAkhir>
    </div>
    {tunggu && <BilahAksi ringkasan={<p>{akhir ? "" : "Gulir sampai akhir untuk konfirmasi"}</p>}
      utama={<TombolAksi aksi="simpan" utama disabled={!akhir || sibuk} onClick={async () => {
        aturSibuk(true); aturGalat("");
        try {
          await komunikasi("hrd_baca_broadcast", { id: pesan.id, konfirmasi: true });
          const [terbaru] = await komunikasi<Pengumuman[]>("hrd_pengumuman", { id: pesan.id });
          aturWaktu(terbaru?.dikonfirmasi ?? undefined);
          window.dispatchEvent(new Event(pengumumanDiperbarui));
          segarkan();
        } catch (e) { aturGalat(teksGalat(e)); }
        finally { aturSibuk(false); }
      }}>Saya sudah membaca</TombolAksi>} />}
  </section>;
}

function KotakMasuk() {
  const data = useMuatDaftar(daftarPengumuman);
  const parameter = useSearchParams();
  const id = parameter.get("id");
  const [ukuran, aturUkuran] = useState(25);
  const [page, setPage] = useState(1), [cari, aturCari] = useState(""), [filter, aturFilter] = useState<string[]>([]);
  const [periode, aturPeriode] = useState<[string,string]>(["",""]);
  const semua = data.data ?? [];
  const pesan = semua.find((item) => item.id === id);
  if (id) {
    if (pesan) return <Baca key={id} pesan={pesan} segarkan={data.segarkan} />;
    if (data.menyegarkan) return <GarisMemuat />;
    return <GalatMuat galat={data.galat ?? "Pengumuman tidak ditemukan."} coba={data.muat} />;
  }
  const tandaTerima = semua.find((p) => p.id === parameter.get("dikonfirmasi") && p.dikonfirmasi);
  const tampil = semua.filter((p) => {
    const tgl = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(p.dikirim));
    return p.judul.toLowerCase().includes(cari.trim().toLowerCase()) &&
      (!filter.length || filter.includes(status(p))) &&
      (!periode[0] || tgl >= periode[0]) && (!periode[1] || tgl <= periode[1]);
  });
  const jumlah = Math.max(1, Math.ceil(tampil.length / ukuran));
  const halaman = Math.min(page, jumlah);
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header><h1 className={judulHalaman}>Pengumuman</h1>
      <p className="text-muted-foreground">{semua.filter((p) => !p.dibaca).length} belum dibaca</p></header>
    {tandaTerima?.dikonfirmasi && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">
      Terima kasih, konfirmasi {tandaTerima.judul} tercatat {waktu(tandaTerima.dikonfirmasi)}.
    </p>}
    <BilahFilter label="Pencarian dan filter Pengumuman" kolom={null}
      cari={<Input type="search" aria-label="Cari pengumuman" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      filter={<>
        <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={filter}
          statusBaris={semua.map(status)} onChange={(v) => { aturFilter(v); setPage(1); }} />
        <RentangTanggal nilai={periode} ubah={(mulai,sampai) => { aturPeriode([mulai,sampai]); setPage(1); }} />
      </>} />
    <Card className="relative min-h-0 flex-1 gap-0 overflow-hidden py-0">
      {data.menyegarkan && <GarisMemuat />}
      {data.galat ? <GalatMuat galat={data.galat} coba={data.muat} />
        : !tampil.length && !data.menyegarkan ? <p role="status" className="p-4">Belum ada pengumuman yang sesuai.</p>
        : <ul className="min-h-0 flex-1 divide-y overflow-y-auto" aria-label="Kotak masuk pengumuman" tabIndex={0}>
          {tampil.slice((halaman - 1) * ukuran, halaman * ukuran).map((p) => <li key={p.id}>
            <Link href={alamatPengumuman(p.id)}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 p-4 hover:bg-muted sm:grid-cols-[auto_minmax(0,1fr)_auto]">
              <span className={"mt-1.5 size-2 rounded-full " + (p.dibaca ? "bg-transparent" : "bg-destructive")}
                role={p.dibaca ? undefined : "img"} aria-label={p.dibaca ? undefined : "Belum dibaca"} />
              <span className="grid min-w-0 gap-1">
                <span className={p.dibaca ? "font-medium" : "font-semibold"}>{p.judul}</span>
                <span className="text-sm text-muted-foreground">{namaPeran[p.pengirim_peran]}{p.batas && " · Wajib, batas " + p.batas}</span>
              </span>
              <span className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-3">
                <time dateTime={p.dikirim} className="text-sm text-muted-foreground">{waktu(p.dikirim)}</time>
                <StatusKonfirmasi nilai={status(p)} />
              </span>
            </Link>
          </li>)}
        </ul>}
      <Pagination className="mt-auto border-t p-2" halaman={halaman} jumlah={jumlah} ukuran={ukuran}
        setHalaman={setPage} setUkuran={aturUkuran} />
    </Card>
  </section>;
}

export default function PengumumanPage() {
  return <AksesKomunikasi teamOutlet peran={["owner","manager","hrd","crew"]}>
    <Suspense fallback={<GarisMemuat />}><KotakMasuk /></Suspense>
  </AksesKomunikasi>;
}
