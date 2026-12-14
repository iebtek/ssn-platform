"use client";

import { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RefreshCw, Settings2, TriangleAlert } from "lucide-react";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { BerlakuUntukDokumen, SaklarDokumen, labelTargetDokumen as berlakuUntuk } from "../../_hrd/pengaturan-dokumen";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { kolomSPK, kolomSPKTidakDikenal, type BlokDokumen, type KolomSPK } from "../../../../../packages/domain/src/hrd/komunikasi";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Input } from "@ssn/ui/components/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, GarisMemuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { AksesKomunikasi, IsiDokumen } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarDokumen, daftarSumberDokumen, sinkronKategori, teksGalat, waktu, type Dokumen, type HasilSinkronDokumen, type PercobaanSinkron } from "../../_hrd/komunikasi-data";

import { DialogHasilSinkronDokumen } from "../../_hrd/hasil-sinkron-dokumen";
import { alamatKelolaKategori } from "./alamat";
import { KelolaKategori } from "./kategori";
import { catatanBacaan, ringkasanOnboarding } from "../../_hrd/onboarding-data";

const ringkasanSasaran = (d: Dokumen) => d.template_spk ? "—" : berlakuUntuk[d.target];
const statusDokumen = (d: Dokumen) => d.berubah && d.wajib ? "Berubah · putuskan" : d.status;

