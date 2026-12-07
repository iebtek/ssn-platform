"use client";

import { useState } from "react";
import { FileText, FolderOpen, RefreshCw, Settings2, TriangleAlert } from "lucide-react";
import { db } from "@ssn/db";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { Input } from "@ssn/ui/components/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { ProductFilter } from "../../central-kitchen/_bersama/filter";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { Status, TabelCK, judulHalaman } from "../../central-kitchen/_bersama/tabel";
import { DaftarHRD, InfoBarisHRD, JudulBarisHRD } from "../../_hrd/daftar-hrd";
import { AksesKomunikasi } from "../../_hrd/komunikasi-ui";
import { komunikasi, daftarDokumen, teksGalat, waktu, type Dokumen, type TargetDokumen } from "../../_hrd/komunikasi-data";

import { labelKelompok, ringkasanOnboarding } from "../../_hrd/onboarding-data";

const berlakuUntuk = { semua: "Semua", ...labelKelompok };
const opsiBerlaku = Object.keys(berlakuUntuk) as TargetDokumen[];
const ringkasanSasaran = (d: Dokumen) => berlakuUntuk[d.target];
const kategori = ["Peraturan SN", "SOP Outlet", "SOP CK", "SOP HO", "Panduan aplikasi", "Template"];
const statusDokumen = (d: Dokumen) => d.berubah && d.wajib ? "Berubah · putuskan" : d.status;

