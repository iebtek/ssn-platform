"use client";

import { useCallback, useRef, useState } from "react";
import { Ban, Copy, Info, X } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@ssn/ui/components/alert-dialog";
import { db } from "@ssn/db";
import { formatNamaOrang, formatNumber } from "@ssn/domain";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { Field, FieldLabel } from "../../gaya/b/_ui/field";
import { AksiBaris, type TindakanBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { galat, KembaliInduk, PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { HARI_JADWAL } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { jumlahHariMasuk, type AnggotaJadwal, type VersiJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { batalkanJadwal, periksaRPCJadwal, tanggalJadwal } from "./data";
import { TandaHari } from "./tabel-pola";

type Keadaan = { nama: string; pola: string } | null;
export type Riwayat = VersiJadwal & {
  peran_penyimpan: string;
  disimpan_pada: string;
  alasan: string;
  status: "Aktif" | "Direncanakan" | "Dibatalkan" | "Diganti" | "Berakhir";
  revisi: number;
  dibatalkan_pada: string | null;
  peran_pembatal: string | null;
  alasan_pembatalan: string | null;
  perubahan: { sebelum: Keadaan; sesudah: Keadaan }[];
};
export type Snapshot = VersiJadwal & { anggota: AnggotaJadwal[] };

const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const peran: Record<string, string> = { owner: "Owner", hrd: "HRD", manager: "Manager" };

export async function ambilRiwayatJadwal<T>(outlet: string, versi?: number) {
  const hasil = await db().rpc("hrd_jadwal_riwayat", { p_outlet: outlet, p_versi: versi });
  periksaRPCJadwal(hasil.error);
  return hasil.data as T;
}

function rincian(perubahan: Riwayat["perubahan"][number], formatNama = formatNamaOrang) {
  const { sebelum, sesudah } = perubahan;
  const masuk = (keadaan: NonNullable<Keadaan>) => HARI_JADWAL.filter((_, i) => keadaan.pola[i] === "1").join(", ") || "Libur semua";
  if (sebelum && sesudah && sebelum.nama !== sesudah.nama) {
    return (formatNama(sebelum.nama) || "ID belum dikenali") + " diganti " + (formatNama(sesudah.nama) || "ID belum dikenali") + " · " + masuk(sesudah);
  }
  if (sebelum && sesudah) return (formatNama(sesudah.nama) || "ID belum dikenali") + " · " + masuk(sebelum) + " → " + masuk(sesudah);
  if (sesudah) return "Tambah " + (formatNama(sesudah.nama) || "ID belum dikenali") + " · " + masuk(sesudah);
  return "Keluarkan " + (formatNama(sebelum?.nama ?? "") || "ID belum dikenali");
}

function VersiJadwalBaca({ outlet, versi }: { outlet: string; versi: Riwayat }) {
  const ambil = useCallback(() => ambilRiwayatJadwal<Snapshot | null>(outlet, versi.id), [outlet, versi.id]);
  const hasil = useMuatDaftar(ambil);
  const [halaman, aturHalaman] = useState(1);
  return <>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    <TabelCK judul="Snapshot versi jadwal" kolom={["Nama", ...HARI_JADWAL, "Hari"]} kolomAngka={["Hari"]}
      memuat={hasil.menyegarkan} page={halaman} setPage={aturHalaman} toolbar={null}
      kosong={{ judul: "Tidak ada anggota di versi ini", catatan: "Versi tersimpan dengan daftar anggota kosong." }}
      rows={(hasil.data?.anggota ?? []).map((orang, i) => ({ id: String(i), sel: [
        formatNamaOrang(orang.nama || "") || orang.id,
        ...[...orang.pola].map((nilai, h) => <TandaHari key={h} nilai={nilai} />),
        formatNumber(jumlahHariMasuk(orang.pola)),
      ] }))} />
    {versi.perubahan.length > 0 && <ul className="max-h-32 shrink-0 list-disc space-y-1 overflow-y-auto pl-4 text-sm">
      {versi.perubahan.map((perubahan, i) => <li key={i}>{rincian(perubahan)}</li>)}
    </ul>}
  </>;
}

function hariSebelum(tanggal: string) {
  return new Date(Date.parse(tanggal + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10);
}

function dampakPembatalan(target: Riwayat, daftar: Riwayat[]) {
  const sah = daftar.filter(({ status }) => status !== "Diganti" && status !== "Dibatalkan");
  const pendahulu = sah.find((baris) => baris.berlaku_mulai < target.berlaku_mulai);
  const berikut = sah.filter((baris) => baris.berlaku_mulai > target.berlaku_mulai).at(-1);
  const rentang = berikut ? tanggalJadwal(target.berlaku_mulai) + "–" + tanggalJadwal(hariSebelum(berikut.berlaku_mulai))
    : "mulai " + tanggalJadwal(target.berlaku_mulai);
  const dampak = pendahulu
    ? "Versi #" + pendahulu.id + " melanjutkan jadwal " + rentang + "."
    : "Belum ada jadwal " + rentang + ". Beranda HRD akan menampilkan peringatan.";
  return {
    teks: dampak + (berikut ? " Versi #" + berikut.id + " berlaku mulai " + tanggalJadwal(berikut.berlaku_mulai) + "." : ""),
    celah: !pendahulu,
    adaDiganti: daftar.some((baris) => baris.status === "Diganti" && baris.berlaku_mulai === target.berlaku_mulai),
  };
}

export function RiwayatJadwal({ outlet, nama, hariIni, edit, kembali, buatDraf, sesudahBatal }: {
  outlet: string;
  nama: string;
  hariIni: string;
  edit: boolean;
  kembali: () => void;
  buatDraf: (versi: Riwayat) => void;
  sesudahBatal: () => void;
}) {
  const ambil = useCallback(() => ambilRiwayatJadwal<Riwayat[]>(outlet), [outlet]);
  const hasil = useMuatDaftar(ambil);
  const [cari, aturCari] = useState("");
  const [halaman, aturHalaman] = useState(1);
  const [versi, lihat] = useState<Riwayat>();
  const daftar = hasil.data ?? [];
  const [batal, aturBatal] = useState<{ versi: Riwayat; dampak: ReturnType<typeof dampakPembatalan>; pemicu: HTMLElement | null }>();
  const [alasan, aturAlasan] = useState("");
  const [gagal, aturGagal] = useState("");
  const [pesan, aturPesan] = useState("");
  const [sibuk, aturSibuk] = useState(false);
  const kembaliDialog = useRef<HTMLButtonElement>(null);
  const mulai = useRef(false);

  async function konfirmasi() {
    if (!batal || mulai.current || !alasan.trim()) return;
    mulai.current = true;
    aturSibuk(true);
    aturGagal("");
    try {
      await batalkanJadwal(outlet, batal.versi.id, batal.versi.revisi, alasan.trim());
      aturBatal(undefined);
      aturPesan("Rencana versi #" + batal.versi.id + " dibatalkan. " + batal.dampak.teks);
      hasil.segarkan();
      sesudahBatal();
    } catch (error) {
      aturGagal(galat(error));
      hasil.segarkan();
    } finally {
      mulai.current = false;
      aturSibuk(false);
    }
  }
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul="Jadwal" href="/head-office/jadwal/" kembali={kembali} />
    <h1 className={judulHalaman}>Riwayat versi jadwal</h1>
    <p className="text-sm text-muted-foreground">{outlet} · {nama} · {tanggalJadwal(hariIni)} WIB</p>
    {pesan && <PesanInduk>{pesan}</PesanInduk>}
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    <TabelCK judul="Riwayat versi" kolom={["Berlaku mulai", "Disimpan oleh", "Pada", "Perubahan", "Alasan", "Status"]}
      kosong={{ judul: "Belum ada versi jadwal", catatan: "Versi akan muncul setelah jadwal disimpan.",
        reset: !!cari.trim() && (() => { aturCari(""); aturHalaman(1); }) }}
      aksi memuat={hasil.menyegarkan} toolbar={null} page={halaman} setPage={aturHalaman}
      cari={<Input type="search" aria-label="Cari perubahan" placeholder="Cari perubahan" value={cari}
        onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
      rows={daftar.filter((baris) => [baris.alasan, baris.alasan_pembatalan ?? "", String(baris.id), baris.status, peran[baris.peran_penyimpan], ...baris.perubahan.map((p) => rincian(p, (nama) => nama))]
        .some((teks) => teks?.toLowerCase().includes(cari.trim().toLowerCase())))
        .map((baris) => {
          const label = tanggalJadwal(baris.berlaku_mulai);
          const { status } = baris;
          const tindakan: TindakanBaris[] = [{ nama: "Lihat versi", ikon: ikonAksi.lihat, jalankan: () => lihat(baris) }];
          if (edit && status === "Direncanakan") tindakan.push({
            nama: "Batalkan rencana", ikon: Ban, jalankan: () => {
              aturPesan("");
              aturAlasan("");
              aturGagal("");
              aturBatal({ versi: baris, dampak: dampakPembatalan(baris, daftar),
                pemicu: document.activeElement instanceof HTMLElement ? document.activeElement : null });
            },
          });
          if (edit && (status === "Aktif" || status === "Diganti" || status === "Berakhir")) tindakan.push({
            nama: status === "Aktif" ? "Buat revisi" : "Salin sebagai versi baru",
            ikon: status === "Aktif" ? ikonAksi.ubah : Copy, jalankan: () => buatDraf(baris),
          });
          const perubahan = baris.perubahan.map((p) => rincian(p)).join(" · ") || "Pola sama";
          return { id: String(baris.id), sel: [
            <div key="tanggal">{label}<span className="block text-xs text-muted-foreground">Versi #{baris.id}</span></div>,
            peran[baris.peran_penyimpan] ?? baris.peran_penyimpan,
            waktu.format(new Date(baris.disimpan_pada)),
            <TeksSel key="perubahan" bukaSaatDiketuk>{perubahan}</TeksSel>,
            <TeksSel key="alasan" bukaSaatDiketuk>{baris.alasan}</TeksSel>,
            <Status key="status" nilai={status} varian={status === "Dibatalkan" ? "Void" : undefined} />,
          ], aksi: <AksiBaris nama={label + " versi #" + baris.id} jumlahMaks={2} tindakan={tindakan} /> };
        })} />
    {versi && <Dialog open onOpenChange={(buka) => { if (!buka) lihat(undefined); }}>
      <DialogContent className="flex max-h-[85dvh] min-w-0 flex-col overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Versi #{versi.id} · {tanggalJadwal(versi.berlaku_mulai)}</DialogTitle>
          <DialogDescription>{versi.alasan}</DialogDescription>
        </DialogHeader>
        {versi.dibatalkan_pada && <PesanInduk menunggu>
          Dibatalkan oleh {peran[versi.peran_pembatal ?? ""]} · {waktu.format(new Date(versi.dibatalkan_pada))} WIB.
          {" Alasan: " + versi.alasan_pembatalan}
        </PesanInduk>}
        <VersiJadwalBaca outlet={outlet} versi={versi} />
      </DialogContent>
    </Dialog>}
    {batal && <AlertDialog open onOpenChange={(buka) => { if (!buka && !sibuk) aturBatal(undefined); }}>
      <AlertDialogContent showCloseButton={!sibuk} className="max-h-[85dvh] overflow-y-auto"
        onOpenAutoFocus={(event) => { event.preventDefault(); kembaliDialog.current?.focus(); }}
        onCloseAutoFocus={(event) => { event.preventDefault(); batal.pemicu?.focus(); }}>
        <AlertDialogHeader className="text-left">
          <AlertDialogTitle>Batalkan rencana {tanggalJadwal(batal.versi.berlaku_mulai)}?</AlertDialogTitle>
          <AlertDialogDescription>{outlet} · {nama} · Versi #{batal.versi.id}</AlertDialogDescription>
        </AlertDialogHeader>
        {batal.dampak.celah ? <PesanInduk menunggu>{batal.dampak.teks}</PesanInduk>
          : <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />{batal.dampak.teks}
          </p>}
        {batal.dampak.adaDiganti && <p className="text-sm text-muted-foreground">
          Versi Diganti pada tanggal ini tetap tersimpan dan tidak berlaku kembali.
        </p>}
        <Field>
          <FieldLabel htmlFor="alasan-batal-jadwal">Alasan pembatalan (wajib)</FieldLabel>
          <Textarea id="alasan-batal-jadwal" placeholder="Contoh: Jelaskan alasan pembatalan…" required rows={3} maxLength={240}
            value={alasan} onChange={(event) => aturAlasan(event.target.value)} disabled={sibuk} />
        </Field>
        {gagal && <PesanInduk gagal>{gagal}</PesanInduk>}
        <AlertDialogFooter className="grid grid-cols-2 sm:flex">
          <AlertDialogCancel ref={kembaliDialog} disabled={sibuk} className="min-h-11">
            <X aria-hidden />Kembali
          </AlertDialogCancel>
          <Button type="button" variant="destructive" className="min-h-11 whitespace-normal"
            onClick={() => void konfirmasi()} disabled={sibuk || !alasan.trim()}>
            <Ban aria-hidden />Batalkan rencana
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>}
  </section>;
}
