"use client";

import { useState } from "react";
import { Card } from "../../gaya/b/_ui/card";
import { Textarea } from "../../gaya/b/_ui/textarea";
import { PesanInduk, KembaliInduk } from "../../central-kitchen/_bersama/induk";
import { kartuIsian, latarIsian } from "../../central-kitchen/_bersama/kartu-catatan";
import { GalatMuat, useMuatDaftar } from "../../central-kitchen/_bersama/muat";
import { BilahAksi } from "../../central-kitchen/_bersama/bilah-aksi";
import { formHalaman } from "../../central-kitchen/_bersama/kelas-tabel";
import { TombolAksi } from "../../central-kitchen/_bersama/tombol-aksi";
import { useBatalUbah } from "../../central-kitchen/_bersama/dialog-konfirmasi";
import { RiwayatStatus } from "../../central-kitchen/_bersama/status";
import { detailMaintenance, ubahMaintenance, unggahFotoMaintenance, type Laporan } from "../maintenance/data";
import { FotoLaporan, PilihFotoMaintenance } from "../maintenance/tampilan";
import { IsiDetail, KepalaMaintenance, WaktuPengerjaan } from "../maintenance/detail";

export function RincianTugas({ id, kembali, simpan }: { id: string; kembali: () => void; simpan: (teks: string) => void }) {
  const [ambil] = useState(() => () => detailMaintenance(id));
  const detail = useMuatDaftar(ambil);
  return <div className={formHalaman + " min-w-0"}>
    <KembaliInduk judul="Tugas maintenance" href="/head-office/tugas-maintenance/" kembali={kembali} />
    {detail.galat && <GalatMuat galat={detail.galat} coba={detail.muat} />}
    {detail.data && <Tugas r={detail.data} simpan={simpan} kembali={kembali} />}
  </div>;
}

function Tugas({ r, simpan, kembali }: { r: Laporan; simpan: (teks: string) => void; kembali: () => void }) {
  const batal = useBatalUbah();
  const [catatan, setCatatan] = useState(r.catatan_pengerjaan ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const foto = r.foto?.filter((f) => f.jenis === "pengerjaan") ?? [];
  const edit = ["Belum dikerjakan", "Ditangani", "Belum sesuai", "Belum selesai"].includes(r.status);
  async function simpanTugas(aksi: "draf" | "selesai") {
    if (sibuk) return;
    setSibuk(true); setGalat("");
    try {
      await ubahMaintenance({ id: r.id, revisi: r.revisi, aksi, catatan, foto: await unggahFotoMaintenance(files) });
      simpan(aksi === "draf" ? "Draf pengerjaan tersimpan." : "Pengerjaan selesai dan menunggu verifikasi.");
    } catch (error) { setGalat(error instanceof Error ? error.message : "Pengerjaan belum disimpan."); }
    finally { setSibuk(false); }
  }
  return <>
    {r.status === "Belum sesuai" && <PesanInduk gagal>Belum sesuai · {r.alasan_verifikasi}</PesanInduk>}
    <KepalaMaintenance r={r} judul="Tugas maintenance" />
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
      <IsiDetail r={r} />
      <Card className={kartuIsian}>
      <h2 className="font-semibold">Hasil pengerjaan</h2>
      <WaktuPengerjaan r={r} />
      {edit && !r.mulai && <p className="text-sm text-muted-foreground">Jam mulai tercatat saat Simpan draf pertama.</p>}
      <FotoLaporan judul="Foto hasil pengerjaan" foto={foto} />
      {edit && <PilihFotoMaintenance files={files} ubah={setFiles} maks={3 - foto.length} disabled={sibuk} />}
      {edit ? <label className="grid gap-2">Catatan pengerjaan
        <Textarea className={latarIsian} placeholder="Contoh: Jelaskan pekerjaan yang sudah dilakukan…" value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={1000}
          required disabled={sibuk} />
      </label> : <div><h2 className="font-semibold">Catatan pengerjaan</h2><p className="break-words">{r.catatan_pengerjaan ?? "—"}</p></div>}
      </Card>
    </div>
    {!!r.riwayat?.length && <Card className={kartuIsian}><RiwayatStatus baris={r.riwayat} /></Card>}
    {galat && <PesanInduk gagal>{galat}</PesanInduk>}
    {edit && <BilahAksi label="Aksi pengerjaan"
      sekunder={[
        { aksi: "batal", label: "Batal", disabled: sibuk, jalankan: () => batal.batal(catatan !== (r.catatan_pengerjaan ?? "") || files.length > 0, kembali) },
        { aksi: "draf", label: "Simpan draf", disabled: sibuk, jalankan: () => void simpanTugas("draf") }]}
      utama={<TombolAksi aksi="simpan" utama disabled={sibuk || !catatan.trim() || !(foto.length + files.length)}
        onClick={() => void simpanTugas("selesai")}>Selesai</TombolAksi>} />}
    {batal.dialog}
  </>;
}
