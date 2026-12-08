"use client";

import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Input } from "@ssn/ui/components/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { DialogHasilSinkronDokumen } from "../../_hrd/hasil-sinkron-dokumen";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { daftarSumberDokumen, sinkronKategori, sumberDokumen, teksGalat, waktu,
  type HasilSinkronDokumen, type KategoriDokumen, type TargetDokumen } from "../../_hrd/komunikasi-data";
import { DaftarHRD, InfoBarisHRD, JudulBarisHRD } from "../../_hrd/daftar-hrd";
import { labelKelompok } from "../../_hrd/onboarding-data";
import { Pilihan } from "../../central-kitchen/_bersama/pilihan";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";

const berlaku = { semua: "Semua", ...labelKelompok };
const langkah = [{ value: "", label: "Tidak ikut" }, { value: "2", label: "Langkah 2 · Peraturan" },
  { value: "3", label: "Langkah 3 · SOP" }];
const kosong = { id: "", nama: "", target: "semua", wajib: false, langkah: null,
  template_spk: false, aktif: true, drive_id: null, sync_pada: null } satisfies KategoriDokumen;

function Editor({ kategori, tutup, selesai }: { kategori: KategoriDokumen; tutup: () => void; selesai: (pesan: string) => void }) {
  const [nama, setNama] = useState(kategori.nama);
  const [target, setTarget] = useState(kategori.target ?? "semua");
  const [wajib, setWajib] = useState(kategori.wajib);
  const [langkahBaru, setLangkah] = useState(kategori.langkah?.toString() ?? "");
  const [link, setLink] = useState(kategori.drive_id ?
    (kategori.template_spk ? "https://docs.google.com/document/d/" : "https://drive.google.com/drive/folders/") + kategori.drive_id : "");
  const [sibuk, setSibuk] = useState(false);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [galat, setGalat] = useState("");
  const [uji, setUji] = useState<{ jumlah: number; judul: string[]; peringatan?: string[] }>();
  async function jalankan(aksi: "uji" | "simpan", aktif = true) {
    setSibuk(true); setGalat(""); setUji(undefined);
    try {
      const hasil = await sumberDokumen<{ jumlah: number; judul: string[]; peringatan?: string[] }>({ aksi, id: kategori.id || undefined,
        nama, link, target, wajib, langkah: langkahBaru ? Number(langkahBaru) : null, aktif });
      if (aksi === "uji") setUji(hasil);
      else selesai([!aktif ? "Kategori dinonaktifkan." : "Kategori tersimpan.", ...hasil.peringatan ?? []].join(" "));
    } catch (e) { setGalat(teksGalat(e)); }
    finally { setSibuk(false); }
  }
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false}>
      <DialogTitle>{konfirmasi ? "Nonaktifkan kategori?" : kategori.id ? "Ubah kategori" : "Tambah kategori"}</DialogTitle>
      <DialogDescription>{konfirmasi ? "Link diputus. Dokumen lama dan riwayat konfirmasi tetap di arsip." :
        kategori.template_spk ? "Sumber Template SPK · satu dokumen Google Docs" : "Sumber dan aturan bawaan dokumen kategori ini."}</DialogDescription>
      {!konfirmasi && <div className="grid max-h-[60dvh] gap-3 overflow-y-auto">
        <label className="grid gap-1 text-sm font-medium">Nama kategori<Input value={nama} maxLength={80} onChange={(e) => setNama(e.target.value)} /></label>
        <label className="grid gap-1 text-sm font-medium">{kategori.template_spk ? "Link dokumen Google Docs (satu file)" : "Link folder Drive (opsional)"}
          <Input type="url" value={link} onChange={(e) => { setLink(e.target.value); setUji(undefined); }} />
        </label>
        <p className="text-sm text-muted-foreground">{kategori.template_spk ? "Satu link untuk satu dokumen. " : "Subfolder ikut terbaca. Hanya Google Docs yang disinkronkan. "}Bagikan sumber ke akun robot sebagai Pelihat.</p>
        <Button className="w-fit" variant="outline" disabled={!link.trim() || sibuk} onClick={() => void jalankan("uji")}>Uji link</Button>
        {uji && <div role="status" className="rounded-lg bg-muted p-3 text-sm">
          {uji.jumlah} Google Docs ditemukan<ul>{uji.judul.map((judul, i) => <li key={i}>{judul}</li>)}</ul>
          {uji.peringatan?.map((pesan) => <p key={pesan}>{pesan}</p>)}
        </div>}
        {!kategori.template_spk && <>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Berlaku untuk</legend>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(berlaku).map(([nilai, label]) => <Button key={nilai} type="button" aria-pressed={nilai === target}
                className="h-auto min-h-9 whitespace-normal" variant={nilai === target ? "default" : "outline"}
                onClick={() => setTarget(nilai as TargetDokumen)}>{label}</Button>)}
            </div>
          </fieldset>
          <label className="flex gap-2"><input type="checkbox" checked={wajib} onChange={(e) => setWajib(e.target.checked)} />Wajib dibaca</label>
          <label className="grid gap-1 text-sm font-medium">Ikut onboarding sebagai langkah
            <Pilihan label="Ikut onboarding sebagai langkah" value={langkahBaru} ubah={setLangkah} opsi={langkah} />
          </label>
          <p className="text-sm text-muted-foreground">Langkah 2 untuk bacaan Peraturan. Langkah 3 untuk bacaan SOP.</p>
        </>}
        {kategori.template_spk && <p className="rounded-lg bg-muted p-3 text-sm">Sumber Template SPK · dipakai pada langkah 4 onboarding.</p>}
      </div>}
      {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      <DialogFooter>
        {!konfirmasi && kategori.id && kategori.aktif && <Button variant="outline" className="text-destructive sm:mr-auto" disabled={sibuk}
          onClick={() => kategori.template_spk ? setGalat("Sumber Template SPK masih dipakai dan tidak bisa dinonaktifkan.") : setKonfirmasi(true)}>Nonaktifkan</Button>}
        <Button variant="outline" disabled={sibuk} onClick={konfirmasi ? () => setKonfirmasi(false) : tutup}>Batal</Button>
        <Button disabled={sibuk || (!konfirmasi && !nama.trim())} onClick={() => void jalankan("simpan", !konfirmasi)}>
          {konfirmasi ? "Nonaktifkan" : kategori.aktif ? "Simpan" : "Aktifkan kembali"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function Daftar() {
  const data = useMuatDaftar(daftarSumberDokumen);
  const [page, setPage] = useState(1);
  const [cari, setCari] = useState("");
  const [edit, setEdit] = useState<KategoriDokumen>();
  const [sibuk, setSibuk] = useState(false);
  const [hasil, setHasil] = useState<HasilSinkronDokumen[]>([]);
  const [pesan, setPesan] = useState("");
  const [lihatHasil, setLihatHasil] = useState(false);
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className={judulHalaman}>Sumber dokumen</h1><p className="text-muted-foreground">Kategori bebas ditambah. Klik Ubah untuk mengatur atau menonaktifkan.</p></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => { setPesan(""); setEdit(kosong); }}><Plus aria-hidden />Tambah kategori</Button>
        <Button disabled={sibuk || !data.data} onClick={async () => {
          setSibuk(true); setHasil([]); setPesan(""); setLihatHasil(true);
          await sinkronKategori(data.data ?? [], (item) => setHasil((semua) => [...semua, item]));
          setSibuk(false); data.segarkan();
        }}><RefreshCw aria-hidden />Sinkron sekarang</Button>
      </div>
    </header>
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    <DaftarHRD><TabelCK judul="Sumber dokumen" kolom={["Kategori","Sumber Drive","Berlaku untuk","Wajib","Onboarding","Status sinkron"]}
      page={page} setPage={setPage} aksi toolbar={null}
      cari={<Input type="search" aria-label="Cari kategori" placeholder="Cari…" value={cari} onChange={(e) => { setCari(e.target.value); setPage(1); }} />}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />} memuat={!data.data && data.menyegarkan}
      rows={(data.data ?? []).filter((k) => k.nama.toLowerCase().includes(cari.trim().toLowerCase())).map((k) => ({
        id: k.id, sel: [
          <JudulBarisHRD key="nama" nama={k.nama} ringkas={k.template_spk ? "Sumber Template SPK" : ""} />,
          <InfoBarisHRD key="sumber" label="Sumber Drive">{k.drive_id ? k.template_spk ? "Google Docs" : "Folder Google Drive" : "Belum diisi"}</InfoBarisHRD>,
          <InfoBarisHRD key="target" label="Berlaku untuk">{k.target ? berlaku[k.target] : "—"}</InfoBarisHRD>,
          <InfoBarisHRD key="wajib" label="Wajib">{k.wajib ? "Ya" : "—"}</InfoBarisHRD>,
          <InfoBarisHRD key="langkah" label="Onboarding">{k.langkah ? langkah.find((item) => item.value === String(k.langkah))?.label : "—"}</InfoBarisHRD>,
          <span key="status" data-hrd-status>{!k.aktif ? <Status nilai="Nonaktif" /> :
            k.hasil_sinkron?.galat ? <span className="text-destructive" title={k.hasil_sinkron.galat}>{k.hasil_sinkron.galat}</span> :
              k.hasil_sinkron?.jumlah !== undefined
                ? <span title={k.sync_pada ? waktu(k.sync_pada) : undefined}>{k.hasil_sinkron.jumlah} dokumen
                    {k.hasil_sinkron.dilewati ? " · " + k.hasil_sinkron.dilewati + " file dilewati" : ""}</span>
                : <Status nilai={k.hasil_sinkron?.belum_diisi || !k.drive_id ? "Belum ada link" : "Belum sinkron"} />}</span>],
        aksi: <Button data-hrd-aksi variant="outline" size="sm" aria-label={"Ubah " + k.nama}
          onClick={() => { setPesan(""); setEdit(k); }}>Ubah</Button>,
      }))} /></DaftarHRD>
    {edit && <Editor kategori={edit} tutup={() => setEdit(undefined)} selesai={(teks) => {
      setEdit(undefined); setPesan(teks); data.segarkan();
    }} />}
    {lihatHasil && <DialogHasilSinkronDokumen hasil={hasil} sibuk={sibuk} tutup={() => setLihatHasil(false)} />}
  </section>;
}

export default function SumberDokumenPage() {
  return <AksesKomunikasi peran={["owner", "hrd", "manager"]}><Daftar /></AksesKomunikasi>;
}
