"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ClipboardList, Clock, Eye, TriangleAlert, UserMinus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { komunikasi, teksGalat } from "../../_hrd/komunikasi-data";
import { labelKelompok, tanggalOnboarding, type PerluPengganti, type RingkasanOnboarding } from "../../_hrd/onboarding-data";
import { formatTanggal } from "../../central-kitchen/_bersama/isian";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../central-kitchen/_bersama/tabel-dasar";

const segmenOnboarding = [
  { kode: "lewat_5_hari", label: "lewat 5 hari", warna: "destructive" },
  { kode: "menunggu_hrd", label: "menunggu HRD", warna: "warning" },
  { kode: "menunggu_karyawan", label: "menunggu karyawan", warna: "blue" },
] as const;

const namaTab = { onboarding: "Onboarding berjalan", pengganti: "Perlu pengganti" };
const tabHP = { onboarding: "Onboarding", pengganti: "Pengganti" };
type Tab = keyof typeof namaTab;
const kunciTab = "ssn:hrd:tab-ringkasan-karyawan";
const tanpaLangganan = () => () => {};
const tabAwal = (): Tab => "onboarding";
function tabTersimpan(): Tab {
  try { return localStorage.getItem(kunciTab) === "pengganti" ? "pengganti" : "onboarding"; }
  catch { return tabAwal(); }
}

function Lencana({ nilai, nada }: { nilai: string; nada: "merah" | "kuning" | "biru" | "abu" }) {
  const warna = {
    merah: "bg-destructive/10 text-[color-mix(in_srgb,var(--destructive)_65%,var(--foreground))]",
    kuning: "bg-warning text-warning-foreground",
    biru: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
    abu: "bg-muted text-muted-foreground",
  };
  const Ikon = nada === "merah" ? TriangleAlert : Clock;
  return <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium " + warna[nada]}>
    <Ikon aria-hidden className="size-3" />{nilai}
  </span>;
}

