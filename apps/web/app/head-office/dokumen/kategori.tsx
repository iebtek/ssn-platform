"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { teksSinkronAman, type DokumenGagalSinkron } from "../../../../../packages/domain/src/hrd/komunikasi";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@ssn/ui/components/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ssn/ui/components/tooltip";
import { daftarSumberDokumen, sumberDokumen, teksGalat, waktu, type KategoriDokumen, type PercobaanSinkron } from "../../_hrd/komunikasi-data";
import { BerlakuUntukDokumen, SaklarDokumen, labelTargetDokumen as berlaku } from "../../_hrd/pengaturan-dokumen";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { alamatDokumen } from "./alamat";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";

const langkah = [{ value: "2", label: "Langkah 2 · Peraturan" },
  { value: "3", label: "Langkah 3 · SOP" }];
const kosong = { id: "", nama: "", target: "semua", wajib: false, langkah: null,
  template_spk: false, aktif: true, drive_id: null, sync_pada: null } satisfies KategoriDokumen;

type DialogKategori = "edit" | "nonaktif" | "terlindungi";

function GalatSinkron({ judul, pesan, rincian = [] }: {
  judul: string; pesan: string; rincian?: DokumenGagalSinkron[];
}) {
  const [buka, aturBuka] = useState(false);
  const ringkas = teksSinkronAman(pesan);
  return <>
    <Tooltip>
      <TooltipTrigger className="block max-w-36 truncate text-left text-xs text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]"
        type="button" onClick={() => aturBuka(true)}>{ringkas}</TooltipTrigger>
      <TooltipContent className="max-w-64 whitespace-normal wrap-break-word">{ringkas}</TooltipContent>
    </Tooltip>
    {buka && <Dialog open onOpenChange={aturBuka}>
      <DialogContent showCloseButton={false}>
        <DialogHeader className="text-left">
          <DialogTitle>{judul}</DialogTitle>
          <DialogDescription className="wrap-break-word">{ringkas}</DialogDescription>
        </DialogHeader>
        {rincian.length > 0 && <ul className="max-h-[45dvh] space-y-3 overflow-y-auto whitespace-normal wrap-break-word text-sm">
          {rincian.map((item, i) => <li key={i}><p className="font-semibold">{teksSinkronAman(item.nama, "Dokumen")}</p>
            <p>{teksSinkronAman(item.galat)}</p></li>)}
        </ul>}
        <DialogFooter><Button onClick={() => aturBuka(false)}>Tutup</Button></DialogFooter>
      </DialogContent>
    </Dialog>}
  </>;
}

function StatusSinkron({ kategori: k, percobaan }: { kategori: KategoriDokumen; percobaan?: PercobaanSinkron[string] }) {
  const hasil = k.hasil_sinkron;
  const status = !k.aktif ? "Nonaktif" : hasil?.galat ? "Gagal"
    : hasil?.jumlah !== undefined ? "Tersinkron" : hasil?.belum_diisi || !k.drive_id ? "Belum diisi" : "Belum sinkron";
  return <div className="grid justify-items-start gap-0.5">
    <Status nilai={status} varian={status === "Tersinkron" ? "Selesai" : undefined} />
    {status === "Gagal" && hasil?.galat && <GalatSinkron judul={"Galat sinkron · " + k.nama}
      pesan={hasil.galat} rincian={hasil.dokumen_gagal} />}
    {status === "Tersinkron" && <TeksSel className="text-xs text-muted-foreground">
      {(hasil?.jumlah ?? 0) + " dokumen · " + (hasil?.dilewati ?? 0) + " file dilewati"}</TeksSel>}
    {status === "Belum diisi" && <TeksSel className="text-xs text-muted-foreground">Isi link lewat Ubah.</TeksSel>}
    {percobaan && <GalatSinkron judul={"Percobaan belum terverifikasi · " + k.nama}
      pesan={"Percobaan belum terverifikasi: " + percobaan.galat} rincian={percobaan.dokumen_gagal} />}
  </div>;
}