function Atur({ dok, tutup, selesai }: { dok: Dokumen; tutup: () => void; selesai: () => void }) {
  const [target, aturTarget] = useState(dok.target);
  const [wajib, aturWajib] = useState(dok.wajib), [onboarding, aturOnboarding] = useState(dok.ikut_onboarding);
  const [perubahan, aturPerubahan] = useState<"kecil" | "penting">();
  const [catatan, aturCatatan] = useState(""), [galat, aturGalat] = useState(""), [sibuk, aturSibuk] = useState(false);
  const perluPutuskan = dok.berubah && dok.wajib;
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none">
      <DialogTitle>{dok.judul}</DialogTitle>
      <DialogDescription>{dok.kategori} · disinkronkan {waktu(dok.sinkron_pada)}</DialogDescription>
      <div role="region" aria-label="Pengaturan dokumen" tabIndex={0} className="grid max-h-[55dvh] gap-4 overflow-y-auto">
        {perluPutuskan && <fieldset className="grid gap-2">
          <legend className="font-semibold">Perubahan terbaru</legend>
          <div className="flex flex-wrap gap-2">{(["kecil", "penting"] as const).map((jenis) =>
            <Button type="button" key={jenis} variant={perubahan === jenis ? "default" : "outline"}
              aria-pressed={perubahan === jenis} onClick={() => aturPerubahan(jenis)}>Perubahan {jenis}</Button>)}</div>
          <label className="grid gap-1">Yang berubah<Textarea value={catatan} onChange={(e) => aturCatatan(e.target.value)} /></label>
        </fieldset>}
        {dok.kategori !== "Template" && <>
          <fieldset disabled={sibuk}>
            <legend className="mb-2 text-sm font-semibold">Berlaku untuk</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {opsiBerlaku.map((nilai) => <Button key={nilai} type="button" aria-pressed={target === nilai}
                className="h-auto min-h-9 whitespace-normal px-2" variant={target === nilai ? "default" : "outline"}
                onClick={() => aturTarget(nilai)}>{berlakuUntuk[nilai]}</Button>)}
            </div>
          </fieldset>
          <label className="flex gap-2"><input type="checkbox" checked={wajib} onChange={(e) => aturWajib(e.target.checked)} />Wajib dibaca</label>
          <label className="flex gap-2"><input type="checkbox" checked={onboarding} onChange={(e) => aturOnboarding(e.target.checked)} />Ikut onboarding</label>
        </>}
        {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
      </div>
      <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
        <Button variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <Button disabled={sibuk || (perluPutuskan && (!perubahan || !catatan.trim()))} onClick={async () => {
          aturSibuk(true); aturGalat("");
          try {
            await komunikasi("hrd_atur_dokumen", { id: dok.id, versi_terbaru_id: dok.versi_terbaru_id,
              target: dok.kategori === "Template" ? "semua" : target, wajib: dok.kategori !== "Template" && wajib,
              ikut_onboarding: dok.kategori !== "Template" && onboarding, perubahan, catatan_perubahan: catatan });
            selesai();
          } catch (e) { aturGalat(teksGalat(e)); }
          finally { aturSibuk(false); }
        }}>Simpan</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}

function Daftar() {
  const data = useMuatDaftar(daftarDokumen), onboarding = useMuatDaftar(ringkasanOnboarding);
  const [page,setPage] = useState(1), [cari, aturCari] = useState("");
  const [filter, aturFilter] = useState<string[]>([]), [status, aturStatus] = useState<string[]>([]);
  const [berlaku, aturBerlaku] = useState<string[]>([]);
  const [edit, aturEdit] = useState<Dokumen>(), [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState(""), [pesan, aturPesan] = useState("");
  const semua = data.data?.dokumen ?? [];
  const folder = data.data?.folder_url;
  const tanpaSop = onboarding.data?.kelompok_tanpa_sop ?? [];
  const baru = semua.filter((d) => d.status === "Baru · belum diatur").length;
  const berubah = semua.filter((d) => d.wajib && d.berubah).length;
  const terakhir = semua.reduce((terbaru, d) => d.sinkron_pada > terbaru ? d.sinkron_pada : terbaru, "");
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className={judulHalaman}>Dokumen</h1>
        <p className="text-muted-foreground">Folder Google Drive · {terakhir ? "sinkron terakhir " + waktu(terakhir) : "belum disinkronkan"} · Senin 06.00 WIB</p>
      </div>
      <div className="flex flex-wrap gap-2">
      {folder && <Button asChild variant="outline"><a href={folder} target="_blank" rel="noopener noreferrer">
        <FolderOpen aria-hidden />Buka folder Drive
      </a></Button>}
      <Button variant="outline" aria-pressed={filter.length === 1 && filter[0] === "Template"} onClick={() => {
        aturFilter(filter.length === 1 && filter[0] === "Template" ? [] : ["Template"]);
        aturCari(""); aturStatus([]); aturBerlaku([]); setPage(1);
      }}><FileText aria-hidden />Template SPK</Button>
      <Button disabled={sibuk} onClick={async () => {
        aturSibuk(true); aturGalat(""); aturPesan("");
        try {
          const hasil = await db().functions.invoke<{ jumlah: number; berubah: number }>("dokumen-sinkron", { body: {} });
          if (hasil.error || !hasil.data) throw new Error("Sinkron belum berhasil. Coba lagi.");
          aturPesan("Sinkron selesai. " + hasil.data.berubah + " dari " + hasil.data.jumlah + " dokumen berubah.");
          data.segarkan();
        } catch (e) { aturGalat(teksGalat(e)); }
        finally { aturSibuk(false); }
      }}><RefreshCw aria-hidden />{sibuk ? "Menyinkronkan…" : "Sinkron sekarang"}</Button>
      </div>
    </header>
    {galat && <p role="alert" className="rounded-lg bg-warning p-3 text-warning-foreground">{galat}</p>}
    {pesan && <p role="status" className="rounded-lg bg-success p-3 text-success-foreground">{pesan}</p>}
    {(baru > 0 || berubah > 0 || tanpaSop.length > 0) && <div className="flex items-start gap-2 rounded-lg bg-warning p-3 text-sm text-warning-foreground">
      <TriangleAlert aria-hidden className="size-4 shrink-0" />
      <p>
        {berubah > 0 && `${berubah} dokumen wajib berubah${baru ? " dan " : ". "}`}
        {baru > 0 && `${baru} dokumen baru belum diatur. `}
        {tanpaSop.length > 0 && <>Belum ada SOP &quot;Ikut onboarding&quot; untuk <strong>{tanpaSop.map((k) => labelKelompok[k]).join(", ")}</strong>.</>}
      </p>
    </div>}
    <DaftarHRD><TabelCK judul="Dokumen" page={page} setPage={setPage} aksi
      kolom={["Judul","Kategori","Berlaku untuk","Wajib","Onboarding","Sinkron terakhir","Status"]}
      memuat={!data.data && data.menyegarkan} menyegarkan={!!data.data && data.menyegarkan}
      pesan={data.galat && <GalatMuat galat={data.galat} coba={data.muat} />}
      cari={<Input type="search" aria-label="Cari judul" value={cari} onChange={(e) => { aturCari(e.target.value); setPage(1); }} />}
      toolbar={<>
        <ProductFilter label="Kategori" values={kategori} selected={filter} onChange={(v) => { aturFilter(v); setPage(1); }} />
        <ProductFilter label="Berlaku untuk" values={Object.values(berlakuUntuk)} selected={berlaku}
          onChange={(v) => { aturBerlaku(v); setPage(1); }} />
        <ProductFilter label="Status" values={["Baru · belum diatur","Tampil","Berubah · putuskan"]} selected={status}
          statusBaris={semua.map(statusDokumen)} onChange={(v) => { aturStatus(v); setPage(1); }} />
      </>}
      rows={semua.filter((d) => d.judul.toLowerCase().includes(cari.trim().toLowerCase()) &&
        (!filter.length || filter.includes(d.kategori)) && (!berlaku.length || berlaku.includes(ringkasanSasaran(d))) && (!status.length || status.includes(statusDokumen(d))))
        .map((d) => ({ id: d.id, sel: [
          <JudulBarisHRD key="judul" nama={d.judul} ringkas={d.kategori + " · " + waktu(d.sinkron_pada)} />,
          <span data-hrd-hanya-tabel key="kategori">{d.kategori}</span>,
          <InfoBarisHRD key="berlaku" label="Berlaku untuk">{ringkasanSasaran(d)}</InfoBarisHRD>,
          <span data-hrd-hanya-tabel key="wajib">{d.wajib ? "Wajib" : "Info"}</span>,
          <InfoBarisHRD key="orientasi" label="Onboarding">{d.ikut_onboarding ? "Ya" : "—"}</InfoBarisHRD>,
          <span data-hrd-hanya-tabel key="sinkron">{waktu(d.sinkron_pada)}</span>,
          <span data-hrd-status key="status"><Status nilai={statusDokumen(d)} /></span>],
          aksi: <Button data-hrd-aksi variant="outline" size="sm" onClick={() => aturEdit(d)}><Settings2 aria-hidden />Atur</Button> }))} /></DaftarHRD>
    {edit && <Atur dok={edit} tutup={() => aturEdit(undefined)} selesai={() => {
      aturEdit(undefined); aturPesan("Pengaturan dokumen tersimpan."); data.segarkan();
    }} />}
  </section>;
}

export default function DokumenPage() {
  return <AksesKomunikasi peran={["owner","hrd"]}><Daftar /></AksesKomunikasi>;
}