function Atur({ dok, tutup, selesai }: { dok: Dokumen; tutup: () => void; selesai: () => void }) {
  const [target, aturTarget] = useState(dok.target);
  const [wajib, aturWajib] = useState(dok.wajib), [onboarding, aturOnboarding] = useState(dok.ikut_onboarding);
  const [perubahan, aturPerubahan] = useState<"kecil" | "penting">();
  const [catatan, aturCatatan] = useState(""), [galat, aturGalat] = useState(""), [sibuk, aturSibuk] = useState(false);
  const perluPutuskan = dok.berubah && dok.wajib && dok.status === "Tampil";
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{dok.judul}</DialogTitle>
        <DialogDescription>{dok.kategori}{dok.diperbarui && " · diperbarui " + waktu(dok.diperbarui)} · <Status nilai={statusDokumen(dok)} /></DialogDescription>
      </DialogHeader>
      <div role="region" aria-label="Pengaturan dokumen" tabIndex={0} className="grid min-w-0 gap-4 overflow-y-auto">
        {!dok.template_spk && <p className="rounded-lg bg-muted p-3 text-sm">{dok.dikecualikan ? "Dokumen ini dikecualikan manual." : <>Mengikuti bawaan kategori <strong>{dok.kategori}</strong>. Ubah hanya bila dokumen ini berbeda.</>}</p>}
        {perluPutuskan && <fieldset className="grid gap-2">
          <legend className="font-semibold">Perubahan terbaru</legend>
          <div className="flex flex-wrap gap-2">{(["kecil", "penting"] as const).map((jenis) =>
            <Button type="button" key={jenis} variant={perubahan === jenis ? "default" : "outline"}
              aria-pressed={perubahan === jenis} onClick={() => aturPerubahan(jenis)}>Perubahan {jenis}</Button>)}</div>
          <label className="grid gap-1">Yang berubah<Textarea value={catatan} onChange={(e) => aturCatatan(e.target.value)} /></label>
          <p className="text-sm text-muted-foreground">Tulis bagian yang berubah. Karyawan akan membaca catatan ini di Panduan.</p>
        </fieldset>}
        {!dok.template_spk && <>
          <BerlakuUntukDokumen nilai={target} ubah={aturTarget} disabled={sibuk} />
          <SaklarDokumen label="Wajib dibaca" keterangan="Karyawan sasaran diminta membaca lalu konfirmasi."
            aktif={wajib} ubah={aturWajib} disabled={sibuk} />
          {dok.langkah && <SaklarDokumen label="Ikut onboarding" keterangan={dok.langkah === 2
            ? "Jadi langkah 2 · Baca Peraturan." : "Jadi langkah 3 · Baca SOP."}
            aktif={onboarding} ubah={aturOnboarding} disabled={sibuk} />}
        </>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        <TombolAksi aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || (perluPutuskan && (!perubahan || !catatan.trim()))} onClick={async () => {
          aturSibuk(true); aturGalat("");
          try {
            await komunikasi("hrd_atur_dokumen", { id: dok.id, versi_terbaru_id: dok.versi_terbaru_id,
              target: dok.template_spk ? "semua" : target, wajib: !dok.template_spk && wajib,
              ikut_onboarding: !dok.template_spk && onboarding, perubahan, catatan_perubahan: catatan });
            selesai();
          } catch (e) { aturGalat(teksGalat(e)); }
          finally { aturSibuk(false); }
        }}>Simpan</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

const contohSPK = {
  nama: "Karyawan Contoh", id: "ID-CONTOH", jabatan: "Crew", outlet: "Outlet Contoh",
  tgl_mulai: "9 Des 2026", no_ktp: "Nomor KTP contoh", tempat_lahir: "Kota Contoh",
  tanggal_lahir: "1 Jan 2000", alamat: "Alamat Contoh", tgl_surat: "9 Des 2026",
};

function contohKolom(teks: string) {
  return teks.split(/(\{\{[^{}]+\}\})/g).map((bagian, i) => {
    const nama = bagian.slice(2, -2) as KolomSPK;
    return bagian.startsWith("{{") && kolomSPK.includes(nama)
      ? <mark key={i} className="rounded-sm bg-warning px-0.5 text-warning-foreground">{contohSPK[nama]}</mark>
      : bagian;
  });
}

function Lihat({ dok, tutup }: { dok: Dokumen; tutup: () => void }) {
  const ambil = useCallback(() => komunikasi<{
    isi: BlokDokumen[]; diperbarui: string; konfirmasi: { jumlah: number; total: number } | null;
  }>("hrd_lihat_dokumen", { id: dok.id }), [dok.id]);
  const pratinjau = useMuatDaftar(ambil);
  const data = pratinjau.data;
  const kolomAsing = data && dok.template_spk ? kolomSPKTidakDikenal(data.isi) : [];
  return <Dialog open onOpenChange={(buka) => { if (!buka) tutup(); }}>
    <DialogContent showCloseButton={false} className="sm:max-w-2xl">
      <DialogTitle>{dok.template_spk ? "Template SPK · pratinjau dengan data contoh" : dok.judul}</DialogTitle>
      <DialogDescription>{dok.template_spk ? "Sumber Template SPK" : dok.kategori}{data && " · diperbarui " + waktu(data.diperbarui)}</DialogDescription>
      {pratinjau.galat && <GalatMuat galat={pratinjau.galat} coba={pratinjau.muat} />}
      {!data && pratinjau.menyegarkan && <p role="status">Memuat dokumen…</p>}
      {data && <div className="grid max-h-[60dvh] gap-4 overflow-y-auto">
        {data.konfirmasi && <p className="text-sm text-muted-foreground">{data.konfirmasi.jumlah} dari {data.konfirmasi.total} sudah konfirmasi</p>}
        {dok.template_spk && <div className="space-y-2 rounded-lg bg-muted p-3 text-sm">
          <p>Bagian berwarna kuning terisi otomatis saat karyawan menandatangani. Pratinjau memakai data contoh.</p>
          <ul className="flex flex-wrap gap-2">{kolomSPK.map((nama) => <li key={nama}><code>{"{{" + nama + "}}"}</code></li>)}</ul>
          <p>Yang terbawa dari Google Docs hanya teks, judul, daftar, tabel, dan gambar. Tebal, miring, perataan, header, footer, tab dan jarak tidak terbawa. Pakai tabel dua kolom untuk data berlabel.</p>
          {kolomAsing.length > 0 && <p role="alert">Kolom tidak dikenal: {kolomAsing.map((nama) => "{{" + nama + "}}").join(", ")}</p>}
        </div>}
        <div className="grid gap-3 rounded-lg border p-4"><IsiDokumen isi={data.isi} tampilkanTeks={dok.template_spk ? contohKolom : undefined} /></div>
      </div>}
      <DialogFooter><Button onClick={tutup}>Tutup</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

function Daftar({ catatPercobaan }: { catatPercobaan: (galat: PercobaanSinkron) => void }) {
  const data = useMuatDaftar(daftarDokumen), onboarding = useMuatDaftar(ringkasanOnboarding);
  const kategori = useMuatDaftar(daftarSumberDokumen);
  const [sibukSinkron, setSibukSinkron] = useState(false);
  const [hasilSinkron, setHasilSinkron] = useState<HasilSinkronDokumen[]>();
  const [lihat, aturLihat] = useState<Dokumen>();
  const [page,setPage] = useState(1), [cari, aturCari] = useState("");
  const [filter, aturFilter] = useState<string[]>([]), [status, aturStatus] = useState<string[]>([]);
  const [berlaku, aturBerlaku] = useState<string[]>([]);
  const [edit, aturEdit] = useState<Dokumen>();
  const [pesan, aturPesan] = useState("");
  const semua = data.data?.dokumen ?? [];
  const kosong = (onboarding.data?.bacaan_kosong ?? []).map(catatanBacaan).join(". ");
  const berubah = semua.filter((d) => d.wajib && d.berubah).length;
  const terakhir = semua.reduce((terbaru, d) => d.sinkron_pada > terbaru ? d.sinkron_pada : terbaru, "");
  async function sinkron() {
    if (!kategori.data || sibukSinkron) return;
    aturPesan("");
    setHasilSinkron([]);
    catatPercobaan({});
    setSibukSinkron(true);
    try {
      const percobaan: PercobaanSinkron = {};
      await sinkronKategori(kategori.data, (item) => {
        if (item.permintaan_gagal) percobaan[item.id] = {
          galat: item.permintaan_gagal, dokumen_gagal: item.dokumen_gagal,
        };
        setHasilSinkron((hasil) => [...hasil ?? [], item]);
      });
      catatPercobaan(percobaan);
    } finally {
      setSibukSinkron(false);
      data.segarkan();
      onboarding.segarkan();
    }
  }
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className={judulHalaman}>Dokumen</h1>
        <p className="text-muted-foreground">Folder Google Drive · {terakhir ? "sinkron terakhir " + waktu(terakhir) : "belum disinkronkan"} · Senin 06.00 WIB</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline"><Link href={alamatKelolaKategori}><Settings2 aria-hidden />Kelola kategori</Link></Button>
        <Button disabled={sibukSinkron || !kategori.data} onClick={() => void sinkron()}>
          <RefreshCw aria-hidden />Sinkron sekarang
        </Button>
      </div>
    </header>
    {kategori.galat && <GalatMuat galat="Kategori untuk sinkron belum bisa dimuat." coba={kategori.muat} ulangGalatBiasa />}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {(berubah > 0 || kosong) && <div className="flex items-start gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      <TriangleAlert aria-hidden className="size-4 shrink-0" />
      <p>
        {berubah > 0 && `${berubah} dokumen wajib berubah. `}
        {kosong}
      </p>
    </div>}
    <TabelCK judul="Dokumen" page={page} setPage={setPage} aksi
      kosong={{ judul: "Belum ada dokumen", catatan: "Dokumen muncul setelah folder Drive disinkronkan.",
        reset: !!(cari.trim() || filter.length || berlaku.length || status.length) && (() => {
          aturCari(""); aturFilter([]); aturBerlaku([]); aturStatus([]); setPage(1);
        }) }}
      kolom={["Judul","Status","Kategori","Berlaku untuk","Wajib","Onboarding","Diperbarui"]}
      memuat={!data.data && data.menyegarkan} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      cari={<Input type="search" aria-label="Cari judul" placeholder="Cari judul…" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Kategori" values={[...new Set(semua.map((d) => d.kategori))]} selected={filter} onChange={(v) => { aturFilter(v); setPage(1); }} />
        <ProductFilter label="Berlaku untuk" values={Object.values(berlakuUntuk)} selected={berlaku}
          onChange={(v) => { aturBerlaku(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Tampil","Berubah · putuskan","Diarsipkan","Tidak ada di Drive","Kolom tidak dikenal"]} selected={status}
          statusBaris={semua.map(statusDokumen)} onChange={(v) => { aturStatus(v); setPage(1); }} />
      </>}
      rows={semua.filter((d) => d.judul.toLowerCase().includes(cari.trim().toLowerCase()) &&
        (!filter.length || filter.includes(d.kategori)) && (!berlaku.length || berlaku.includes(ringkasanSasaran(d))) && (!status.length || status.includes(statusDokumen(d))))
        .map((d) => ({ id: d.id, sel: [
          <span key="judul" className="font-semibold"><TeksSel bukaSaatDiketuk className="max-sm:max-w-14">{d.judul}</TeksSel></span>,
          <span key="status"><Status nilai={statusDokumen(d)} />{d.dikecualikan && <span className="block text-xs text-muted-foreground max-sm:max-w-28 max-sm:truncate">Dikecualikan manual</span>}</span>,
          <TeksSel key="kategori" bukaSaatDiketuk>{d.kategori}</TeksSel>,
          <span key="berlaku">{ringkasanSasaran(d)}</span>,
          <span key="wajib">{d.template_spk ? "—" : d.wajib ? "Wajib" : "Info"}</span>,
          <span key="orientasi">{d.ikut_onboarding && d.langkah ? "Langkah " + d.langkah : "—"}</span>,
          d.diperbarui ? <time key="diperbarui" dateTime={d.diperbarui}>{waktu(d.diperbarui)}</time> : "—",
          ],
          aksi: <AksiBaris nama={d.judul} jumlahMaks={2} tindakan={[
            { nama: "Lihat", ikon: ikonAksi.lihat, jalankan: () => aturLihat(d) },
            { nama: "Atur", ikon: ikonAksi.ubah, jalankan: () => { aturPesan(""); aturEdit(d); } },
          ]} /> }))} />
    {hasilSinkron && <DialogHasilSinkronDokumen hasil={hasilSinkron} sibuk={sibukSinkron} alamatKategori={alamatKelolaKategori} tutup={() => setHasilSinkron(undefined)} />}
    {lihat && <Lihat dok={lihat} tutup={() => aturLihat(undefined)} />}
    {edit && <Atur dok={edit} tutup={() => aturEdit(undefined)} selesai={() => {
      aturEdit(undefined); aturPesan("Pengaturan tersimpan."); data.segarkan();
    }} />}
  </section>;
}

function LayarDokumen() {
  const [percobaan, catatPercobaan] = useState<PercobaanSinkron>({});
  return useSearchParams().get("kelola") === "kategori" ? <KelolaKategori percobaan={percobaan} /> : <Daftar catatPercobaan={catatPercobaan} />;
}

export default function DokumenPage() {
  return <AksesKomunikasi peran={["owner","hrd","manager"]}>
    <Suspense fallback={<GarisMemuat />}><LayarDokumen /></Suspense>
  </AksesKomunikasi>;
}