function RincianRingkasan({ judul, kolom, rows }: {
  judul: string; kolom: string[];
  rows: { id: string; nama: string; ringkas: string; sel: ReactNode[]; status: ReactNode; aksi: ReactNode }[];
}) {
  return <>
    <div className="hidden max-h-[238px] overflow-auto overscroll-contain rounded-lg border bg-card md:block [&>[data-slot=table-container]]:overflow-visible">
      <Table aria-label={judul}>
        <TableHeader className="sticky top-0 z-10 bg-muted"><TableRow>
          {["Karyawan", ...kolom, "Aksi"].map((label) => <TableHead key={label} scope="col" className={label === "Aksi" ? "text-right" : undefined}>{label}</TableHead>)}
        </TableRow></TableHeader>
        <TableBody>{rows.map((row) => <TableRow key={row.id}>
          <TableCell className="font-medium">{row.nama}</TableCell>
          {row.sel.map((sel, i) => <TableCell key={kolom[i]}>{sel}</TableCell>)}
          <TableCell>{row.status}</TableCell><TableCell className="text-right">{row.aksi}</TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </div>
    <ul aria-label={judul} className="max-h-[290px] divide-y overflow-y-auto overscroll-contain rounded-lg border bg-card px-3 md:hidden">
      {rows.map((row) => <li key={row.id} className="grid gap-1 py-2">
        <strong className="text-sm">{row.nama}</strong>
        <p className="text-xs text-muted-foreground">{row.ringkas}</p>
        <div className="flex flex-wrap items-center justify-between gap-1">{row.status}{row.aksi}</div>
      </li>)}
    </ul>
  </>;
}

export function RingkasanKaryawan({ onboarding, pengganti, jabatan, buka, segarkan }: {
  onboarding: RingkasanOnboarding; pengganti: PerluPengganti[]; jabatan: ReadonlyMap<string, string>; buka: (id: string) => void; segarkan: () => void;
}) {
  const id = useId();
  const tabLokal = useSyncExternalStore(tanpaLangganan, tabTersimpan, tabAwal);
  const [pilihan, pilih] = useState<Tab>();
  const tab = pilihan ?? tabLokal;
  const [konfirmasi, setKonfirmasi] = useState<PerluPengganti>();
  const { berjalan, kelompok_tanpa_sop } = onboarding;
  const keluar = pengganti.filter((k) => k.status === "Sudah keluar").length;
  const outlet = new Map<string, { nama: string; jumlah: number }>();
  for (const k of pengganti) {
    const grup = outlet.get(k.outlet_id);
    outlet.set(k.outlet_id, { nama: k.outlet_nama.startsWith(k.outlet_id + "-") ? k.outlet_nama : k.outlet_id + "-" + k.outlet_nama, jumlah: (grup?.jumlah ?? 0) + 1 });
  }
  const namaLokasi = (id: string, nama: string) => nama.startsWith(id + "-") ? nama : id + "-" + nama;
  function aturTab(nilai: Tab) {
    pilih(nilai);
    try { localStorage.setItem(kunciTab, nilai); } catch {}
  }
  function pindah(e: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const berikut = e.key === "Home" || (e.key !== "End" && tab === "pengganti") ? "onboarding" : "pengganti";
    aturTab(berikut);
    document.getElementById(id + berikut)?.focus();
  }
  return <section aria-label="Ringkasan karyawan" className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-md">
    <div role="tablist" aria-label="Ringkasan karyawan" className="flex gap-1 border-b px-2 pt-1 sm:px-4">
      {(["onboarding", "pengganti"] as const).map((k) => <button type="button" role="tab" key={k}
        id={id + k} aria-controls={id + "panel"} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1}
        onClick={() => aturTab(k)} onKeyDown={pindah}
        className={"inline-flex min-h-11 items-center gap-1.5 border-b-2 px-2 text-sm font-semibold sm:px-3 " +
          (tab === k ? "border-primary" : "border-transparent text-muted-foreground")}>
        <span className="sm:hidden">{tabHP[k]}</span><span className="max-sm:hidden">{namaTab[k]}</span> <span className={"rounded-full px-2 py-0.5 text-xs tabular-nums " +
          (tab === k ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          {k === "onboarding" ? berjalan.length : pengganti.length}
        </span>
      </button>)}
    </div>
    <div id={id + "panel"} role="tabpanel" aria-labelledby={id + tab}
      className="[&>[data-slot=card]]:rounded-none [&>[data-slot=card]]:border-0 [&>[data-slot=card]]:shadow-none">
      <KartuRingkasHariIni kunci="hrd-karyawan" judul={namaTab[tab]} satuan="karyawan"
        ikon={tab === "onboarding" ? <ClipboardList /> : <UserMinus />}
        keterangan={tab === "onboarding" ? "karyawan baru" : "keluar ≤30 hari lagi atau belum ada pengganti"}
        nilai={tab === "onboarding" ? berjalan.length : pengganti.length}
        segmen={tab === "onboarding" ? segmenOnboarding.map((s) => ({
          ...s, jumlah: berjalan.filter((k) => k.yang_ditunggu === s.kode).length,
        })) : [
          { label: "sudah keluar", jumlah: keluar, warna: "muted" },
          { label: "segera keluar", jumlah: pengganti.length - keluar, warna: "warning" },
        ]}
        tambahanLegenda={tab === "pengganti" && outlet.size > 0 &&
          <span>{[...outlet.values()].map(({ nama, jumlah }) => nama + " " + jumlah).join(" · ")}</span>}
        diam={tab === "onboarding" ? !berjalan.length : !pengganti.length}>
        {tab === "onboarding" ? <RincianRingkasan judul={namaTab.onboarding} kolom={["Outlet", "Mulai", "Kemajuan", "Yang ditunggu"]}
          rows={berjalan.map((k) => ({
            id: k.id, nama: k.nama, ringkas: namaLokasi(k.outlet_id, k.outlet) + " · mulai " + tanggalOnboarding.format(new Date(k.mulai)) + " · " + k.jumlah + "/7",
            sel: [namaLokasi(k.outlet_id, k.outlet), tanggalOnboarding.format(new Date(k.mulai)), k.jumlah + " / 7"],
            status: <Lencana nilai={{
              lewat_5_hari: "Lewat 5 hari", menunggu_hrd: "Menunggu HRD", menunggu_karyawan: "Menunggu karyawan",
            }[k.yang_ditunggu]} nada={k.yang_ditunggu === "lewat_5_hari" ? "merah" : k.yang_ditunggu === "menunggu_hrd" ? "kuning" : "biru"} />,
            aksi: <Button variant="outline" size="sm" aria-label={"Buka " + k.nama}
              onClick={() => buka(k.id)}><Eye aria-hidden />Buka</Button>,
          }))} /> :
          <RincianRingkasan judul={namaTab.pengganti} kolom={["Outlet", "Jabatan", "Keluar"]}
            rows={pengganti.map((k) => ({
              id: k.id, nama: k.nama, ringkas: [namaLokasi(k.outlet_id, k.outlet_nama), jabatan.get(k.id)].filter(Boolean).join(" · "),
              sel: [namaLokasi(k.outlet_id, k.outlet_nama), jabatan.get(k.id) ?? "—"],
              status: <Lencana nilai={k.status + " · " + formatTanggal(k.tanggal_keluar)} nada={k.status === "Segera keluar" ? "kuning" : "abu"} />,
              aksi: <Button variant="outline" size="sm" aria-label={"Tandai tidak perlu " + k.nama}
                onClick={() => setKonfirmasi(k)}><span className="max-sm:hidden">Tandai tidak perlu</span><span className="sm:hidden">Tidak perlu</span></Button>,
            }))} />}
      </KartuRingkasHariIni>
      {tab === "onboarding" && kelompok_tanpa_sop.length > 0 && <div className="grid gap-2 px-4 pb-3">
        {kelompok_tanpa_sop.map((kelompok) => <p key={kelompok} className="rounded-md bg-warning p-2 text-xs text-warning-foreground">
          Belum ada SOP &quot;Ikut onboarding&quot; untuk {labelKelompok[kelompok]} · <Link href="/head-office/dokumen/" className="underline">Atur di Dokumen</Link>
        </p>)}
      </div>}
      {tab === "pengganti" && !pengganti.length && <p className="px-4 pb-3 text-sm text-success-foreground">Semua posisi sudah ada penggantinya</p>}
    </div>
    {konfirmasi && <TandaiPengganti karyawan={konfirmasi} tutup={() => setKonfirmasi(undefined)} selesai={() => {
      setKonfirmasi(undefined); segarkan();
    }} />}
  </section>;
}

function TandaiPengganti({ karyawan, tutup, selesai }: { karyawan: PerluPengganti; tutup: () => void; selesai: () => void }) {
  const [alasan, aturAlasan] = useState("");
  const [sibuk, aturSibuk] = useState(false);
  const [galat, aturGalat] = useState("");
  return <Dialog open onOpenChange={(buka) => { if (!buka && !sibuk) tutup(); }}>
    <DialogContent showCloseButton={false} className="max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none">
      <DialogTitle>Tandai tidak perlu pengganti?</DialogTitle>
      <DialogDescription>Posisi {karyawan.nama} ({karyawan.outlet_nama}) tidak akan dicarikan pengganti, jadi namanya keluar dari daftar Perlu pengganti. Keputusan ini tercatat di Riwayat karyawan.</DialogDescription>
      <label className="grid gap-2 text-sm font-medium">Alasan (opsional)<Textarea value={alasan}
        onChange={(e) => aturAlasan(e.target.value)} placeholder="Contoh: posisi digabung" /></label>
      {galat && <p role="alert" className="rounded-md bg-warning p-3 text-warning-foreground">{galat}</p>}
      <DialogFooter className="max-sm:grid max-sm:grid-cols-2">
        <Button variant="outline" disabled={sibuk} onClick={tutup}>Batal</Button>
        <Button disabled={sibuk} onClick={async () => {
          aturSibuk(true); aturGalat("");
          try { await komunikasi("hrd_tandai_tidak_perlu_pengganti", { id: karyawan.id, alasan }); selesai(); }
          catch (e) { aturGalat(teksGalat(e)); }
          finally { aturSibuk(false); }
        }}>Tandai tidak perlu</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
