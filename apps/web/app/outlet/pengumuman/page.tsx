"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK, formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { AksesKomunikasi, BacaSampaiAkhir, LampiranPrivat, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarPengumuman, teksGalat, waktu, type Pengumuman } from "../../_hrd/komunikasi-data";
import { alamatPengumuman } from "../../_hrd/pengingat";

const status = (p: Pengumuman) => !p.wajib ? "Terkirim" : p.dikonfirmasi ? "Sudah konfirmasi" : "Belum konfirmasi";
const namaPeran = { owner: "Management", manager: "Manager", hrd: "HRD" };

function Baca({ pesan, segarkan }: { pesan: Pengumuman; segarkan: () => void }) {
  const [akhir, aturAkhir] = useState(false), [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState(""), [waktuKonfirmasi, aturWaktu] = useState<string>();
  const tunggu = pesan.wajib && !pesan.dikonfirmasi && !waktuKonfirmasi;
  useEffect(() => {
    if (pesan.dibaca) return;
    void komunikasi("hrd_baca_broadcast", { id: pesan.id }).catch((e) => aturGalat(teksGalat(e)));
  }, [pesan.id, pesan.dibaca]);
  return <section className={formHalaman}>
    <Link href="/outlet/pengumuman/" className="w-fit underline">Kembali ke Pengumuman</Link>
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
          segarkan();
        } catch (e) { aturGalat(teksGalat(e)); }
        finally { aturSibuk(false); }
      }}>Saya sudah membaca</TombolAksi>} />}
  </section>;
}

function KotakMasuk() {
  const data = useMuatDaftar(daftarPengumuman);
  const id = useSearchParams().get("id");
  const [page, setPage] = useState(1), [cari, aturCari] = useState(""), [filter, aturFilter] = useState<string[]>([]);
  const [periode, aturPeriode] = useState<[string,string]>(["",""]);
  const semua = data.data ?? [];
  const pesan = semua.find((item) => item.id === id);
  if (id) {
    if (pesan) return <Baca key={id} pesan={pesan} segarkan={data.segarkan} />;
    if (data.menyegarkan) return <GarisMemuat />;
    return <GalatMuat galat={data.galat ?? "Pengumuman tidak ditemukan."} coba={data.muat} />;
  }
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header><h1 className={judulHalaman}>Pengumuman</h1>
      <p className="text-muted-foreground">{semua.filter((p) => !p.dibaca).length} belum dibaca</p></header>
    <TabelCK judul="Pengumuman" page={page} setPage={setPage} kolom={["Judul","Dikirim","Status"]}
      memuat={!data.data && data.menyegarkan} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      cari={<Input type="search" aria-label="Cari pengumuman" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={filter}
          statusBaris={semua.map(status)} onChange={(v) => { aturFilter(v); setPage(1); }} />
        <RentangTanggal nilai={periode} ubah={(mulai,sampai) => { aturPeriode([mulai,sampai]); setPage(1); }} />
      </>}
      rows={semua.flatMap((p) => {
        const tgl = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(p.dikirim));
        if (!p.judul.toLowerCase().includes(cari.trim().toLowerCase()) || (filter.length && !filter.includes(status(p))) ||
          (periode[0] && tgl < periode[0]) || (periode[1] && tgl > periode[1])) return [];
        return [{ id: p.id, sel: [
          <Link key="judul" href={alamatPengumuman(p.id)} className="flex items-center gap-2 font-medium">
            {!p.dibaca && <span aria-label="Belum dibaca" role="img" className="size-2 shrink-0 rounded-full bg-destructive" />}{p.judul}</Link>,
          waktu(p.dikirim), <StatusKonfirmasi key="status" nilai={status(p)} />,
        ] }];
      })} />
  </section>;
}

export default function PengumumanPage() {
  return <AksesKomunikasi peran={["owner","manager","hrd","crew"]}>
    <Suspense fallback={<GarisMemuat />}><KotakMasuk /></Suspense>
  </AksesKomunikasi>;
}
