"use client";

import { useState } from "react";
import { Input } from "@ssn/ui/components/input";
import { ToggleGroup, ToggleGroupItem } from "@ssn/ui/components/toggle-group";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../gaya/b/_ui/dialog";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { AksiBaris } from "../../central-kitchen/_bersama/aksi-baris";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { formatRupiah, formatTanggal } from "../../central-kitchen/_bersama/isian";
import { InputAngka } from "../../central-kitchen/_bersama/input-angka";
import { PesanInduk } from "../../central-kitchen/_bersama/induk";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { PilihTanggal } from "../../central-kitchen/_bersama/pilih-tanggal";
import { Status } from "../../central-kitchen/_bersama/tabel";
import { ikonAksi, TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { angkaLokal, bacaAngka } from "./data";
import { bacaJamKerja, simpanJamKerja, type JamKerjaOutlet, type ModeLembur, type VersiJamKerja } from "./jam-kerja-data";
import { TabelJadwal, type LayarTab, type PesanJadwal } from "./tabel-jadwal";

const NOMINAL = { per_hari: "Nominal lembur per hari", per_jam: "Nominal lembur per jam" };
const SATUAN = { per_hari: "hari", per_jam: "jam" };
const BATAS_ANGKA = [
  ["toleransi_telat_menit", "Toleransi telat (menit)"],
  ["batas_pulang_cepat_menit", "Batas pulang cepat (menit)"],
] as const;
const jamTampil = (nilai: string) => nilai.slice(0, 5).replace(":", ".");
const labelOutlet = ({ id, nama }: JamKerjaOutlet) => id + " · " + nama;

type Baris = { outlet: JamKerjaOutlet; versi: VersiJamKerja | null; mendatang: boolean };

function DialogJamKerja({ baris, hariIni, tutup, selesai }: {
  baris: Baris; hariIni: string; tutup: () => void; selesai: (tanggal: string) => void;
}) {
  const { outlet, versi, mendatang } = baris;
  const [drafAwal] = useState(() => ({
    berlaku_mulai: mendatang && versi ? versi.berlaku_mulai : hariIni,
    jam_masuk: versi?.jam_masuk.slice(0, 5) ?? "",
    jam_pulang: versi?.jam_pulang.slice(0, 5) ?? "",
    toleransi_telat_menit: versi ? angkaLokal(versi.toleransi_telat_menit) : "",
    batas_pulang_cepat_menit: versi ? angkaLokal(versi.batas_pulang_cepat_menit) : "",
    mode_lembur: versi?.mode_lembur ?? "per_hari" as ModeLembur,
    nominal_lembur: versi ? angkaLokal(versi.nominal_lembur) : "",
    alasan: "",
  }));
  const [draf, aturDraf] = useState(drafAwal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const { batal, dialog } = useBatalUbah();
  const tanggalMundur = !!draf.berlaku_mulai && draf.berlaku_mulai < hariIni;
  const target = [outlet.aktif, ...outlet.mendatang].find((item) => item?.berlaku_mulai === draf.berlaku_mulai);

  function ubah<K extends keyof typeof draf>(kunci: K, nilai: typeof draf[K]) {
    aturDraf((lama) => ({ ...lama, [kunci]: nilai }));
    if (galat) setGalat("");
  }

  function mintaTutup() {
    if (!sibuk) batal(JSON.stringify(draf) !== JSON.stringify(drafAwal), tutup);
  }

  async function simpan() {
    if (!draf.berlaku_mulai || tanggalMundur) return;
    setSibuk(true);
    setGalat("");
    try {
      if (!draf.jam_masuk || !draf.jam_pulang) throw new Error("Isi jam masuk dan jam pulang.");
      if (draf.jam_pulang <= draf.jam_masuk) throw new Error("Jam pulang harus setelah jam masuk pada hari yang sama.");
      await simpanJamKerja({
        ...draf, outlet_id: outlet.id, revisi: target?.diubah_pada ?? null, alasan: draf.alasan.trim(),
        toleransi_telat_menit: bacaAngka(draf.toleransi_telat_menit, "toleransi telat", 0, 1439),
        batas_pulang_cepat_menit: bacaAngka(draf.batas_pulang_cepat_menit, "batas pulang cepat", 0, 1439),
        nominal_lembur: bacaAngka(draf.nominal_lembur, "nominal lembur", 0, 2147483647),
      });
      selesai(draf.berlaku_mulai);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Jam kerja belum bisa disimpan.");
    } finally {
      setSibuk(false);
    }
  }

  return <>
    <Dialog open onOpenChange={(buka) => { if (!buka) mintaTutup(); }}>
      <DialogContent showCloseButton={false} className="max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden">
        <DialogHeader className="border-b pb-4 text-left">
          <DialogTitle>{versi ? "Ubah jam kerja" : "Atur jam kerja"} · {labelOutlet(outlet)}</DialogTitle>
          <DialogDescription>Absensi memakai jam kerja yang berlaku pada tanggal absen.</DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 gap-4 overflow-y-auto">
          <div className="grid gap-1 text-sm">
            <label htmlFor="jam-kerja-berlaku">Berlaku mulai (hari ini/nanti)</label>
            <PilihTanggal id="jam-kerja-berlaku" nilai={draf.berlaku_mulai} disabled={sibuk}
              ubah={(nilai) => ubah("berlaku_mulai", nilai)} />
            {tanggalMundur && <PesanInduk gagal>Tanggal berlaku paling awal adalah hari ini.</PesanInduk>}
            {target && target.berlaku_mulai !== versi?.berlaku_mulai
              && <p className="text-muted-foreground">Sudah ada jadwal pada tanggal ini. Menyimpan akan memperbaruinya.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm">Jam masuk
              <Input type="time" value={draf.jam_masuk} disabled={sibuk} onChange={(e) => ubah("jam_masuk", e.target.value)} />
            </label>
            <label className="grid gap-1 text-sm">Jam pulang
              <Input type="time" value={draf.jam_pulang} disabled={sibuk} onChange={(e) => ubah("jam_pulang", e.target.value)} />
            </label>
            {BATAS_ANGKA.map(([kunci, label]) => <label key={kunci} className="grid gap-1 text-sm">{label}
              <InputAngka value={draf[kunci]} disabled={sibuk} desimal={0} ubah={(nilai) => ubah(kunci, nilai)} />
            </label>)}
          </div>
          <div className="grid gap-2 text-sm">
            <span className="font-medium">Lembur dihitung</span>
            <ToggleGroup type="single" variant="outline" aria-label="Lembur dihitung" disabled={sibuk}
              value={draf.mode_lembur} className="w-full" onValueChange={(nilai) => {
                if (nilai === "per_jam" || nilai === "per_hari") ubah("mode_lembur", nilai);
              }}>
              <ToggleGroupItem value="per_hari" className="h-auto flex-1 whitespace-normal py-2">Per hari (nominal tetap)</ToggleGroupItem>
              <ToggleGroupItem value="per_jam" className="h-auto flex-1 whitespace-normal py-2">Per jam (dihitung per menit)</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <label className="grid gap-1 text-sm">{NOMINAL[draf.mode_lembur]}
            <InputAngka value={draf.nominal_lembur ? "Rp" + draf.nominal_lembur : ""} disabled={sibuk} uang desimal={0}
              ubah={(nilai) => ubah("nominal_lembur", nilai)} />
          </label>
          <label className="grid gap-1 text-sm">Alasan perubahan
            <Textarea rows={2} maxLength={480} value={draf.alasan} disabled={sibuk}
              onChange={(e) => ubah("alasan", e.target.value)} />
          </label>
          {galat && <PesanInduk gagal>{galat}</PesanInduk>}
        </div>
        <DialogFooter className="border-t pt-4 max-sm:grid max-sm:grid-cols-2">
          <TombolAksi aksi="batal" onClick={mintaTutup} disabled={sibuk}>Batal</TombolAksi>
          <TombolAksi aksi="simpan" utama disabled={sibuk || !draf.alasan.trim() || tanggalMundur}
            onClick={() => void simpan()}>Simpan</TombolAksi>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {dialog}
  </>;
}

export function JamKerja(layar: LayarTab) {
  const hasil = useMuatDaftar(bacaJamKerja);
  const [edit, setEdit] = useState<Baris>();
  const [pesan, setPesan] = useState<PesanJadwal>();
  const data = hasil.data;
  const rows = (data?.outlet ?? []).flatMap((outlet) => [
    { outlet, versi: outlet.aktif, mendatang: false },
    ...outlet.mendatang.map((versi) => ({ outlet, versi, mendatang: true })),
  ]);

  return <>
    <TabelJadwal layar={layar} pesan={pesan} tabel={{
      judul: "Jam kerja per Outlet",
      kolom: ["Outlet", "Status", "Berlaku mulai", "Jam masuk", "Jam pulang", "Toleransi telat", "Batas pulang cepat", "Lembur"],
      kolomAngka: ["Toleransi telat", "Batas pulang cepat", "Lembur"],
      toolbar: null,
      aksi: data?.boleh_ubah,
      memuat: !data && hasil.menyegarkan,
      pesan: hasil.galat && <GalatMuat galat={hasil.galat} coba={hasil.muat} ulangGalatBiasa />,
      kosong: { judul: "Belum ada Outlet", catatan: "Jam kerja akan muncul setelah Outlet tercatat." },
      rows: rows.map((row) => {
        const { outlet, versi, mendatang } = row;
        return {
          id: outlet.id + (mendatang ? "-" + versi?.berlaku_mulai : ""),
          sel: [
            labelOutlet(outlet),
            versi ? (mendatang ? <Status key="status" nilai="Terjadwal" varian="Direncanakan" /> : <Status key="status" nilai="Aktif" />)
              : <Status key="status" nilai="Belum diatur" varian="Belum diisi" />,
            versi ? (versi.berlaku_mulai === "1900-01-01" ? "Aturan awal" : formatTanggal(versi.berlaku_mulai)) : "—",
            versi ? jamTampil(versi.jam_masuk) : "—",
            versi ? jamTampil(versi.jam_pulang) : "—",
            versi ? angkaLokal(versi.toleransi_telat_menit) + " mnt" : "—",
            versi ? angkaLokal(versi.batas_pulang_cepat_menit) + " mnt" : "—",
            versi ? formatRupiah(versi.nominal_lembur) + "/" + SATUAN[versi.mode_lembur] : "—",
          ],
          aksi: <AksiBaris nama={labelOutlet(outlet) + (mendatang && versi ? " " + formatTanggal(versi.berlaku_mulai) : "")}
            jumlahMaks={2} disabled={hasil.menyegarkan} tindakan={[{
              nama: versi ? "Ubah" : "Atur", ikon: versi ? ikonAksi.ubah : ikonAksi.tambah,
              jalankan: () => { setPesan(undefined); setEdit(row); },
            }]} />,
        };
      }),
    }} />
    {edit && data && <DialogJamKerja baris={edit} hariIni={data.hari_ini} tutup={() => setEdit(undefined)} selesai={(tanggal) => {
      setEdit(undefined);
      hasil.segarkan();
      setPesan({ teks: "Jam kerja tersimpan mulai " + formatTanggal(tanggal) + "." });
    }} />}
  </>;
}
