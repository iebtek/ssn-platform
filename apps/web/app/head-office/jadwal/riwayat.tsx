"use client";

import { useCallback, useState } from "react";
import { db } from "@ssn/db";
import { formatNumber } from "@ssn/domain";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Input } from "../../gaya/b/_ui/input";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { judulHalaman, Status, TabelCK } from "../../central-kitchen/_bersama/tabel";
import { TeksSel } from "../../central-kitchen/_bersama/tabel-dasar";
import { ikonAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { HARI_JADWAL } from "../../../../../packages/domain/src/hrd/kebutuhan-jadwal";
import { jumlahHariMasuk, versiJadwalPada, type AnggotaJadwal, type VersiJadwal } from "../../../../../packages/domain/src/hrd/jadwal";
import { periksaRPCJadwal, tanggalJadwal } from "./data";
import { TandaHari } from "./tabel-pola";

type Keadaan = { nama: string; pola: string } | null;
type Riwayat = VersiJadwal & {
  peran_penyimpan: string;
  disimpan_pada: string;
  alasan: string;
  diganti: boolean;
  perubahan: { sebelum: Keadaan; sesudah: Keadaan }[];
};
type Snapshot = VersiJadwal & { anggota: AnggotaJadwal[] };

const waktu = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const peran: Record<string, string> = { owner: "Owner", hrd: "HRD", manager: "Manager" };

async function ambilRiwayatJadwal<T>(outlet: string, versi?: number) {
  const hasil = await db().rpc("hrd_jadwal_riwayat", { p_outlet: outlet, p_versi: versi });
  periksaRPCJadwal(hasil.error);
  return hasil.data as T;
}

function rincian(perubahan: Riwayat["perubahan"][number]) {
  const { sebelum, sesudah } = perubahan;
  const masuk = (keadaan: NonNullable<Keadaan>) => HARI_JADWAL.filter((_, i) => keadaan.pola[i] === "1").join(", ") || "Libur semua";
  if (sebelum && sesudah && sebelum.nama !== sesudah.nama) {
    return (sebelum.nama || "ID belum dikenali") + " diganti " + (sesudah.nama || "ID belum dikenali") + " · " + masuk(sesudah);
  }
  if (sebelum && sesudah) return (sesudah.nama || "ID belum dikenali") + " · " + masuk(sebelum) + " → " + masuk(sesudah);
  if (sesudah) return "Tambah " + (sesudah.nama || "ID belum dikenali") + " · " + masuk(sesudah);
  return "Keluarkan " + (sebelum?.nama || "ID belum dikenali");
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
        orang.nama || orang.id,
        ...[...orang.pola].map((nilai, h) => <TandaHari key={h} nilai={nilai} />),
        formatNumber(jumlahHariMasuk(orang.pola)),
      ] }))} />
    {versi.perubahan.length > 0 && <ul className="list-disc space-y-1 pl-4 text-sm">
      {versi.perubahan.map((perubahan, i) => <li key={i}>{rincian(perubahan)}</li>)}
    </ul>}
  </>;
}

export function RiwayatJadwal({ outlet, nama, hariIni, kembali }: {
  outlet: string;
  nama: string;
  hariIni: string;
  kembali: () => void;
}) {
  const ambil = useCallback(() => ambilRiwayatJadwal<Riwayat[]>(outlet), [outlet]);
  const hasil = useMuatDaftar(ambil);
  const [cari, aturCari] = useState("");
  const [halaman, aturHalaman] = useState(1);
  const [versi, lihat] = useState<Riwayat>();
  const daftar = hasil.data ?? [];
  const aktif = versiJadwalPada(daftar, hariIni);
  return <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
    <KembaliInduk judul="Jadwal" href="/head-office/jadwal/" kembali={kembali} />
    <h1 className={judulHalaman}>Riwayat versi jadwal</h1>
    <p className="text-sm text-muted-foreground">{outlet} · {nama}</p>
    {hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.segarkan} ulangGalatBiasa />}
    <TabelCK judul="Riwayat versi" kolom={["Berlaku mulai", "Status", "Disimpan oleh", "Pada", "Perubahan", "Alasan"]}
      kosong={{ judul: "Belum ada versi jadwal", catatan: "Versi akan muncul setelah jadwal disimpan.",
        reset: !!cari.trim() && (() => { aturCari(""); aturHalaman(1); }) }}
      aksi memuat={hasil.menyegarkan} toolbar={null} page={halaman} setPage={aturHalaman}
      cari={<Input type="search" aria-label="Cari perubahan" placeholder="Cari perubahan" value={cari}
        onChange={(e) => { aturCari(e.target.value); aturHalaman(1); }} />}
      rows={daftar.filter((baris) => [baris.alasan, peran[baris.peran_penyimpan], ...baris.perubahan.map(rincian)]
        .some((teks) => teks?.toLowerCase().includes(cari.trim().toLowerCase())))
        .map((baris) => {
          const label = tanggalJadwal(baris.berlaku_mulai);
          const status = baris.diganti ? "Diganti" : aktif?.id === baris.id ? "Aktif"
            : baris.berlaku_mulai > hariIni ? "Direncanakan" : "Berakhir";
          const perubahan = baris.perubahan.map(rincian).join(" · ") || "Pola sama";
          return { id: String(baris.id), sel: [
            label, <Status key="status" nilai={status} />, peran[baris.peran_penyimpan] ?? baris.peran_penyimpan,
            waktu.format(new Date(baris.disimpan_pada)),
            <TeksSel key="perubahan" bukaSaatDiketuk>{perubahan}</TeksSel>,
            <TeksSel key="alasan" bukaSaatDiketuk>{baris.alasan}</TeksSel>,
          ], aksi: <AksiBaris nama={label} jumlahMaks={1} tindakan={[{
            nama: "Lihat versi", ikon: ikonAksi.lihat, jalankan: () => lihat(baris),
          }]} /> };
        })} />
    {versi && <Dialog open onOpenChange={(buka) => { if (!buka) lihat(undefined); }}>
      <DialogContent className="max-h-[85dvh] min-w-0 overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Versi {tanggalJadwal(versi.berlaku_mulai)}</DialogTitle>
          <DialogDescription>{versi.alasan}</DialogDescription>
        </DialogHeader>
        <VersiJadwalBaca outlet={outlet} versi={versi} />
      </DialogContent>
    </Dialog>}
  </section>;
}