function Editor({ kategori, mode, aturMode, tutup, selesai }: {
  kategori: KategoriDokumen; mode: DialogKategori; aturMode: (mode: DialogKategori) => void;
  tutup: () => void; selesai: (pesan: string) => void;
}) {
  const [nama, setNama] = useState(kategori.nama);
  const [target, setTarget] = useState(kategori.target ?? "semua");
  const [wajib, setWajib] = useState(kategori.wajib);
  const [langkahBaru, setLangkah] = useState(kategori.langkah?.toString() ?? "");
  const [ikut, setIkut] = useState(kategori.langkah !== null);
  const [template, setTemplate] = useState(kategori.template_spk);
  const [link, setLink] = useState(kategori.drive_id ?
    (kategori.template_spk ? "https://docs.google.com/document/d/" : "https://drive.google.com/drive/folders/") + kategori.drive_id : "");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [galatUji, setGalatUji] = useState("");
  const [uji, setUji] = useState<{ jumlah: number; judul: string[]; peringatan?: string[] }>();
  function resetUji() {
    setUji(undefined);
    setGalatUji("");
  }
  async function jalankan(aksi: "uji" | "simpan", aktif = true) {
    setSibuk(true);
    setGalat("");
    if (aksi === "uji") resetUji();
    try {
      const hasil = await sumberDokumen<{ jumlah: number; judul: string[]; peringatan?: string[] }>({
        aksi, id: kategori.id || undefined, nama: aktif ? nama : kategori.nama, link, target: aktif ? target : kategori.target,
        wajib: aktif ? wajib : kategori.wajib, langkah: aktif ? (ikut && !template ? Number(langkahBaru) : null) : kategori.langkah,
        template_spk: aktif ? template : kategori.template_spk, aktif,
      });
      if (aksi === "uji") setUji(hasil);
      else selesai([!aktif ? "Kategori dinonaktifkan." : "Kategori tersimpan.", ...hasil.peringatan ?? []].join(" "));
    } catch (e) {
      const pesan = teksGalat(e);
      if (pesan.includes("Sumber Template SPK masih dipakai")) aturMode("terlindungi");
      else if (aksi === "uji") setGalatUji(pesan);
      else setGalat(pesan);
    } finally { setSibuk(false); }
  }
  const konfirmasi = mode === "nonaktif" && !kategori.template_spk;
  const terlindungi = mode === "terlindungi" || (mode === "nonaktif" && kategori.template_spk);
  if (terlindungi || konfirmasi) return <Dialog key={terlindungi ? "terlindungi" : "nonaktif"} open
    onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{terlindungi ? "Tidak bisa dinonaktifkan" : `Nonaktifkan “${kategori.nama}”?`}</DialogTitle>
      </DialogHeader>
      <DialogDescription>{terlindungi
        ? <>“{kategori.nama}” dipakai pada langkah SPK onboarding. Tandai kategori lain sebagai Sumber Template SPK terlebih dahulu.</>
        : <>Sinkron untuk <strong>{kategori.nama}</strong> berhenti dan link diputus. <strong>{kategori.jumlah_dokumen ?? 0} dokumen</strong> tetap
          ada di arsip beserta riwayat konfirmasi. Kategori bisa diaktifkan kembali.</>}</DialogDescription>
      {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        {terlindungi ? <TombolAksi aksi="simpan" utama className="max-sm:col-span-2" onClick={tutup}>Mengerti</TombolAksi> : <>
          <TombolAksi aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
          <Button variant="destructive" disabled={sibuk} onClick={() => void jalankan("simpan", false)}><ikonAksi.void aria-hidden />Nonaktifkan</Button>
        </>}
      </DialogFooter>
    </DialogContent>
  </Dialog>;
  return <Dialog key="edit" open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-xl max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none">
      <DialogHeader className="border-b pb-4 text-left">
        <DialogTitle>{kategori.id ? `Ubah kategori “${kategori.nama}”` : "Tambah kategori"}</DialogTitle>
        <DialogDescription>Sumber dan aturan bawaan dokumen kategori ini.</DialogDescription>
      </DialogHeader>
      <div className="grid min-w-0 gap-3 overflow-y-auto">
        <label className="grid gap-1 text-sm font-medium">Nama kategori<Input value={nama} maxLength={80} onChange={(e) => setNama(e.target.value)} /></label>
        <label className="grid gap-1 text-sm font-medium">{template ? "Link dokumen Google Docs (satu file)" : "Link folder Drive (opsional)"}
          <Input type="url" value={link} onChange={(e) => { setLink(e.target.value); resetUji(); }} />
        </label>
        <p className="text-sm text-muted-foreground">{template ? "Satu link untuk satu dokumen. " : "Subfolder ikut terbaca. Hanya Google Docs yang disinkronkan. "}Bagikan sumber ke akun robot sebagai Pelihat.</p>
        <Button className="w-fit" variant="outline" disabled={!link.trim() || sibuk} onClick={() => void jalankan("uji")}>Uji link</Button>
        {uji && <div role="status" className="rounded-lg bg-success p-3 text-sm text-success-foreground">
          Link bisa dibaca · {uji.jumlah} Google Docs ditemukan<ul>{uji.judul.map((judul, i) => <li key={i}>{judul}</li>)}</ul>
          {uji.peringatan?.map((pesan) => <p key={pesan}>{pesan}</p>)}
        </div>}
        {galatUji && <p role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive">{galatUji}</p>}
        {!template && <fieldset disabled={sibuk} className="grid min-w-0 gap-3 border-t pt-3">
          <h2 className="text-sm font-semibold">Aturan bawaan dokumen</h2>
          <BerlakuUntukDokumen nilai={target} ubah={setTarget} />
          <SaklarDokumen label="Wajib dibaca" aktif={wajib} ubah={setWajib}
            keterangan="Karyawan sasaran diminta membaca lalu konfirmasi." />
          <SaklarDokumen label="Ikut onboarding" aktif={ikut} ubah={(v) => { setIkut(v); if (v && !langkahBaru) setLangkah("2"); }} />
          {ikut && <Pilihan label="Langkah onboarding" value={langkahBaru} ubah={setLangkah} opsi={langkah} />}
        </fieldset>}
        <div className="border-t pt-3">
          <SaklarDokumen label="Sumber Template SPK" aktif={template} disabled={kategori.template_spk || sibuk}
            ubah={(v) => { setTemplate(v); setLink(""); resetUji(); }}
            keterangan={template ? "Berlaku untuk, Wajib, dan Onboarding tidak dipakai di sini."
              : "Dipakai pada langkah 4 onboarding. Hanya satu kategori dapat menjadi sumber."} />
        </div>
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
        {kategori.id && kategori.aktif && <TombolAksi aksi="void" className="sm:mr-auto max-sm:col-span-2"
          disabled={sibuk || kategori.template_spk} onClick={() => { setGalat(""); aturMode("nonaktif"); }}>Nonaktifkan</TombolAksi>}
        <TombolAksi aksi="batal" disabled={sibuk} onClick={tutup}>Batal</TombolAksi>
        <TombolAksi aksi="simpan" utama disabled={sibuk || !nama.trim() || (template && !kategori.template_spk && !link.trim())}
          onClick={() => void jalankan("simpan")}>{kategori.aktif ? "Simpan" : "Aktifkan kembali"}</TombolAksi>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

export function KelolaKategori({ percobaan }: { percobaan: PercobaanSinkron }) {
  const router = useRouter();
  const data = useMuatDaftar(daftarSumberDokumen);
  const [page, setPage] = useState(1);
  const [cari, setCari] = useState("");
  const [edit, setEdit] = useState<KategoriDokumen>();
  const [mode, aturMode] = useState<DialogKategori>("edit");
  function bukaEditor(kategori: KategoriDokumen) {
    setPesan("");
    aturMode("edit");
    setEdit(kategori);
  }
  const [pesan, setPesan] = useState("");
  const galatMuat = data.galat && <GalatMuat galat="Kategori belum bisa dimuat." coba={data.muat} ulangGalatBiasa />;
  const adaData = Boolean(data.data?.length);
  const tombolTambah = <TombolAksi aksi="tambah" onClick={() => bukaEditor(kosong)}>Tambah kategori</TombolAksi>;
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul="Dokumen" href={alamatDokumen} kembali={() => router.push(alamatDokumen)} />
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className={judulHalaman}>Kelola kategori</h1>
        <p className="text-muted-foreground">Atur folder Drive dan aturan tiap kategori. Klik Ubah untuk mengubah atau menonaktifkan.</p>
      </div>
      {tombolTambah}
    </header>
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {adaData && galatMuat}
    <TabelCK judul="Kategori dokumen" kolom={["Kategori","Status sinkron","Sumber Drive","Berlaku untuk","Wajib","Onboarding","Sinkron terakhir"]}
      kosong={{ judul: "Belum ada kategori", catatan: "Tambah kategori pertama.", aksi: tombolTambah,
        reset: !!cari.trim() && (() => { setCari(""); setPage(1); }) }}
      page={page} setPage={setPage} aksi toolbar={null}
      cari={<Input type="search" aria-label="Cari kategori" placeholder="Cari kategori…" value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      pesan={!adaData && galatMuat} memuat={!data.data && data.menyegarkan}
      rows={(data.data ?? []).filter((k) => k.nama.toLowerCase().includes(cari.trim().toLowerCase())).map((k) => ({
        id: k.id, berubah: k.aktif && Boolean(k.hasil_sinkron?.galat), sel: [
          <span key="nama" className="font-semibold"><TeksSel bukaSaatDiketuk className="max-sm:max-w-20">{k.nama}</TeksSel></span>,
          <StatusSinkron key="status" kategori={k} percobaan={percobaan[k.id]} />,
          <span key="sumber">{k.drive_id ? k.template_spk ? "Google Docs" : "Folder Google Drive" : "Belum diisi"}</span>,
          <span key="target">{k.target ? berlaku[k.target] : "—"}</span>,
          <span key="wajib">{k.wajib ? "Ya" : "—"}</span>,
          <span key="langkah">{k.langkah ? langkah.find((item) => item.value === String(k.langkah))?.label : "—"}</span>,
          k.sync_pada ? <time key="waktu" dateTime={k.sync_pada}>{waktu(k.sync_pada)}</time> : "—",
        ],
        aksi: <AksiBaris nama={k.nama} jumlahMaks={2} tindakan={[
          { nama: "Ubah", ikon: ikonAksi.ubah, jalankan: () => bukaEditor(k) },
        ]} />,
      }))} />
    {edit && <Editor kategori={edit} mode={mode} aturMode={aturMode} tutup={() => setEdit(undefined)} selesai={(teks) => {
      setEdit(undefined); setPesan(teks); data.segarkan();
    }} />}
  </section>;
}
