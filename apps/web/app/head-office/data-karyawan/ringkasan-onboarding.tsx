"use client";

import { alamatDokumen, alamatKelolaKategori } from "../dokumen/alamat";
import { useState } from "react";
import { ClipboardList, UserMinus } from "lucide-react";
import { Button } from "@ssn/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@ssn/ui/components/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { komunikasi, teksGalat } from "../../_hrd/komunikasi-data";
import { catatanBacaan, type PerluPengganti, type RingkasanOnboarding } from "../../_hrd/onboarding-data";
import { KartuRingkasHariIni } from "../../central-kitchen/_bersama/kartu-ringkas-hari-ini";
import { AksiKartuRingkas, CatatanKartuRingkas, KartuRingkasBertab, TabelKartuRingkas, tanggalRingkas } from "../../central-kitchen/_bersama/kartu-ringkas-bertab";
import { Status } from "../../central-kitchen/_bersama/status";

const segmenOnboarding = [
  { kode: "lewat_5_hari", label: "lewat 5 hari", warna: "destructive" },
  { kode: "menunggu_hrd", label: "menunggu HRD", warna: "warning" },
  { kode: "menunggu_karyawan", label: "menunggu karyawan", warna: "blue" },
] as const;

const namaTab = { onboarding: "Onboarding berjalan", pengganti: "Perlu pengganti" };
const keteranganPengganti = "keluar ≤30 hari lagi atau belum ada pengganti";
const namaLokasi = (id: string, nama: string) => id === "HO" || nama.startsWith(id + "-") ? nama : id + "-" + nama;

export function RingkasanKaryawan({ onboarding, pengganti = [], jabatan, buka, segarkan }: {
  onboarding?: RingkasanOnboarding; pengganti?: PerluPengganti[]; jabatan: ReadonlyMap<string, string>; buka: (id: string) => void; segarkan: () => void;
}) {
  const [konfirmasi, setKonfirmasi] = useState<PerluPengganti>();
  const berjalan = onboarding?.berjalan ?? [];
  const memuat = !onboarding;
  const bacaanKosong = onboarding?.bacaan_kosong ?? (onboarding?.kelompok_tanpa_sop ?? []).map((kelompok) =>
    ({ kelompok, langkah: 3, nama_kategori: null }));
  const catatan = bacaanKosong.map(catatanBacaan).join(". ");
  const perluKategori = bacaanKosong.some((item) => item.nama_kategori === null);
  const keluar = pengganti.filter((k) => k.status === "Sudah keluar").length;
  const outlet = new Map<string, { nama: string; jumlah: number }>();
  for (const k of pengganti) {
    const grup = outlet.get(k.outlet_id);
    outlet.set(k.outlet_id, { nama: namaLokasi(k.outlet_id, k.outlet_nama), jumlah: (grup?.jumlah ?? 0) + 1 });
  }
  const kartuOnboarding = <KartuRingkasHariIni kunci="hrd-karyawan" judul={namaTab.onboarding} satuan="karyawan"
    ikon={<ClipboardList />} keterangan="karyawan baru" nilai={berjalan.length} kepalaSeragamHP memuat={memuat} diam={!memuat && !berjalan.length}
    segmen={segmenOnboarding.map((s) => ({ ...s, jumlah: berjalan.filter((k) => k.yang_ditunggu === s.kode).length }))}>
    <TabelKartuRingkas judul={namaTab.onboarding} kolom={["Karyawan", "Outlet", "Mulai", "Kemajuan", "Yang ditunggu"]}
      catatan={catatan && <CatatanKartuRingkas href={perluKategori ? alamatKelolaKategori : alamatDokumen}
        aksi={perluKategori ? "Atur di Kelola kategori" : "Atur di Dokumen"}>
        {catatan}
      </CatatanKartuRingkas>}
      rows={berjalan.map((k) => {
        const lokasi = namaLokasi(k.outlet_id, k.outlet);
        const mulai = tanggalRingkas(k.mulai);
        const status = <Status nilai={{ lewat_5_hari: "Lewat 5 hari", menunggu_hrd: "Menunggu HRD", menunggu_karyawan: "Menunggu karyawan" }[k.yang_ditunggu]} />;
        return {
          id: k.id, nama: k.nama, sel: [lokasi, mulai, k.jumlah + " / 7", status],
          ringkas: lokasi + " · mulai " + mulai + " · " + k.jumlah + "/" + (k.total ?? 7), bawah: status,
          aksi: <AksiKartuRingkas label={"Buka " + k.nama} jalankan={() => buka(k.id)}>Buka</AksiKartuRingkas>,
        };
      })} />
  </KartuRingkasHariIni>;
  const kartuPengganti = <KartuRingkasHariIni kunci="hrd-karyawan" judul={namaTab.pengganti} satuan="karyawan"
    ikon={<UserMinus />} keterangan={keteranganPengganti} nilai={pengganti.length}
    kepalaSeragamHP memuat={memuat} diam={!memuat && !pengganti.length} segmen={[
      { label: "sudah keluar", jumlah: keluar, warna: "muted" },
      { label: "segera keluar", jumlah: pengganti.length - keluar, warna: "warning" },
    ]}
    tambahanLegenda={outlet.size > 0 &&
      <span>{[...outlet.values()].map(({ nama, jumlah }) => nama + " " + jumlah).join(" · ")}</span>}>
    <TabelKartuRingkas judul={namaTab.pengganti} kolom={["Karyawan", "Outlet", "Jabatan", "Keluar"]}
      rows={pengganti.map((k) => {
        const lokasi = namaLokasi(k.outlet_id, k.outlet_nama);
        const peran = jabatan.get(k.id);
        const status = <Status nilai={k.status} rincian={tanggalRingkas(k.tanggal_keluar)} />;
        return {
          id: k.id, nama: k.nama, sel: [lokasi, peran ?? "—", status],
          ringkas: [lokasi, peran].filter(Boolean).join(" · "), bawah: status,
          aksi: <AksiKartuRingkas label={"Tandai tidak perlu " + k.nama} jalankan={() => setKonfirmasi(k)}>
            <span className="max-sm:hidden">Tandai tidak perlu</span><span className="sm:hidden">Tidak perlu</span>
          </AksiKartuRingkas>,
        };
      })} />
  </KartuRingkasHariIni>;
  return <>
    <KartuRingkasBertab judul="Ringkasan karyawan" kunci="ssn:hrd:tab-ringkasan-karyawan"
      acuan={{ judul: namaTab.pengganti, keterangan: keteranganPengganti }} tabs={[
      { id: "onboarding", label: namaTab.onboarding, singkat: "Onboarding", jumlah: memuat ? undefined : berjalan.length, isi: kartuOnboarding },
      { id: "pengganti", label: namaTab.pengganti, singkat: "Pengganti", jumlah: memuat ? undefined : pengganti.length, isi: kartuPengganti },
    ]} />
    {konfirmasi && <TandaiPengganti karyawan={konfirmasi} tutup={() => setKonfirmasi(undefined)} selesai={() => {
      setKonfirmasi(undefined); segarkan();
    }} />}
  </>;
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
