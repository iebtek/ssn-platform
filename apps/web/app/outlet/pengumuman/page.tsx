"use client";

import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { RentangTanggal } from "../../central-kitchen/_bersama/rentang-tanggal";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TabelCK, formHalaman, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { Button } from "@ssn/ui/components/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { useAkses } from "../../masuk/sesi";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BacaSampaiAkhir, LampiranPrivat, StatusKonfirmasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarPengumuman, teksGalat, waktu, type Pengumuman } from "../../_hrd/komunikasi-data";
import { pengumumanDiperbarui } from "../../_hrd/lonceng-pengumuman";
import { alamatPengumuman } from "../../_hrd/pengingat";

const status = (p: Pengumuman) => !p.wajib ? "Terkirim" : p.dikonfirmasi ? "Sudah konfirmasi" : "Belum konfirmasi";
const namaPeran = { owner: "Management", manager: "Manager", hrd: "HRD" };

function Baca({ pesan, segarkan, penerima }: { pesan: Pengumuman; segarkan: () => void; penerima: boolean }) {
  const [akhir, aturAkhir] = useState(false), [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState(""), [waktuKonfirmasi, aturWaktu] = useState<string>();
  const tunggu = penerima && pesan.wajib && !pesan.dikonfirmasi && !waktuKonfirmasi;
  useEffect(() => {
    if (!penerima || pesan.dibaca) return;
    void komunikasi("hrd_baca_broadcast", { id: pesan.id })
      .then(() => window.dispatchEvent(new Event(pengumumanDiperbarui))).catch((e) => aturGalat(teksGalat(e)));
  }, [pesan.id, pesan.dibaca, penerima]);
  const router = useRouter();
  return <section className={formHalaman}>
    <KembaliInduk judul="Pengumuman" href="/outlet/pengumuman/" kembali={() => router.push("/outlet/pengumuman/")} />
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className={judulHalaman}>{pesan.judul}</h1>
        <p className="text-muted-foreground">{namaPeran[pesan.pengirim_peran]} · {waktu(pesan.dikirim)}</p></div>
      {penerima && (waktuKonfirmasi
        ? <p role="status" className="text-sm font-medium">Sudah konfirmasi · konfirmasi tercatat {waktu(waktuKonfirmasi)}.</p>
        : <StatusKonfirmasi nilai={status(pesan)} />)}
    </header>
    {pesan.batas && <p className="text-sm text-muted-foreground">Wajib · batas {pesan.batas}</p>}
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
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

function KotakMasuk({ penerima }: { penerima: boolean }) {
  const data = useMuatDaftar(daftarPengumuman);
  const parameter = useSearchParams();
  const id = parameter.get("id");
  const [page, setPage] = useState(1), [cari, aturCari] = useState(""), [filter, aturFilter] = useState<string[]>([]);
  const [periode, aturPeriode] = useState<[string,string]>(["",""]);
  const semua = data.data ?? [];
  const pesan = semua.find((item) => item.id === id);
  if (id) {
    if (pesan) return <Baca key={id} pesan={pesan} segarkan={data.segarkan} penerima={penerima} />;
    if (data.menyegarkan) return <GarisMemuat />;
    return <GalatMuat galat={data.galat ?? "Pengumuman tidak ditemukan."} coba={data.muat} />;
  }
  const tampil = semua.filter((p) => {
    const tgl = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(p.dikirim));
    return p.judul.toLowerCase().includes(cari.trim().toLowerCase()) &&
      (!filter.length || filter.includes(status(p))) &&
      (!periode[0] || tgl >= periode[0]) && (!periode[1] || tgl <= periode[1]);
  });
  const rows = tampil.map((p) => ({
    id: p.id,
    sel: [
      <div key="judul">
        <TeksSel bukaSaatDiketuk className="font-medium max-sm:max-w-20">{p.judul}</TeksSel>
        {penerima && !p.dibaca && <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="size-2 rounded-full bg-destructive" aria-hidden />Belum dibaca
        </span>}
      </div>,
      <StatusKonfirmasi key="status" nilai={penerima ? status(p) : "Terkirim"} />,
      <span key="pengirim">{namaPeran[p.pengirim_peran]}
        {p.batas && <span className="block text-xs text-muted-foreground">Wajib, batas {p.batas}</span>}
      </span>,
      <time key="waktu" dateTime={p.dikirim}>{waktu(p.dikirim)}</time>,
    ],
    aksi: <Tooltip><TooltipTrigger asChild>
      <Button asChild variant="ghost" size="icon" className="size-8">
        <Link aria-label={p.judul} href={alamatPengumuman(p.id)}><ikonAksi.lihat aria-hidden /></Link>
      </Button>
    </TooltipTrigger><TooltipContent>Baca pengumuman</TooltipContent></Tooltip>,
  }));
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header><h1 className={judulHalaman}>Pengumuman</h1>
      {penerima && <p className="text-muted-foreground">{semua.filter((p) => !p.dibaca).length} belum dibaca</p>}</header>
    <TabelCK judul="Pengumuman" kolom={["Judul", "Status", "Pengirim", "Dikirim"]}
      rows={rows} page={page} setPage={setPage} aksi menyegarkan={data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      kosong={{ judul: "Belum ada pengumuman", catatan: "Pengumuman dari tim akan muncul di sini.",
        reset: !!(cari.trim() || filter.length || periode[0] || periode[1]) && (() => { aturCari(""); aturFilter([]); aturPeriode(["", ""]); setPage(1); }) }}
      cari={<Input type="search" aria-label="Cari pengumuman" placeholder="Cari judul…" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        {penerima && <ProductFilter label="Status" values={["Terkirim","Belum konfirmasi","Sudah konfirmasi"]} selected={filter}
          statusBaris={semua.map(status)} onChange={(v) => { aturFilter(v); setPage(1); }} />}
        <RentangTanggal nilai={periode} ubah={(mulai,sampai) => { aturPeriode([mulai,sampai]); setPage(1); }} />
      </>} />
  </section>;
}

export default function PengumumanPage() {
  const akses = useAkses();
  if (akses.status !== "aktif") return null;
  return <Suspense fallback={<GarisMemuat />}><KotakMasuk penerima={akses.teamOutlet} /></Suspense>;
}
